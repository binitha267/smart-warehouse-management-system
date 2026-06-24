import { useEffect, useState } from 'react';
import { getInventory, adjustStock } from '../api';
import type { InventoryRow } from '../types';

export default function InventoryTable() {
  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () =>
    getInventory()
      .then(setRows)
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const handleAdjust = async (
    row: InventoryRow,
    delta: number
  ) => {
    try {
      await adjustStock(
        row.product_id,
        row.warehouse_id,
        delta
      );

      load();
    } catch (err: any) {
      alert(
        err.response?.data?.error ||
        'Failed to update stock'
      );
    }
  };

  if (loading)
    return (
      <p className="font-mono text-sm">
        Loading inventory...
      </p>
    );

  return (
    <div className="bg-white rounded overflow-hidden shadow">
      <table className="w-full text-sm">
        <thead className="bg-ink text-white uppercase text-xs">
          <tr>
            <th className="text-left p-3">SKU</th>
            <th className="text-left p-3">Product</th>
            <th className="text-left p-3">Warehouse</th>
            <th className="text-right p-3">Qty</th>
            <th className="text-right p-3">Reserved</th>
            <th className="text-right p-3">Threshold</th>
            <th className="text-right p-3">Actions</th>
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => {
            const low =
              row.quantity <
              row.low_stock_threshold;

            return (
              <tr
                key={row.id}
                className={`border-b ${
                  low
                    ? 'bg-red-50'
                    : ''
                }`}
              >
                <td className="p-3">
                  {row.sku}
                </td>

                <td className="p-3 font-semibold">
                  {row.name}
                </td>

                <td className="p-3">
                  {row.warehouse_code}
                  {' - '}
                  {row.warehouse_name}
                </td>

                <td
                  className={`p-3 text-right font-bold ${
                    low
                      ? 'text-red-600'
                      : ''
                  }`}
                >
                  {row.quantity}

                  {low && (
                    <span className="ml-2 px-2 py-1 bg-red-600 text-white text-xs rounded">
                      LOW
                    </span>
                  )}
                </td>

                <td className="p-3 text-right">
                  {row.reserved_quantity}
                </td>

                <td className="p-3 text-right">
                  {row.low_stock_threshold}
                </td>

                <td className="p-3 text-right space-x-2">
                  <button
                    onClick={() =>
                      handleAdjust(
                        row,
                        -1
                      )
                    }
                    className="px-2 py-1 bg-red-100 rounded"
                  >
                    -1
                  </button>

                  <button
                    onClick={() =>
                      handleAdjust(
                        row,
                        1
                      )
                    }
                    className="px-2 py-1 bg-green-100 rounded"
                  >
                    +1
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
