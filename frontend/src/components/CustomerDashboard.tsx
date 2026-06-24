export default function CustomerDashboard() {
  return (
    <div className="bg-white p-5 rounded">
      <h2 className="font-display text-xl font-bold">
        Customer Dashboard
      </h2>

      <ul className="mt-4 space-y-2">
        <li>Browse Products</li>
        <li>Track Orders</li>
        <li>Invoices</li>
        <li>Order History</li>
      </ul>
    </div>
  );
}
