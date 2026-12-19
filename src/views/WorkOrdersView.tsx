import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Plus, Search } from 'lucide-react';
import { BAY_CONFIGS } from '../data/seedData';
import {
  REPAIR_STAGE_ORDER,
  RepairStage,
  STAGE_META,
  Technician,
  WorkOrder,
} from '../types/shop';

interface WorkOrdersViewProps {
  workOrders: WorkOrder[];
  technicians: Technician[];
  onInspectVehicle: (roId: string) => void;
  onTransitionStage: (roId: string, stage: RepairStage) => void;
  onOpenNewOrder: () => void;
}

export function WorkOrdersView({
  workOrders,
  technicians,
  onInspectVehicle,
  onTransitionStage,
  onOpenNewOrder,
}: WorkOrdersViewProps) {
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<RepairStage | 'all'>('all');

  const activeOrders = useMemo(
    () => workOrders.filter((w) => w.stage !== 'exiting'),
    [workOrders]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeOrders.filter((wo) => {
      if (stageFilter !== 'all' && wo.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        wo.roNumber.toLowerCase().includes(q) ||
        wo.make.toLowerCase().includes(q) ||
        wo.model.toLowerCase().includes(q) ||
        wo.plate.toLowerCase().includes(q) ||
        wo.customerName.toLowerCase().includes(q) ||
        wo.serviceTitle.toLowerCase().includes(q)
      );
    });
  }, [activeOrders, query, stageFilter]);

  return (
    <div className="h-full overflow-y-auto bayline-scroll p-6 lg:p-8 space-y-6">
      <div className="max-w-[1360px] mx-auto space-y-5">
        {/* Stage Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto">
            <button
              onClick={() => setStageFilter('all')}
              className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                stageFilter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All ({activeOrders.length})
            </button>
            {REPAIR_STAGE_ORDER.map((stage) => {
              const count = activeOrders.filter((w) => w.stage === stage).length;
              return (
                <button
                  key={stage}
                  onClick={() => setStageFilter(stage)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    stageFilter === stage
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {STAGE_META[stage].shortLabel}{' '}
                  <span className="font-mono text-[11px] opacity-65 tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search RO#, customer, plate..."
                className="h-9 pl-8 pr-3 w-56 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={onOpenNewOrder}
              className="h-9 px-3.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> New RO
            </button>
          </div>
        </div>

        {/* Work Orders Table */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="overflow-x-auto bayline-scroll">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/40">
                  <th className="py-3 px-4">RO / Plate</th>
                  <th className="py-3 px-4">Vehicle & Service</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Bay</th>
                  <th className="py-3 px-4">Technician</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4 text-right">Estimate</th>
                  <th className="py-3 px-4 text-right">Progress</th>
                  <th className="py-3 px-4 text-right">Yard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-500">
                      No work orders match your filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((wo) => {
                    const bay = BAY_CONFIGS.find((b) => b.id === wo.bayId);
                    const tech = technicians.find((t) => t.id === wo.techId);
                    const meta = STAGE_META[wo.stage];

                    return (
                      <tr
                        key={wo.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-mono font-semibold text-slate-900 dark:text-white">
                            {wo.roNumber}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {wo.plate} · {wo.createdAt}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-sm border border-slate-300 dark:border-slate-600 shrink-0"
                              style={{ backgroundColor: wo.paintHex }}
                            />
                            <span>
                              {wo.year} {wo.make} {wo.model}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {wo.serviceTitle}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="text-slate-800 dark:text-slate-200">
                            {wo.customerName}
                          </div>
                          <div className="text-[11px] text-slate-400 capitalize">
                            {wo.priority === 'normal' ? 'Standard' : wo.priority}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {bay ? `Bay ${bay.number}` : wo.stage === 'ready' ? 'Pickup' : 'Intake'}
                        </td>
                        <td className="py-3 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {tech ? tech.name : <span className="text-slate-400">Unassigned</span>}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <select
                            value={wo.stage}
                            onChange={(e) =>
                              onTransitionStage(wo.id, e.target.value as RepairStage)
                            }
                            className={`h-7 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 ${meta.textClass}`}
                          >
                            {REPAIR_STAGE_ORDER.map((s) => (
                              <option key={s} value={s} className="text-slate-900 dark:text-white">
                                {STAGE_META[s].label}
                              </option>
                            ))}
                            <option value="exiting" className="text-emerald-700">
                              Checkout & Close
                            </option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-white whitespace-nowrap">
                          ${wo.estimateTotal.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {Math.round(wo.progressPct)}%
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            onClick={() => onInspectVehicle(wo.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            Focus 3D <ArrowUpRight className="w-3 h-3" />
                          </button>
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
