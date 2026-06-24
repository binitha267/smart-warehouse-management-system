export default function ManagerDashboard() {
  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded">
        <h2 className="font-display text-xl font-bold">
          Manager Dashboard
        </h2>

        <p className="mt-2 text-slate/70">
          Warehouse overview and operational analytics.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded">
          <h3 className="font-bold">Warehouse Utilization</h3>
          <p>84%</p>
        </div>

        <div className="bg-white p-5 rounded">
          <h3 className="font-bold">Low Stock Items</h3>
          <p>12</p>
        </div>

        <div className="bg-white p-5 rounded">
          <h3 className="font-bold">Pending Orders</h3>
          <p>26</p>
        </div>
      </div>
    </div>
  );
}
