import { useEffect, useState } from 'react';
import { getInventory, getWarehouses, transferStock } from '../api';
import type { InventoryRow, Warehouse } from '../types';

export default function TransferForm() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<InventoryRow[]>([]);
  const [productId, setProductId] = useState<number | ''>('');
  const [from, setFrom] = useState<number | ''>('');
  const [to, setTo] = useState<number | ''>('');
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    getWarehouses().then(setWarehouses);
    getInventory().then((rows: InventoryRow[]) => {
      const unique = Array.from(new Map(rows.map((r) => [r.product_id, r])).values());
      setProducts(unique);
    });
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      await transferStock(Number(productId), Number(from), Number(to), qty);
      setMessage('✅ Transfer completed.');
    } catch (err: any) {
      setMessage(`❌ ${err.response?.data?.error || 'Transfer failed'}`);
    }
  };

  return (
    <form onSubmit={submit} className="bg-white rounded p-6 max-w-md space-y-4">
      <h3 className="font-display font-bold uppercase text-sm">Stock Transfer</h3>
      <Select
        label="Product"
        value={productId}
        onChange={setProductId}
        options={products.map((p) => ({ value: p.product_id, label: p.name }))}
      />
      <Select
        label="From Warehouse"
        value={from}
        onChange={setFrom}
        options={warehouses.map((w) => ({ value: w.id, label: `${w.code} — ${w.name}` }))}
      />
      <Select
        label="To Warehouse"
        value={to}
        onChange={setTo}
        options={warehouses.map((w) => ({ value: w.id, label: `${w.code} — ${w.name}` }))}
      />
      <div>
        <label className="text-xs uppercase text-slate/60 block mb-1">Quantity</label>
        <input
          type="number"
          min={1}
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
          className="w-full border border-paper rounded p-2 font-mono"
        />
      </div>
      <button
        type="submit"
        className="hazard-stripe text-white font-display uppercase text-sm px-4 py-2 rounded"
      >
        Transfer Stock
      </button>
      {message && <p className="text-sm font-mono">{message}</p>}
    </form>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: number | '';
  onChange: (v: number | '') => void;
  options: { value: number; label: string }[];
}) {
  return (
    <div>
      <label className="text-xs uppercase text-slate/60 block mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : '')}
        className="w-full border border-paper rounded p-2"
      >
        <option value="">Select…</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
