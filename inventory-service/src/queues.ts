import { Queue } from 'bullmq';

const connection = {
  host: 'redis',
  port: 6379,
};

export const stockAlertsQueue = new Queue('stock-alerts', {
  connection,
});

export const inventoryReportsQueue = new Queue('inventory-reports', {
  connection,
});

/**
 * Registers a recurring job (cron pattern) that runs once a day.
 * jobId prevents duplicate schedules being created every time the service restarts.
 * The actual report generation happens asynchronously in notification-service's worker.
 */
export async function scheduleRecurringJobs() {
  await inventoryReportsQueue.add(
    'daily-inventory-report',
    {},
    {
      repeat: { pattern: '0 6 * * *' },
      jobId: 'daily-inventory-report',
      removeOnComplete: true,
    }
  );

  console.log('[inventory-service] scheduled daily inventory report job');
}
