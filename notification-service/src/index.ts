import express from 'express';
import dotenv from 'dotenv';
import './workers'; // importing starts the BullMQ workers

dotenv.config();
const app = express();
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'notification-service' }));

const PORT = Number(process.env.PORT) || 4003;
app.listen(PORT, () => {
  console.log(`[notification-service] listening on port ${PORT} (workers running)`);
});
