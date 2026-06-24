import { Worker, Job } from 'bullmq';
import { sendEmail } from './email.service';

const connection = {
  host: 'redis',
  port: 6379,
};

// Consumes jobs added by order-service after an order completes.
export const emailWorker = new Worker(
  'email-notifications',
  async (job: Job) => {
    const { customerName, orderId, totalAmount, invoiceNumber, items } = job.data;

    const itemLines = items
      .map((i: { name: string; quantity: number }) => `  - ${i.quantity}x ${i.name}`)
      .join('\n');

    await sendEmail(
      customerName,
      `Order #${orderId} confirmed`,
      `Invoice ${invoiceNumber} — Total: $${Number(totalAmount).toFixed(2)}\n${itemLines}`
    );
  },
  {
    connection,
    concurrency: 5,
  }
);

// Consumes jobs added by inventory-service whenever stock drops below threshold.
export const stockAlertWorker = new Worker(
  'stock-alerts',
  async (job: Job) => {
    const { productName, warehouseName, currentQty, threshold } = job.data;

    console.log(
      `🚨 [stock-alert] ${productName} in ${warehouseName} is low: ${currentQty} left (threshold ${threshold})`
    );

    await sendEmail(
      'ops-team@warehouse.local',
      `Low stock: ${productName}`,
      `${productName} in ${warehouseName} has only ${currentQty} units left (threshold: ${threshold}).`
    );
  },
  {
    connection,
    concurrency: 5,
  }
);

// Consumes the recurring (cron) job scheduled by inventory-service.
export const reportWorker = new Worker(
  'inventory-reports',
  async () => {
    console.log(
      `📊 [inventory-report] Generating scheduled report at ${new Date().toISOString()}`
    );

    await new Promise((r) => setTimeout(r, 500));

    console.log('📊 [inventory-report] Report generated.');
  },
  {
    connection,
    concurrency: 1,
  }
);

for (const worker of [emailWorker, stockAlertWorker, reportWorker]) {
  worker.on('completed', (job) =>
    console.log(`✅ [${worker.name}] job ${job.id} completed`)
  );

  worker.on('failed', (job, err) =>
    console.error(`❌ [${worker.name}] job ${job?.id} failed: ${err.message}`)
  );
}
