import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { BAY_CONFIGS } from '../data/seedData';
import { STAGE_META, Technician, WorkOrder } from '../types/shop';

interface TechniciansViewProps {
  technicians: Technician[];
  workOrders: WorkOrder[];
  onAssignTech: (roId: string, techId: string) => void;
  onInspectVehicle: (roId: string) => void;
}

export function TechniciansView({
  technicians,
  workOrders,
  onAssignTech,
  onInspectVehicle,
}: TechniciansViewProps) {
  const avgEff = Math.round(
    technicians.reduce((s, t) => s + t.efficiencyPct, 0) / Math.max(1, technicians.length)
  );
  const totalBilled = technicians.reduce((s, t) => s + t.billedHoursToday, 0);
  const activeOrders = workOrders.filter((w) => w.stage !== 'exiting' && w.stage !== 'ready');

  return (
    <div className="h-full overflow-y-auto bayline-scroll p-6 lg:p-8 space-y-6">
      <div className="max-w-[1360px] mx-auto space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111827] divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Technicians On Shift</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {technicians.length}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Working / En Route</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
              {technicians.filter((t) => t.status !== 'idle').length}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Avg. Efficiency</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {avgEff}%
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Billed Hours Today</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {totalBilled.toFixed(1)} hrs
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {technicians.map((tech) => {
            const assignedOrder = workOrders.find(
              (w) => w.techId === tech.id && w.stage !== 'exiting' && w.stage !== 'ready'
            );
            const homeBay = BAY_CONFIGS.find((b) => b.id === tech.homeBayId);

            return (
              <div
                key={tech.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white font-display font-bold text-sm shrink-0"
                        style={{ backgroundColor: tech.avatarHue }}
                      >
                        {tech.initials}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
                          {tech.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {tech.role}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0">
                      {tech.status === 'walking_parts'
                        ? 'At Parts'
                        : tech.status === 'working'
                          ? 'In Bay'
                          : 'Available'}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {tech.certification} · {tech.specialty}
                  </div>

                  <dl className="grid grid-cols-3 gap-2 py-2.5 border-y border-slate-100 dark:border-slate-800 text-xs">
                    <div>
                      <dt className="text-[11px] text-slate-500">Efficiency</dt>
                      <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {tech.efficiencyPct}%
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-slate-500">Billed</dt>
                      <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {tech.billedHoursToday.toFixed(1)}h
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-slate-500">Home Bay</dt>
                      <dd className="font-mono tabular-nums text-slate-900 dark:text-white">
                        {homeBay ? `Bay ${homeBay.number}` : 'Float'}
                      </dd>
                    </div>
                  </dl>

                  {/* Current Assignment */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Active Work Order
                    </div>
                    {assignedOrder ? (
                      <button
                        onClick={() => onInspectVehicle(assignedOrder.id)}
                        className="w-full text-left flex items-center justify-between gap-2 group"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                            {assignedOrder.roNumber} · {assignedOrder.make} {assignedOrder.model}
                          </div>
                          <div className={`text-[11px] ${STAGE_META[assignedOrder.stage].textClass}`}>
                            {STAGE_META[assignedOrder.stage].label} · {Math.round(assignedOrder.progressPct)}%
                          </div>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 shrink-0" />
                      </button>
                    ) : (
                      <div className="text-xs text-slate-400">Unassigned — ready for next RO</div>
                    )}
                  </div>
                </div>

                {/* Quick Assign Dropdown */}
                <label className="space-y-1 text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">Reassign to RO</span>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        onAssignTech(e.target.value, tech.id);
                        e.target.value = '';
                      }
                    }}
                    className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Assign work order...</option>
                    {activeOrders.map((wo) => (
                      <option key={wo.id} value={wo.id}>
                        {wo.roNumber} · {wo.make} {wo.model}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
