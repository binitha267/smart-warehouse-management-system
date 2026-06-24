# Smart Warehouse Inventory Management System

# Smart Warehouse Inventory Management System

A full-stack warehouse and inventory management platform built with **React, TypeScript, Node.js, PostgreSQL, Redis, Docker, and Microservices Architecture**.

---

## 🚀 Features

- Multi-warehouse inventory management
- Stock transfers between warehouses
- Order creation and processing
- User authentication (login/register)
- Role-based access control (OWNER / MANAGER / STAFF / CUSTOMER)
- User management dashboard (OWNER only)
- Inventory analytics dashboard
- Revenue & order analytics
- Low-stock alerts system
- Redis caching for performance optimization
- BullMQ background job processing
- Concurrency control (pessimistic + optimistic locking)
- Dockerized microservices setup

---

## Architecture

```
                         ┌────────────────────┐
                         │   React Frontend    │  (Vite, TS, Tailwind) :5173
                         └─────────┬───────────┘
                       calls REST  │
              ┌────────────────────┼─────────────────────┐
              ▼                                          ▼
  ┌────────────────────────┐                 ┌────────────────────────┐
  │   inventory-service     │ :4001           │     order-service       │ :4002
  │  - warehouses/products   │ <───HTTP──────  │  - check/reserve stock  │
  │  - stock transfer        │   (reserve/     │  - generate invoice     │
  │  - reservations (locks)  │    confirm/     │  - analytics (revenue)  │
  │  - low-stock detection   │    release)     │                         │
  └───────────┬─────────────┘                 └───────────┬─────────────┘
              │ enqueues jobs                              │ enqueues jobs
              ▼                                            ▼
        ┌──────────────────────── Redis ──────────────────────────┐
        │   cache: inventory counts, analytics                     │
        │   BullMQ queues: stock-alerts, inventory-reports,         │
        │                  email-notifications                      │
        └──────────────────────────┬─────────────────────────────┘
                                    ▼
                       ┌────────────────────────┐
                       │  notification-service   │ :4003
                       │  - email worker          │
                       │  - stock-alert worker    │
                       │  - report worker         │
                       └────────────────────────┘
              │
              ▼
        PostgreSQL (single instance, shared in this demo — see note below)
```

---

## 👤 Demo Accounts

You can log in using:

**Owner**
owner@warehouse.com

**Manager**
manager@warehouse.com

Or register a new account via Sign Up.

---

## 📸 Screenshots

> Replace filenames if yours differ

### Login Page
![Login](login.png)

### Dashboard
![Dashboard](dashboard.png)

### Inventory
![Inventory](inventory.png)

### Orders
![Orders](orders.png)

### Reports
![Reports](reports.png)

### User Management
![Users](users.png)

---

## 🧠 What I Learned

- Microservices architecture design
- PostgreSQL transactions and row-level locking
- Optimistic concurrency control
- Redis caching strategies
- BullMQ job queues
- REST API design best practices
- Full-stack TypeScript development
- Docker container orchestration

---

## ⚙️ Tech Stack

**Frontend**
- React
- TypeScript
- Tailwind CSS
- Recharts
- Vite

**Backend**
- Node.js
- Express
- TypeScript

**Database**
- PostgreSQL

**Cache & Queue**
- Redis
- BullMQ

**DevOps**
- Docker
- Docker Compose

---

## 📦 Setup Instructions

### Option A (Docker - Recommended)

```bash
docker compose up --build

**Note on data ownership:** in a "real" microservices deployment each service
would own its own database. Here all services share one Postgres instance to
keep local setup simple, but the tables are still partitioned by service
(inventory-service only writes `products`/`inventory`/`stock_transfers`;
order-service only writes `orders`/`order_items`/`invoices`). `order_items`
stores a denormalized `product_name` snapshot specifically so order-service
never needs to query inventory-service's tables directly — that's a common
real-world microservices pattern worth mentioning in an interview.

### Where each requested concept lives
| Concept | File |
|---|---|
| Transactions | `inventory.service.ts` (`transferStock`, `reserveStock`, `confirmStock`), `order.service.ts` (`createOrder`) |
| Pessimistic locks (`SELECT ... FOR UPDATE`) | `inventory.service.ts` → `reserveStock`, `transferStock` |
| Optimistic concurrency (version column) | `inventory.service.ts` → `updateStockOptimistic` |
| Redis caching | `redis.ts` in each service, used in `getInventoryByWarehouse`, `getInventoryAnalytics`, `getOrderAnalytics` |
| BullMQ background jobs | `queues.ts` (producers) + `notification-service/src/workers.ts` (consumers) |
| Low stock alerts | `checkLowStock()` in `inventory.service.ts` → enqueues to `stock-alerts` queue |
| Scheduled/recurring job | `scheduleRecurringJobs()` in `inventory-service/src/queues.ts` |

---

## Prerequisites

- **Node.js 20+** and **npm**
- **Docker** + **Docker Compose** (recommended path), OR locally installed
  **PostgreSQL 16** and **Redis 7** if you don't want to use Docker at all

### Installing prerequisites on Linux (Ubuntu/Debian)
```bash
# Node.js 20 via nvm (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc
nvm install 20

