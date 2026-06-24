export interface Warehouse {
  id: number;
  code: string;
  name: string;
  location: string;
}

export interface InventoryRow {
  id: number;
  product_id: number;
  warehouse_id: number;
  quantity: number;
  reserved_quantity: number;
  version: number;
  sku: string;
  name: string;
  price: string;
  low_stock_threshold: number;
  warehouse_code?: string;
  warehouse_name?: string;
}

export interface LowStockItem {
  product_id: number;
  name: string;
  sku: string;
  warehouse_name: string;
  quantity: number;
  low_stock_threshold: number;
}

export interface InventoryAnalytics {
  stockByWarehouse: { warehouse: string; total_stock: number }[];
  totalStock: number;
  totalProducts: number;
  lowStockItems: LowStockItem[];
}

export interface OrderAnalytics {
  totalRevenue: number;
  totalOrders: number;
  topProducts: { product_name: string; units_sold: number; revenue: number }[];
  revenueTrend: { day: string; revenue: number }[];
}

export interface Order {
  id: number;
  customer_name: string;
  status: string;
  total_amount: string;
  created_at: string;
}
