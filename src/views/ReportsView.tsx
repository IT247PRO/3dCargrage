import React, { useMemo } from 'react';
import { Download } from 'lucide-react';
import {
  ActivityLogEntry,
  CompletedInvoice,
  PartItem,
  REPAIR_STAGE_ORDER,
  STAGE_META,
  WorkOrder,
} from '../types/shop';

interface ReportsViewProps {
  workOrders: WorkOrder[];
  invoices: CompletedInvoice[];
  parts: PartItem[];
  activityLog: ActivityLogEntry[];
  occupancyPct: number;
}

export function ReportsView({
  workOrders,
  invoices,
  parts,
  activityLog,
  occupancyPct,
}: ReportsViewProps) {
  const stats = useMemo(() => {
    const totalRevenue = invoices.reduce((s, i) => s + i.totalAmount, 0);
    const totalLabor = invoices.reduce((s, i) => s + i.laborTotal, 0);
    const totalParts = invoices.reduce((s, i) => s + i.partsTotal, 0);
    const avgTicket = invoices.length ? Math.round(totalRevenue / invoices.length) : 0;
    const avgCycle = invoices.length
      ? Math.round(invoices.reduce((s, i) => s + i.cycleMinutes, 0) / invoices.length)
      : 0;
    const wipTotal = workOrders
      .filter((w) => w.stage !== 'exiting')
      .reduce((s, w) => s + w.estimateTotal, 0);

    // Revenue by category
    const catMap = new Map<string, number>();
    for (const inv of invoices) {
      catMap.set(inv.category, (catMap.get(inv.category) || 0) + inv.totalAmount);
    }
    for (const wo of workOrders.filter((w) => w.stage !== 'exiting')) {
      catMap.set(wo.category, (catMap.get(wo.category) || 0) + wo.estimateTotal);
    }
    const categoryRows = Array.from(catMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    const maxCatValue = Math.max(1, ...categoryRows.map((c) => c.value));

    // Stage funnel counts
    const stageCounts = REPAIR_STAGE_ORDER.map((stage) => ({
      stage,
      label: STAGE_META[stage].shortLabel,
      color: STAGE_META[stage].colorHex,
      count: workOrders.filter((w) => w.stage === stage).length,
    }));
    const maxStageCount = Math.max(1, ...stageCounts.map((s) => s.count));

    return {
      totalRevenue,
      totalLabor,
      totalParts,
      avgTicket,
      avgCycle,
      wipTotal,
      categoryRows,
      maxCatValue,
      stageCounts,
      maxStageCount,
      lowParts: parts.filter((p) => p.inStock <= p.reorderPoint).length,
    };
  }, [workOrders, invoices, parts]);

  const exportCsv = () => {
    const header = [
      'RO Number',
      'Vehicle',
      'Customer',
      'Service',
      'Category',
      'Technician',
      'Labor',
      'Parts',
      'Total',
      'Cycle Min',
      'Closed At',
    ];
    const rows = invoices.map((inv) => [
      inv.roNumber,
      inv.vehicleLabel,
      inv.customerName,
      inv.serviceTitle,
      inv.category,
      inv.techName,
      inv.laborTotal,
      inv.partsTotal,
      inv.totalAmount,
      inv.cycleMinutes,
      inv.closedAt,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bayline-daily-invoices.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full overflow-y-auto bayline-scroll p-6 lg:p-8 space-y-6">
      <div className="max-w-[1360px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Daily Operations Report
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All metrics update live as vehicles complete repair stages and close out invoices.
            </p>
          </div>
          <button
            onClick={exportCsv}
            className="h-9 px-3.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 self-start sm:self-auto"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111827] divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Closed Revenue</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              ${stats.totalRevenue.toLocaleString()}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
              ${stats.wipTotal.toLocaleString()} in WIP
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Average Repair Order</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              ${stats.avgTicket.toLocaleString()}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
              {invoices.length} invoices closed
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Avg. Cycle Time</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {stats.avgCycle} min
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
              {occupancyPct}% bay utilization
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Labor / Parts Split</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {Math.round(
                (stats.totalLabor / Math.max(1, stats.totalLabor + stats.totalParts)) * 100
              )}
              %
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
              ${stats.totalLabor.toLocaleString()} L / ${stats.totalParts.toLocaleString()} P
            </div>
          </div>
        </div>

        {/* Analytics Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Revenue by Service Category */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Revenue Pipeline by Category
              </h3>
              <span className="text-[11px] text-slate-500">Closed + WIP</span>
            </div>
            <div className="space-y-3">
              {stats.categoryRows.map((row) => (
                <div key={row.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 dark:text-slate-300">{row.name}</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                      ${row.value.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all duration-300"
                      style={{ width: `${(row.value / stats.maxCatValue) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Stage Distribution SVG Bar Chart */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Active Shop Stage Distribution
              </h3>
              <span className="text-[11px] text-slate-500">Live count</span>
            </div>
            <svg viewBox="0 0 420 190" className="w-full h-48 overflow-visible">
              {stats.stageCounts.map((item, idx) => {
                const barW = 46;
                const gap = 22;
                const x = 18 + idx * (barW + gap);
                const barH = Math.max(8, (item.count / stats.maxStageCount) * 124);
                const y = 148 - barH;
                return (
                  <g key={item.stage}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx={6}
                      fill={item.color}
                      opacity={0.88}
                    />
                    <text
                      x={x + barW / 2}
                      y={y - 8}
                      textAnchor="middle"
                      className="fill-slate-900 dark:fill-white text-[12px] font-mono font-semibold"
                    >
                      {item.count}
                    </text>
                    <text
                      x={x + barW / 2}
                      y={170}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 text-[10px]"
                    >
                      {item.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Closed Invoices Table + Activity Stream */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Closed Invoices
              </h3>
              <span className="font-mono text-[11px] tabular-nums text-slate-500">
                {invoices.length} today
              </span>
            </div>
            <div className="overflow-x-auto bayline-scroll">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-4">RO</th>
                    <th className="py-2.5 px-4">Vehicle / Customer</th>
                    <th className="py-2.5 px-4">Service</th>
                    <th className="py-2.5 px-4 text-right">Cycle</th>
                    <th className="py-2.5 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {inv.roNumber}
                        <div className="text-[10px] text-slate-400">{inv.closedAt}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900 dark:text-white">
                          {inv.vehicleLabel}
                        </div>
                        <div className="text-[11px] text-slate-500">{inv.customerName}</div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                        {inv.serviceTitle}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {inv.cycleMinutes}m
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        ${inv.totalAmount.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Recent Shop Events
              </h3>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[340px] overflow-y-auto bayline-scroll">
              {activityLog.map((entry) => (
                <div key={entry.id} className="px-5 py-3 text-xs space-y-0.5">
                  <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                    {entry.timeLabel}
                    {entry.roNumber ? ` · ${entry.roNumber}` : ''}
                  </div>
                  <div className="text-slate-700 dark:text-slate-200">{entry.message}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
