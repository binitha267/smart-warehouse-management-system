-- Smart Warehouse Inventory Management System
-- Schema + seed data. Loaded automatically by the postgres container on first boot
-- (mounted into /docker-entrypoint-initdb.d/).

CREATE TABLE warehouses (
    id SERIAL PRIMARY KEY,
    code VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    location VARCHAR(200)
);

CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE suppliers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    contact_email VARCHAR(150),
    phone VARCHAR(50)
);

CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    sku VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    category_id INTEGER REFERENCES categories(id),
    supplier_id INTEGER REFERENCES suppliers(id),
    price NUMERIC(10,2) NOT NULL DEFAULT 0,
    low_stock_threshold INTEGER NOT NULL DEFAULT 5,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

-- One row per product per warehouse.
-- `version` powers optimistic concurrency control on manual stock adjustments.
-- `reserved_quantity` is stock held against pending orders (pessimistic row lock during reservation).
CREATE TABLE inventory (
    id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(id),
    warehouse_id INTEGER NOT NULL REFERENCES warehouses(id),
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    reserved_quantity INTEGER NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
    version INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP NOT NULL DEFAULT now(),
    UNIQUE (product_id, warehouse_id)
);

CREATE TABLE stock_transfers (
    id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(id),
    from_warehouse_id INTEGER NOT NULL REFERENCES warehouses(id),
    to_warehouse_id INTEGER NOT NULL REFERENCES warehouses(id),
    quantity INTEGER NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'completed',
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

-- orders / order_items / invoices are logically owned by order-service.
-- They share this Postgres instance for simplicity in this demo (see README)
-- but only order-service code ever writes to them.
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    customer_name VARCHAR(150) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending | completed | failed
    total_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id),
    product_id INTEGER NOT NULL,
    product_name VARCHAR(200) NOT NULL, -- denormalized snapshot (avoids cross-service joins)
    warehouse_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price NUMERIC(10,2) NOT NULL
);

CREATE TABLE invoices (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id),
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    amount NUMERIC(10,2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

-- ---------- Seed data ----------
INSERT INTO warehouses (code, name, location) VALUES
  ('A', 'Warehouse A', 'North Distribution Hub'),
  ('B', 'Warehouse B', 'Central Distribution Hub'),
  ('C', 'Warehouse C', 'South Distribution Hub');

INSERT INTO categories (name) VALUES ('Electronics'), ('Office Supplies'), ('Furniture');

INSERT INTO suppliers (name, contact_email, phone) VALUES
  ('TechSource Ltd', 'sales@techsource.com', '+1-555-0101'),
  ('OfficePro Supplies', 'orders@officepro.com', '+1-555-0102');

INSERT INTO products (sku, name, category_id, supplier_id, price, low_stock_threshold) VALUES
  ('LAP-001', 'Laptop', 1, 1, 950.00, 5),
  ('MOU-002', 'Wireless Mouse', 1, 1, 25.00, 10),
  ('DSK-003', 'Office Desk', 3, 2, 220.00, 3),
  ('CHR-004', 'Ergonomic Chair', 3, 2, 180.00, 4),
  ('PEN-005', 'Pen Pack (12ct)', 2, 2, 4.50, 20);

-- Laptop in Warehouse A starts at 10 units, matching the classic
-- "two people sell 5 at once" race-condition example.
INSERT INTO inventory (product_id, warehouse_id, quantity, reserved_quantity) VALUES
  (1, 1, 10, 0), (1, 2, 6, 0), (1, 3, 2, 0),
  (2, 1, 50, 0), (2, 2, 40, 0), (2, 3, 30, 0),
  (3, 1, 8, 0),  (3, 2, 1, 0),  (3, 3, 5, 0),
  (4, 1, 12, 0), (4, 2, 3, 0),  (4, 3, 9, 0),
  (5, 1, 100, 0),(5, 2, 80, 0), (5, 3, 60, 0);

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT now()
);


INSERT INTO users (name,email,password,role)
VALUES
('Owner','owner@warehouse.com','owner123','OWNER'),
('Manager','manager@warehouse.com','manager123','MANAGER');
