import { Pool } from 'pg';
import dotenv from 'dotenv';
dotenv.config();

export const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL || 'postgres://warehouse:warehouse@localhost:5432/warehouse_db',
});

pool.on('error', (err) => {
  console.error('[inventory-service] Unexpected Postgres error', err);
});
