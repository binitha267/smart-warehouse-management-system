import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { router } from './routes';
import { errorHandler } from './errorHandler';

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());
app.use('/', router);
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'order-service' }));
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 4002;
app.listen(PORT, () => {
  console.log(`[order-service] listening on port ${PORT}`);
});