# Docker + Compose plugin
sudo apt update
sudo apt install -y docker.io docker-compose-plugin
sudo usermod -aG docker $USER   # log out/in afterwards so this takes effect
```

---

## Option A (recommended): run everything with Docker Compose

This builds and runs Postgres, Redis, and all three backend services. You
still run the frontend with Vite locally (it's not containerized, since you'll
want hot reload while developing it).

```bash
# 1. From the project root
docker compose up --build

# 2. In a second terminal, start the frontend
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

To stop everything: `Ctrl+C`, then `docker compose down` (add `-v` to also wipe the Postgres volume).

---

## Option B: run everything locally with Node (no service containers)

Use this if you want to set breakpoints in VS Code's debugger on any service.

```bash
# 1. Start just the infrastructure containers
docker compose up -d postgres redis

# 2. From the project root, install all service dependencies
npm install
npm run install:all

# 3. Start every service + the frontend in one terminal (uses `concurrently`)
npm run dev
```

This runs inventory-service (:4001), order-service (:4002), notification-service
(:4003), and the frontend (:5173) all at once, with color-coded log prefixes.

Prefer separate terminals (e.g. to watch logs individually)? Open 4 terminals
in VS Code (`` Ctrl+Shift+` `` to open a new one) and run one of these in each:

```bash
cd inventory-service && npm install && npm run dev
cd order-service && npm install && npm run dev
cd notification-service && npm install && npm run dev
cd frontend && npm install && npm run dev
```

No Docker at all? Install Postgres and Redis locally, create a `warehouse_db`
database, run `db/init.sql` against it (`psql -U warehouse -d warehouse_db -f db/init.sql`),
make sure Redis is running on port 6379, then follow Option B from step 2.

---

## Running in VS Code

1. Open the `smart-warehouse` folder in VS Code (`File > Open Folder…`).
2. Install the recommended extensions when prompted, or manually: **ESLint**,
   **Tailwind CSS IntelliSense**, **Docker** (ms-azuretools.vscode-docker).
3. Open an integrated terminal (`` Ctrl+` ``) and use any command above —
   VS Code's terminal is a normal shell, so every command in this README
   works there unchanged.
4. To debug a service: open its `src/index.ts`, set a breakpoint, then use
   VS Code's "JavaScript Debug Terminal" and run `npm run dev` inside it —
   breakpoints in `tsx`-executed TypeScript will hit normally.

---

## Verifying it works

```bash
curl http://localhost:4001/health   # {"status":"ok","service":"inventory-service"}
curl http://localhost:4002/health
curl http://localhost:4003/health
curl http://localhost:4001/inventory
```

## Demoing the concurrency fix

```bash
bash scripts/concurrency-demo.sh
```

This fires two simultaneous "reserve 5 laptops" requests against Warehouse A
(which starts with 10). Watch the terminal running `notification-service`/
`inventory-service` logs — and check the response — to see that
`reserved_quantity` ends at exactly 10, not less, proving the row lock
prevented the lost-update race condition. Edit the script to request 6+6 to
see the second request correctly rejected with `409 Insufficient stock`
instead of allowing oversold inventory.

You can also reproduce this from the **Inventory** tab in the UI: open two
browser tabs, and rapidly click −1 on the same row in both — the optimistic
concurrency retry loop in `updateStockOptimistic` ensures both clicks are
applied even though neither tab knows about the other's request.

## Useful API endpoints

| Method | Path (inventory-service :4001) | Purpose |
|---|---|---|
| GET | `/warehouses` | List warehouses A/B/C |
| GET | `/inventory` | All inventory rows, joined with product info |
| GET | `/inventory/warehouse/:id` | Inventory for one warehouse |
| GET | `/inventory/low-stock` | Items below their threshold |
| POST | `/inventory/add` | Add stock `{productId, warehouseId, quantity}` |
| POST | `/inventory/remove` | Remove stock |
| PATCH | `/inventory/adjust` | Optimistic-locked delta adjustment `{productId, warehouseId, delta}` |
| POST | `/transfer` | Move stock between warehouses `{productId, fromWarehouseId, toWarehouseId, quantity}` |
| GET | `/analytics` | Stock totals + low-stock list (cached) |

| Method | Path (order-service :4002) | Purpose |
|---|---|---|
| POST | `/orders` | Place an order: `{customerName, items: [{productId, warehouseId, quantity}]}` |
| GET | `/orders` | List recent orders |
| GET | `/orders/:id` | Order detail with items + invoice |
| GET | `/analytics` | Revenue, top products, 7-day trend (cached) |

---

## Tech stack

- **Frontend:** React, TypeScript, Tailwind CSS, Vite, Recharts
- **Backend:** Node.js, Express, TypeScript
- **Database:** PostgreSQL (`pg`)
- **Cache:** Redis (`ioredis`)
- **Queue:** BullMQ
- **Deployment:** Docker / Docker Compose
