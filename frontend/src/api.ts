import axios from 'axios';

export const inventoryApi = axios.create({
  baseURL: import.meta.env.VITE_INVENTORY_API || 'http://localhost:4001',
});
export const orderApi = axios.create({
  baseURL: import.meta.env.VITE_ORDER_API || 'http://localhost:4002',
});

export const getWarehouses = () => inventoryApi.get('/warehouses').then((r) => r.data);
export const getInventory = () => inventoryApi.get('/inventory').then((r) => r.data);
export const getInventoryAnalytics = () => inventoryApi.get('/analytics').then((r) => r.data);
export const adjustStock = (productId: number, warehouseId: number, delta: number) =>
  inventoryApi.patch('/inventory/adjust', { productId, warehouseId, delta }).then((r) => r.data);
export const transferStock = (
  productId: number,
  fromWarehouseId: number,
  toWarehouseId: number,
  quantity: number
) =>
  inventoryApi
    .post('/transfer', { productId, fromWarehouseId, toWarehouseId, quantity })
    .then((r) => r.data);

export const getOrderAnalytics = () => orderApi.get('/analytics').then((r) => r.data);
export const getOrders = () => orderApi.get('/orders').then((r) => r.data);
export const createOrder = (
  customerName: string,
  items: { productId: number; warehouseId: number; quantity: number }[]
) => orderApi.post('/orders', { customerName, items }).then((r) => r.data);
