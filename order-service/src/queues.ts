import { Queue } from 'bullmq';

const connection = {
  host: 'redis',
  port: 6379,
};

export const emailQueue = new Queue('email-notifications', {
  connection,
});
