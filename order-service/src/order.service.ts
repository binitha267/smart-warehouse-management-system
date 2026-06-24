import axios from 'axios';
import { pool } from './db';
import { cacheGet, cacheSet, cacheDel } from './redis';
import { emailQueue } from './queues';

const INVENTORY_URL = process.env.INVENTORY_SERVICE_URL || 'http://localhost:4001';

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

interface OrderItemInput {
  productId: number;
  warehouseId: number;
  quantity: number;
}

/**
 * The full order pipeline: check stock -> reserve stock -> update inventory -> generate invoice.
 * Steps 1-2 happen atomically inside inventory-service (see reserveStock there, which uses
 * SELECT ... FOR UPDATE so concurrent orders can never oversell the same item).
 */
export async function createOrder(customerName: string, items: OrderItemInput[]) {
  if (!customerName) throw new HttpError(400, 'customerName is required');
  if (!items?.length) throw new HttpError(400, 'Order must contain at least one item');

  // 1) Check stock + reserve it atomically in inventory-service.
  let reserved: {
    productId: number;
    warehouseId: number;
    quantity: number;
    unitPrice: number;
    productName: string;
  }[];
  try {
    const { data } = await axios.post(`${INVENTORY_URL}/internal/reserve`, { items });
    reserved = data.items;
  } catch (err: any) {
    const msg = err.response?.data?.error || 'Inventory service unavailable';
    throw new HttpError(err.response?.status || 502, msg);
  }

  const totalAmount = reserved.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: orderRows } = await client.query(
      `INSERT INTO orders (customer_name, status, total_amount) VALUES ($1,'pending',$2) RETURNING *`,
      [customerName, totalAmount]
    );
    const order = orderRows[0];

    for (const item of reserved) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, warehouse_id, quantity, unit_price)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [order.id, item.productId, item.productName, item.warehouseId, item.quantity, item.unitPrice]
      );
    }
    await client.query('COMMIT');

    // 2) Convert the reservation into a permanent stock deduction.
    await axios.post(`${INVENTORY_URL}/internal/confirm`, { items });

    // 3) Generate the invoice.
    const invoiceNumber = `INV-${Date.now()}-${order.id}`;
    const { rows: invoiceRows } = await pool.query(
      `INSERT INTO invoices (order_id, invoice_number, amount) VALUES ($1,$2,$3) RETURNING *`,
      [order.id, invoiceNumber, totalAmount]
    );
    await pool.query(`UPDATE orders SET status='completed' WHERE id=$1`, [order.id]);

    // 4) Queue an async confirmation email -- this does NOT block the HTTP response.
    await emailQueue.add(
      'order-confirmation',
      {
        orderId: order.id,
        customerName,
        totalAmount,
        invoiceNumber,
        items: reserved.map((i) => ({ name: i.productName, quantity: i.quantity })),
      },
      { attempts: 3, backoff: { type: 'exponential', delay: 3000 } }
    );

    await cacheDel('analytics:orders');

    return { order: { ...order, status: 'completed' }, invoice: invoiceRows[0] };
  } catch (err) {
    await client.query('ROLLBACK');
    // The order failed after stock was reserved -- release the hold so it isn't stuck forever.
    await axios.post(`${INVENTORY_URL}/internal/release`, { items }).catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function listOrders() {
  const { rows } = await pool.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 100');
  return rows;
}

export async function getOrderById(id: number) {
  const { rows: orderRows } = await pool.query('SELECT * FROM orders WHERE id=$1', [id]);
  if (!orderRows[0]) throw new HttpError(404, 'Order not found');
  const { rows: items } = await pool.query('SELECT * FROM order_items WHERE order_id=$1', [id]);
  const { rows: invoice } = await pool.query('SELECT * FROM invoices WHERE order_id=$1', [id]);
  return { ...orderRows[0], items, invoice: invoice[0] || null };
}

export async function getOrderAnalytics() {
  const cacheKey = 'analytics:orders';
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const revenue = await pool.query(
    `SELECT COALESCE(SUM(total_amount),0)::float as total_revenue, COUNT(*)::int as total_orders
     FROM orders WHERE status='completed'`
  );
  const topProducts = await pool.query(
    `SELECT product_name, SUM(quantity)::int as units_sold, SUM(quantity*unit_price)::float as revenue
     FROM order_items GROUP BY product_name ORDER BY units_sold DESC LIMIT 5`
  );
  const trend = await pool.query(
    `SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as day, SUM(total_amount)::float as revenue
     FROM orders WHERE status='completed' AND created_at > now() - interval '7 days'
     GROUP BY day ORDER BY day ASC`
  );

  const result = {
    totalRevenue: revenue.rows[0].total_revenue,
    totalOrders: revenue.rows[0].total_orders,
    topProducts: topProducts.rows,
    revenueTrend: trend.rows,
  };
  await cacheSet(cacheKey, result, 20);
  return result;
}
