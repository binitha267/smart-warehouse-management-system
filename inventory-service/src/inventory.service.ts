import { pool } from './db';
import { cacheGet, cacheSet, cacheDel } from './redis';
import { stockAlertsQueue } from './queues';

const CACHE_TTL = 30; // seconds

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// ---------- Categories & Suppliers ----------
export async function listCategories() {
  const { rows } = await pool.query('SELECT * FROM categories ORDER BY name');
  return rows;
}

export async function createCategory(name: string) {
  const { rows } = await pool.query('INSERT INTO categories (name) VALUES ($1) RETURNING *', [
    name,
  ]);
  return rows[0];
}

export async function listSuppliers() {
  const { rows } = await pool.query('SELECT * FROM suppliers ORDER BY name');
  return rows;
}

export async function createSupplier(name: string, contactEmail?: string, phone?: string) {
  const { rows } = await pool.query(
    'INSERT INTO suppliers (name, contact_email, phone) VALUES ($1,$2,$3) RETURNING *',
    [name, contactEmail ?? null, phone ?? null]
  );
  return rows[0];
}

// ---------- Warehouses ----------
export async function listWarehouses() {
  const { rows } = await pool.query('SELECT * FROM warehouses ORDER BY code');
  return rows;
}

// ---------- Products ----------
export async function addProduct(input: {
  sku: string;
  name: string;
  categoryId?: number;
  supplierId?: number;
  price: number;
  lowStockThreshold?: number;
}) {
  const { rows } = await pool.query(
    `INSERT INTO products (sku, name, category_id, supplier_id, price, low_stock_threshold)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [
      input.sku,
      input.name,
      input.categoryId ?? null,
      input.supplierId ?? null,
      input.price,
      input.lowStockThreshold ?? 5,
    ]
  );
  return rows[0];
}

// ---------- Add / Remove inventory ----------
export async function addInventory(productId: number, warehouseId: number, quantity: number) {
  const { rows } = await pool.query(
    `INSERT INTO inventory (product_id, warehouse_id, quantity)
     VALUES ($1,$2,$3)
     ON CONFLICT (product_id, warehouse_id)
     DO UPDATE SET quantity = inventory.quantity + EXCLUDED.quantity, version = inventory.version + 1, updated_at = now()
     RETURNING *`,
    [productId, warehouseId, quantity]
  );
  await invalidateInventoryCache(warehouseId);
  return rows[0];
}

export async function removeInventory(productId: number, warehouseId: number, quantity: number) {
  const { rows } = await pool.query(
    `UPDATE inventory SET quantity = quantity - $3, version = version + 1, updated_at = now()
     WHERE product_id = $1 AND warehouse_id = $2 AND quantity >= $3
     RETURNING *`,
    [productId, warehouseId, quantity]
  );
  if (!rows[0]) throw new HttpError(409, 'Not enough stock to remove');
  await invalidateInventoryCache(warehouseId);
  await checkLowStock(productId, warehouseId, rows[0].quantity);
  return rows[0];
}

/**
 * OPTIMISTIC CONCURRENCY CONTROL
 * Used for manual stock adjustments from the UI (e.g. a +1/-1 button).
 * We read the current `version`, then write conditionally on that version
 * still matching. If two requests race, the loser's UPDATE affects 0 rows
 * (because the version already moved) instead of silently clobbering the
 * winner's change -- we detect that and retry with fresh data.
 */
export async function updateStockOptimistic(
  productId: number,
  warehouseId: number,
  delta: number,
  maxRetries = 5
) {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const { rows: current } = await pool.query(
      'SELECT quantity, version FROM inventory WHERE product_id=$1 AND warehouse_id=$2',
      [productId, warehouseId]
    );
    if (!current[0]) throw new HttpError(404, 'Inventory record not found');
    const { quantity, version } = current[0];
    const newQty = quantity + delta;
    if (newQty < 0) throw new HttpError(409, 'Insufficient stock');

    const { rowCount, rows } = await pool.query(
      `UPDATE inventory SET quantity=$1, version=version+1, updated_at=now()
       WHERE product_id=$2 AND warehouse_id=$3 AND version=$4
       RETURNING *`,
      [newQty, productId, warehouseId, version]
    );
    if (rowCount === 1) {
      await invalidateInventoryCache(warehouseId);
      await checkLowStock(productId, warehouseId, newQty);
      return rows[0];
    }
    // version mismatch -- someone else updated this row concurrently, retry with fresh data
  }
  throw new HttpError(409, 'Could not update stock due to high contention. Please retry.');
}

// ---------- Stock Transfer (multi-row transaction + pessimistic row locks) ----------
export async function transferStock(
  productId: number,
  fromWarehouseId: number,
  toWarehouseId: number,
  quantity: number
) {
  if (fromWarehouseId === toWarehouseId) {
    throw new HttpError(400, 'Source and destination warehouses must differ');
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Lock both rows in a fixed, consistent order (lower warehouse_id first) so that
    // two simultaneous transfers between the same pair of warehouses can never deadlock.
    const [firstWh, secondWh] =
      fromWarehouseId < toWarehouseId
        ? [fromWarehouseId, toWarehouseId]
        : [toWarehouseId, fromWarehouseId];

    await client.query(
      `SELECT id FROM inventory WHERE product_id=$1 AND warehouse_id IN ($2,$3) ORDER BY warehouse_id FOR UPDATE`,
      [productId, firstWh, secondWh]
    );

    const { rows: src } = await client.query(
      'SELECT quantity FROM inventory WHERE product_id=$1 AND warehouse_id=$2',
      [productId, fromWarehouseId]
    );
    if (!src[0] || src[0].quantity < quantity) {
      throw new HttpError(409, 'Insufficient stock at source warehouse');
    }

    await client.query(
      'UPDATE inventory SET quantity = quantity - $1, version = version+1, updated_at = now() WHERE product_id=$2 AND warehouse_id=$3',
      [quantity, productId, fromWarehouseId]
    );
    await client.query(
      `INSERT INTO inventory (product_id, warehouse_id, quantity)
       VALUES ($1,$2,$3)
       ON CONFLICT (product_id, warehouse_id)
       DO UPDATE SET quantity = inventory.quantity + EXCLUDED.quantity, version = inventory.version+1, updated_at = now()`,
      [productId, toWarehouseId, quantity]
    );
    const { rows: transfer } = await client.query(
      `INSERT INTO stock_transfers (product_id, from_warehouse_id, to_warehouse_id, quantity)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [productId, fromWarehouseId, toWarehouseId, quantity]
    );

    await client.query('COMMIT');
    await invalidateInventoryCache(fromWarehouseId);
    await invalidateInventoryCache(toWarehouseId);

    const { rows: after } = await pool.query(
      'SELECT quantity FROM inventory WHERE product_id=$1 AND warehouse_id=$2',
      [productId, fromWarehouseId]
    );
    await checkLowStock(productId, fromWarehouseId, after[0].quantity);

    return transfer[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// ---------- Reservation flow used by order-service (pessimistic locking) ----------
/**
 * This is the function that solves the classic "10 - 5 - 5 = 5 instead of 0"
 * race condition. Both concurrent requests run SELECT ... FOR UPDATE inside a
 * transaction: the first to arrive holds the row lock until COMMIT, and the
 * second one blocks until then -- so it always sees the already-decremented
 * value instead of a stale read.
 */
export async function reserveStock(
  items: { productId: number; warehouseId: number; quantity: number }[]
) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const results = [];
    // Lock rows in a stable order (by product, then warehouse) to avoid deadlocks
    // when two multi-item orders overlap on the same products.
    const sorted = [...items].sort(
      (a, b) => a.productId - b.productId || a.warehouseId - b.warehouseId
    );

    for (const item of sorted) {
      const { rows } = await client.query(
        `SELECT i.quantity, i.reserved_quantity, p.name, p.price
         FROM inventory i JOIN products p ON p.id = i.product_id
         WHERE i.product_id=$1 AND i.warehouse_id=$2
         FOR UPDATE`,
        [item.productId, item.warehouseId]
      );
      const row = rows[0];
      const available = row ? row.quantity - row.reserved_quantity : 0;
      if (!row || available < item.quantity) {
        throw new HttpError(
          409,
          `Insufficient stock for product ${item.productId} in warehouse ${item.warehouseId} (available: ${available})`
        );
      }
      await client.query(
        'UPDATE inventory SET reserved_quantity = reserved_quantity + $1, version = version+1, updated_at = now() WHERE product_id=$2 AND warehouse_id=$3',
        [item.quantity, item.productId, item.warehouseId]
      );
      results.push({ ...item, unitPrice: Number(row.price), productName: row.name });
    }

    await client.query('COMMIT');
    return results;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Converts a reservation into a real, permanent deduction once an order is confirmed.
export async function confirmStock(
  items: { productId: number; warehouseId: number; quantity: number }[]
) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const item of items) {
      await client.query(
        `UPDATE inventory SET quantity = quantity - $1, reserved_quantity = reserved_quantity - $1,
                version = version + 1, updated_at = now()
         WHERE product_id=$2 AND warehouse_id=$3`,
        [item.quantity, item.productId, item.warehouseId]
      );
    }
    await client.query('COMMIT');
    for (const item of items) {
      await invalidateInventoryCache(item.warehouseId);
      const { rows } = await pool.query(
        'SELECT quantity FROM inventory WHERE product_id=$1 AND warehouse_id=$2',
        [item.productId, item.warehouseId]
      );
      await checkLowStock(item.productId, item.warehouseId, rows[0].quantity);
    }
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Releases a reservation if an order fails after stock was already reserved.
export async function releaseStock(
  items: { productId: number; warehouseId: number; quantity: number }[]
) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const item of items) {
      await client.query(
        'UPDATE inventory SET reserved_quantity = reserved_quantity - $1, version=version+1, updated_at = now() WHERE product_id=$2 AND warehouse_id=$3',
        [item.quantity, item.productId, item.warehouseId]
      );
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// ---------- Low stock alerts ----------
async function checkLowStock(productId: number, warehouseId: number, currentQty: number) {
  const { rows } = await pool.query(
    `SELECT p.name, p.low_stock_threshold, w.name as warehouse_name
     FROM products p JOIN warehouses w ON w.id=$2 WHERE p.id=$1`,
    [productId, warehouseId]
  );
  const info = rows[0];
  if (info && currentQty < info.low_stock_threshold) {
    await stockAlertsQueue.add(
      'low-stock',
      {
        productId,
        warehouseId,
        currentQty,
        productName: info.name,
        warehouseName: info.warehouse_name,
        threshold: info.low_stock_threshold,
      },
      { attempts: 3, backoff: { type: 'exponential', delay: 2000 } }
    );
  }
}

// ---------- Reads (with Redis caching) ----------
export async function getInventoryByWarehouse(warehouseId: number) {
  const cacheKey = `inventory:warehouse:${warehouseId}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const { rows } = await pool.query(
    `SELECT i.*, p.sku, p.name, p.price, p.low_stock_threshold
     FROM inventory i JOIN products p ON p.id = i.product_id
     WHERE i.warehouse_id = $1 ORDER BY p.name`,
    [warehouseId]
  );
  await cacheSet(cacheKey, rows, CACHE_TTL);
  return rows;
}

export async function getAllInventory() {
  const cacheKey = 'inventory:all';
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const { rows } = await pool.query(
    `SELECT i.*, p.sku, p.name, p.price, p.low_stock_threshold, w.code as warehouse_code, w.name as warehouse_name
     FROM inventory i
     JOIN products p ON p.id = i.product_id
     JOIN warehouses w ON w.id = i.warehouse_id
     ORDER BY p.name, w.code`
  );
  await cacheSet(cacheKey, rows, CACHE_TTL);
  return rows;
}

export async function getLowStockItems() {
  const { rows } = await pool.query(
    `SELECT i.product_id, p.name, p.sku, w.name as warehouse_name, i.quantity, p.low_stock_threshold
     FROM inventory i JOIN products p ON p.id=i.product_id JOIN warehouses w ON w.id=i.warehouse_id
     WHERE i.quantity < p.low_stock_threshold ORDER BY i.quantity ASC`
  );
  return rows;
}

export async function getInventoryAnalytics() {
  const cacheKey = 'analytics:inventory';
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const totals = await pool.query(
    `SELECT w.code as warehouse, COALESCE(SUM(i.quantity),0)::int as total_stock
     FROM warehouses w LEFT JOIN inventory i ON i.warehouse_id = w.id
     GROUP BY w.code ORDER BY w.code`
  );
  const grandTotal = await pool.query('SELECT COALESCE(SUM(quantity),0)::int as total FROM inventory');
  const lowStock = await getLowStockItems();
  const productCount = await pool.query('SELECT COUNT(*)::int as count FROM products');

  const result = {
    stockByWarehouse: totals.rows,
    totalStock: grandTotal.rows[0].total,
    totalProducts: productCount.rows[0].count,
    lowStockItems: lowStock,
  };
  await cacheSet(cacheKey, result, 15);
  return result;
}

async function invalidateInventoryCache(warehouseId: number) {
  await cacheDel(`inventory:warehouse:${warehouseId}`, 'inventory:all', 'analytics:inventory');
}
