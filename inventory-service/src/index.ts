import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { router } from './routes';
import { errorHandler } from './errorHandler';
import { scheduleRecurringJobs } from './queues';

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());
app.use('/', router);
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'inventory-service' }));
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 4001;
app.listen(PORT, () => {
  console.log(`[inventory-service] listening on port ${PORT}`);
  scheduleRecurringJobs().catch(console.error);
});
