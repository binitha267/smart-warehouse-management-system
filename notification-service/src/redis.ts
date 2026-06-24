import IORedis from 'ioredis';
import dotenv from 'dotenv';
dotenv.config();

// BullMQ requires maxRetriesPerRequest: null on the connection it manages.
export const redis = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});
