import { Router } from 'express';
import * as inv from './inventory.service';

export const router = Router();

// ----- Categories & Suppliers -----
router.get('/categories', async (_req, res, next) => {
  try {
    res.json(await inv.listCategories());
  } catch (e) {
    next(e);
  }
});
router.post('/categories', async (req, res, next) => {
  try {
    res.status(201).json(await inv.createCategory(req.body.name));
  } catch (e) {
    next(e);
  }
});
router.get('/suppliers', async (_req, res, next) => {
  try {
    res.json(await inv.listSuppliers());
  } catch (e) {
    next(e);
  }
});
router.post('/suppliers', async (req, res, next) => {
  try {
    res
      .status(201)
      .json(await inv.createSupplier(req.body.name, req.body.contactEmail, req.body.phone));
  } catch (e) {
    next(e);
  }
});

// ----- Warehouses -----
router.get('/warehouses', async (_req, res, next) => {
  try {
    res.json(await inv.listWarehouses());
  } catch (e) {
    next(e);
  }
});

// ----- Products -----
router.post('/products', async (req, res, next) => {
  try {
    res.status(201).json(await inv.addProduct(req.body));
  } catch (e) {
    next(e);
  }
});

// ----- Add / Remove inventory -----
router.post('/inventory/add', async (req, res, next) => {
  try {
    const { productId, warehouseId, quantity } = req.body;
    res.status(201).json(await inv.addInventory(productId, warehouseId, quantity));
  } catch (e) {
    next(e);
  }
});

router.post('/inventory/remove', async (req, res, next) => {
  try {
    const { productId, warehouseId, quantity } = req.body;
    res.json(await inv.removeInventory(productId, warehouseId, quantity));
  } catch (e) {
    next(e);
  }
});

// Manual stock adjustment from the UI -- demonstrates optimistic concurrency control.
router.patch('/inventory/adjust', async (req, res, next) => {
  try {
    const { productId, warehouseId, delta } = req.body;
    res.json(await inv.updateStockOptimistic(productId, warehouseId, delta));
  } catch (e) {
    next(e);
  }
});

// ----- Stock Transfer -----
router.post('/transfer', async (req, res, next) => {
  try {
    const { productId, fromWarehouseId, toWarehouseId, quantity } = req.body;
    res
      .status(201)
      .json(await inv.transferStock(productId, fromWarehouseId, toWarehouseId, quantity));
  } catch (e) {
    next(e);
  }
});

// ----- Internal endpoints used by order-service -----
router.post('/internal/reserve', async (req, res, next) => {
  try {
    res.json({ items: await inv.reserveStock(req.body.items) });
  } catch (e) {
    next(e);
  }
});
router.post('/internal/confirm', async (req, res, next) => {
  try {
    await inv.confirmStock(req.body.items);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});
router.post('/internal/release', async (req, res, next) => {
  try {
    await inv.releaseStock(req.body.items);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

// ----- Reads -----
router.get('/inventory', async (_req, res, next) => {
  try {
    res.json(await inv.getAllInventory());
  } catch (e) {
    next(e);
  }
});
router.get('/inventory/warehouse/:id', async (req, res, next) => {
  try {
    res.json(await inv.getInventoryByWarehouse(Number(req.params.id)));
  } catch (e) {
    next(e);
  }
});
router.get('/inventory/low-stock', async (_req, res, next) => {
  try {
    res.json(await inv.getLowStockItems());
  } catch (e) {
    next(e);
  }
});
router.get('/analytics', async (_req, res, next) => {
  try {
    res.json(await inv.getInventoryAnalytics());
  } catch (e) {
    next(e);
  }
});
