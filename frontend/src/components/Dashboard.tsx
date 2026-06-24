import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import { getInventoryAnalytics, getOrderAnalytics } from '../api';
import type { InventoryAnalytics, OrderAnalytics } from '../types';

export default function Dashboard() {
  const [inv, setInv] = useState<InventoryAnalytics | null>(null);
  const [ord, setOrd] = useState<OrderAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getInventoryAnalytics(), getOrderAnalytics()])
      .then(([i, o]) => {
        setInv(i);
        setOrd(o);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="font-mono text-sm text-slate/70">Loading dashboard…</p>;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Stock" value={inv?.totalStock ?? 0} accent="teal" />
        <StatCard
          label="Revenue (completed)"
          value={`$${(ord?.totalRevenue ?? 0).toFixed(2)}`}
          accent="amber"
        />
        <StatCard label="Orders Completed" value={ord?.totalOrders ?? 0} accent="signal" />
      </div>

      {inv && inv.lowStockItems.length > 0 && (
        <div className="border-l-4 border-signal bg-white p-4 rounded">
          <h3 className="font-display font-bold uppercase text-sm text-signal mb-2">
            Low Stock Alerts
          </h3>
          <ul className="font-mono text-sm space-y-1">
            {inv.lowStockItems.map((item) => (
              <li key={`${item.product_id}-${item.warehouse_name}`}>
                {item.name} — {item.warehouse_name}:{' '}
                <span className="text-signal font-semibold">{item.quantity}</span> / threshold{' '}
                {item.low_stock_threshold}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded p-4">
          <h3 className="font-display font-bold uppercase text-sm mb-3">Top Products by Units Sold</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={ord?.topProducts ?? []}>
              <XAxis dataKey="product_name" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={60} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="units_sold" fill="#1F9E89" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded p-4">
          <h3 className="font-display font-bold uppercase text-sm mb-3">Revenue Trend (7 days)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={ord?.revenueTrend ?? []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="revenue" stroke="#F5A623" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded p-4">
        <h3 className="font-display font-bold uppercase text-sm mb-3">Stock by Warehouse</h3>
        <div className="flex gap-6 font-mono text-2xl">
          {inv?.stockByWarehouse.map((w) => (
            <div key={w.warehouse}>
              <div className="text-xs uppercase text-slate/60 font-body">Warehouse {w.warehouse}</div>
              <div>{w.total_stock}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string | number;
  accent: 'teal' | 'amber' | 'signal';
}) {
  const border = { teal: 'border-teal', amber: 'border-amber', signal: 'border-signal' }[accent];
  return (
    <div className={`bg-white rounded p-5 border-t-4 ${border}`}>
      <div className="text-xs uppercase tracking-wide text-slate/60">{label}</div>
      <div className="font-display text-3xl font-extrabold mt-1">{value}</div>
    </div>
  );
}
