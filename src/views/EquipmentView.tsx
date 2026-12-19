import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { BAY_CONFIGS } from '../data/seedData';
import { EquipmentItem, EquipmentStatus, WorkOrder } from '../types/shop';

interface EquipmentViewProps {
  equipment: EquipmentItem[];
  workOrders: WorkOrder[];
  onSetStatus: (eqId: string, status: EquipmentStatus) => void;
  onFocusBay: (bayId: string) => void;
}

export function EquipmentView({
  equipment,
  workOrders,
  onSetStatus,
  onFocusBay,
}: EquipmentViewProps) {
  const activeCount = equipment.filter((e) => e.status === 'active').length;
  const maintCount = equipment.filter((e) => e.status === 'maintenance').length;
  const raisedLifts = equipment.filter((e) => e.currentLiftHeight > 0.1).length;
  const totalCycles = equipment.reduce((s, e) => s + e.cyclesToday, 0);

  return (
    <div className="h-full overflow-y-auto bayline-scroll p-6 lg:p-8 space-y-6">
      <div className="max-w-[1360px] mx-auto space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111827] divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Online Assets</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {activeCount}/{equipment.length}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Lifts Elevated</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
              {raisedLifts}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Maintenance Lockout</div>
            <div
              className={`mt-1 font-display text-2xl font-bold tabular-nums ${
                maintCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white'
              }`}
            >
              {maintCount}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Cycles Today</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {totalCycles}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {equipment.map((eq) => {
            const bay = eq.bayId ? BAY_CONFIGS.find((b) => b.id === eq.bayId) : null;
            const occupant = bay ? workOrders.find((w) => w.bayId === bay.id) : null;

            return (
              <div
                key={eq.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2 text-xs">
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {eq.category} {bay ? `· Bay ${bay.number}` : '· Utility'}
                    </span>
                    <span
                      className={`text-[11px] font-semibold capitalize ${
                        eq.status === 'maintenance'
                          ? 'text-red-600 dark:text-red-400'
                          : eq.status === 'active'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {eq.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display font-bold text-[15px] text-slate-900 dark:text-white">
                      {eq.name}
                    </h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {eq.manufacturer} {eq.model} · SN {eq.serial}
                    </div>
                  </div>

                  {/* Live lift elevation meter */}
                  {bay && bay.hasLift && (
                    <div className="pt-2 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Live Elevation</span>
                        <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {Math.round(eq.currentLiftHeight * 100)}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 transition-all duration-300"
                          style={{ width: `${Math.round(eq.currentLiftHeight * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <dl className="grid grid-cols-2 gap-y-2 pt-2 text-[11px]">
                    <div>
                      <dt className="text-slate-500">Rating</dt>
                      <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {eq.capacityLabel}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Cycles (Day / Total)</dt>
                      <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {eq.cyclesToday} / {eq.totalCycles.toLocaleString()}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Current Load</dt>
                      <dd className="text-slate-800 dark:text-slate-200 truncate">
                        {occupant ? `${occupant.make} ${occupant.model}` : 'Empty'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Next Inspection</dt>
                      <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {eq.nextServiceDue}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1">
                    {(['active', 'idle', 'maintenance'] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => onSetStatus(eq.id, st)}
                        className={`px-2 py-1 rounded text-[11px] font-medium capitalize transition-colors ${
                          eq.status === st
                            ? st === 'maintenance'
                              ? 'bg-red-600 text-white'
                              : 'bg-slate-900 dark:bg-blue-600 text-white'
                            : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  {bay && (
                    <button
                      onClick={() => onFocusBay(bay.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                    >
                      Focus 3D <ArrowUpRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
