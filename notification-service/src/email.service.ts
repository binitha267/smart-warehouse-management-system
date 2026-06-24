// Simulated email send. Swap this out for a real provider (SES, SendGrid,
// nodemailer + SMTP, etc.) -- the worker code in workers.ts doesn't need to change.
export async function sendEmail(to: string, subject: string, body: string) {
  await new Promise((r) => setTimeout(r, 300)); // pretend network latency
  console.log(`\n📧 [email] To: ${to}\n   Subject: ${subject}\n   ${body}\n`);
}
