import React, { useMemo, useState } from 'react';
import { PackageCheck, Plus, Search } from 'lucide-react';
import { PartItem, WorkOrder } from '../types/shop';

interface PartsInventoryViewProps {
  parts: PartItem[];
  workOrders: WorkOrder[];
  onOrderRestock: (partId: string, qty?: number) => void;
  onReceiveStock: (partId: string) => void;
}

export function PartsInventoryView({
  parts,
  workOrders,
  onOrderRestock,
  onReceiveStock,
}: PartsInventoryViewProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'ordered'>('all');

  const categories = useMemo(() => {
    return ['all', ...Array.from(new Set(parts.map((p) => p.category)))];
  }, [parts]);

  const summary = useMemo(() => {
    const totalSkus = parts.length;
    const lowStock = parts.filter((p) => p.inStock <= p.reorderPoint).length;
    const onOrder = parts.filter((p) => p.onOrderQty > 0).length;
    const invValue = parts.reduce((sum, p) => sum + p.inStock * p.unitCost, 0);
    return { totalSkus, lowStock, onOrder, invValue };
  }, [parts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return parts.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (stockFilter === 'low' && p.inStock > p.reorderPoint) return false;
      if (stockFilter === 'ordered' && p.onOrderQty === 0) return false;
      if (!q) return true;
      return (
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.supplier.toLowerCase().includes(q) ||
        p.binLocation.toLowerCase().includes(q)
      );
    });
  }, [parts, query, categoryFilter, stockFilter]);

  return (
    <div className="h-full overflow-y-auto bayline-scroll p-6 lg:p-8 space-y-6">
      <div className="max-w-[1360px] mx-auto space-y-6">
        {/* Top Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111827] divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Active SKUs</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {summary.totalSkus}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Low / Reorder Alert</div>
            <div
              className={`mt-1 font-display text-2xl font-bold tabular-nums ${
                summary.lowStock > 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {summary.lowStock}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Pending Deliveries</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {summary.onOrder}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Stock Valuation (Cost)</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              ${summary.invValue.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter SKU, part, bin, supplier..."
                className="h-9 pl-8 pr-3 w-64 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs text-slate-700 dark:text-slate-200"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'all' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start sm:self-auto">
            {(
              [
                { id: 'all', label: 'All Stock' },
                { id: 'low', label: 'Low Stock' },
                { id: 'ordered', label: 'On Order' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStockFilter(tab.id)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  stockFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Data Grid */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="overflow-x-auto bayline-scroll">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/40">
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Part Name & Supplier</th>
                  <th className="py-3 px-4">Bin</th>
                  <th className="py-3 px-4 text-right">On Hand</th>
                  <th className="py-3 px-4 text-right">Reorder</th>
                  <th className="py-3 px-4">Linked ROs</th>
                  <th className="py-3 px-4 text-right">Unit / Retail</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-500">
                      No parts match the current filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((part) => {
                    const isLow = part.inStock <= part.reorderPoint;
                    const linkedRos = workOrders
                      .filter((w) => w.requiredPartIds.includes(part.id) && w.stage !== 'exiting')
                      .map((w) => w.roNumber);

                    return (
                      <tr
                        key={part.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {part.sku}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {part.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {part.category} · {part.supplier} · {part.leadTimeDays}d lead
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {part.binLocation}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                          <span
                            className={
                              part.inStock === 0
                                ? 'text-red-600 dark:text-red-400'
                                : isLow
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-slate-900 dark:text-white'
                            }
                          >
                            {part.inStock}
                          </span>
                          {part.reserved > 0 && (
                            <span className="text-[11px] font-normal text-slate-400 ml-1">
                              ({part.reserved} rsv)
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500">
                          {part.reorderPoint}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {linkedRos.length > 0 ? linkedRos.join(', ') : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          <span className="text-slate-500">${part.unitCost}</span>
                          <span className="text-slate-300 dark:text-slate-600 mx-1">/</span>
                          <span className="text-slate-900 dark:text-slate-100 font-medium">
                            ${part.retailPrice}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-[11px] font-medium">
                          {part.onOrderQty > 0 ? (
                            <span className="text-amber-700 dark:text-amber-400">
                              On order (+{part.onOrderQty})
                            </span>
                          ) : part.inStock === 0 ? (
                            <span className="text-red-700 dark:text-red-400">Out of stock</span>
                          ) : isLow ? (
                            <span className="text-amber-700 dark:text-amber-400">Reorder due</span>
                          ) : (
                            <span className="text-emerald-700 dark:text-emerald-400">Healthy</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {part.onOrderQty > 0 && (
                              <button
                                onClick={() => onReceiveStock(part.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                              >
                                <PackageCheck className="w-3 h-3" /> Receive
                              </button>
                            )}
                            <button
                              onClick={() => onOrderRestock(part.id, 6)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Plus className="w-3 h-3" /> Order 6
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
