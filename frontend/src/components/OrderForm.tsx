import { useEffect, useState } from 'react';
import { getInventory, getWarehouses, createOrder } from '../api';
import type { InventoryRow, Warehouse } from '../types';

interface LineItem {
  productId: number;
  warehouseId: number;
  quantity: number;
}

export default function OrderForm() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<InventoryRow[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [items, setItems] = useState<LineItem[]>([{ productId: 0, warehouseId: 0, quantity: 1 }]);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getWarehouses().then(setWarehouses);
    getInventory().then((rows: InventoryRow[]) => {
      const unique = Array.from(new Map(rows.map((r) => [r.product_id, r])).values());
      setProducts(unique);
    });
  }, []);

  const updateItem = (idx: number, patch: Partial<LineItem>) =>
    setItems(items.map((it, i) => (i === idx ? { ...it, ...patch } : it)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    try {
      const res = await createOrder(customerName, items);
      setResult(res);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Order failed');
    }
  };

  return (
    <form onSubmit={submit} className="bg-white rounded p-6 max-w-lg space-y-4">
      <h3 className="font-display font-bold uppercase text-sm">New Order</h3>
      <input
        placeholder="Customer name"
        value={customerName}
        onChange={(e) => setCustomerName(e.target.value)}
        required
        className="w-full border border-paper rounded p-2"
      />

      {items.map((item, idx) => (
        <div key={idx} className="grid grid-cols-3 gap-2">
          <select
            value={item.productId}
            onChange={(e) => updateItem(idx, { productId: Number(e.target.value) })}
            className="border border-paper rounded p-2"
          >
            <option value={0}>Product…</option>
            {products.map((p) => (
              <option key={p.product_id} value={p.product_id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            value={item.warehouseId}
            onChange={(e) => updateItem(idx, { warehouseId: Number(e.target.value) })}
            className="border border-paper rounded p-2"
          >
            <option value={0}>Warehouse…</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.code}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            value={item.quantity}
            onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) })}
            className="border border-paper rounded p-2 font-mono"
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() => setItems([...items, { productId: 0, warehouseId: 0, quantity: 1 }])}
        className="text-xs uppercase text-teal font-semibold"
      >
        + Add line item
      </button>

      <button
        type="submit"
        className="hazard-stripe text-white font-display uppercase text-sm px-4 py-2 rounded block"
      >
        Place Order
      </button>

      {error && <p className="text-signal text-sm font-mono">❌ {error}</p>}
      {result && (
        <div className="text-sm font-mono bg-teal/10 p-3 rounded">
          ✅ Order #{result.order.id} completed — Invoice {result.invoice.invoice_number} — $
          {Number(result.invoice.amount).toFixed(2)}
        </div>
      )}
    </form>
  );
}
