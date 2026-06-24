export default function StaffDashboard() {
  return (
    <div className="bg-white p-5 rounded">
      <h2 className="font-display text-xl font-bold">
        Staff Dashboard
      </h2>

      <ul className="mt-4 space-y-2">
        <li>Receive Shipment</li>
        <li>Dispatch Orders</li>
        <li>Update Inventory</li>
        <li>Warehouse Tasks</li>
      </ul>
    </div>
  );
}
