import React from 'react';
import { BAY_CONFIGS } from '../data/seedData';
import { STAGE_META, Technician, WorkOrder } from '../types/shop';

interface BayScheduleViewProps {
  workOrders: WorkOrder[];
  technicians: Technician[];
  shiftStartHour: number;
  shiftEndHour: number;
  onInspectVehicle: (roId: string) => void;
  onInspectBay: (bayId: string) => void;
}

export function BayScheduleView({
  workOrders,
  technicians,
  shiftStartHour,
  shiftEndHour,
  onInspectVehicle,
  onInspectBay,
}: BayScheduleViewProps) {
  const startH = Math.max(6, Math.min(10, shiftStartHour));
  const endH = Math.max(startH + 6, Math.min(20, shiftEndHour));
  const totalHours = endH - startH;
  const hours = Array.from({ length: totalHours + 1 }, (_, i) => startH + i);
  const currentHourMarker = 11.75; // 11:45 AM visual shop clock line

  const queuedOrders = workOrders.filter((w) => w.stage === 'intake');
  const readyOrders = workOrders.filter((w) => w.stage === 'ready');

  return (
    <div className="h-full overflow-y-auto bayline-scroll p-6 lg:p-8 space-y-6">
      <div className="max-w-[1360px] mx-auto space-y-6">
        {/* Timeline Header Summary */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Service Bay Dispatch Board
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any scheduled vehicle block to focus and inspect it inside the 3D Bay Yard.
            </p>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Shift {startH}:00 — {endH}:00 · {queuedOrders.length} waiting in intake ·{' '}
            {readyOrders.length} ready pickup
          </div>
        </div>

        {/* Gantt Grid */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="overflow-x-auto bayline-scroll">
            <div className="min-w-[820px]">
              {/* Hours Axis */}
              <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40">
                <div className="w-48 shrink-0 px-4 py-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-slate-800">
                  Service Bay
                </div>
                <div className="flex-1 flex">
                  {hours.slice(0, -1).map((h) => (
                    <div
                      key={h}
                      className="flex-1 py-2.5 px-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 border-r border-slate-100 dark:border-slate-800/70 last:border-r-0"
                    >
                      {h > 12 ? `${h - 12} PM` : h === 12 ? '12 PM' : `${h} AM`}
                    </div>
                  ))}
                </div>
              </div>

              {/* Bay Rows */}
              <div className="relative divide-y divide-slate-100 dark:divide-slate-800/80">
                {/* Current Time vertical marker */}
                <div
                  className="pointer-events-none absolute top-0 bottom-0 w-px bg-blue-600/70 z-10"
                  style={{
                    left: `calc(12rem + (100% - 12rem) * ${
                      (currentHourMarker - startH) / totalHours
                    })`,
                  }}
                />

                {BAY_CONFIGS.map((bay) => {
                  const bayJobs = workOrders.filter(
                    (w) => w.bayId === bay.id && w.stage !== 'exiting'
                  );

                  return (
                    <div key={bay.id} className="flex min-h-[76px]">
                      <button
                        onClick={() => onInspectBay(bay.id)}
                        className="w-48 shrink-0 px-4 py-3 text-left border-r border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <div className="font-display font-semibold text-xs text-slate-900 dark:text-white">
                          Bay {bay.number}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {bay.typeLabel}
                        </div>
                      </button>

                      <div className="flex-1 relative flex items-center">
                        {/* Vertical hour guide lines */}
                        <div className="absolute inset-0 flex pointer-events-none">
                          {hours.slice(0, -1).map((h) => (
                            <div
                              key={h}
                              className="flex-1 border-r border-slate-100 dark:border-slate-800/60 last:border-r-0"
                            />
                          ))}
                        </div>

                        {bayJobs.length === 0 ? (
                          <div className="px-4 text-[11px] text-slate-400 italic">
                            Open slot — available for dispatch
                          </div>
                        ) : (
                          bayJobs.map((job) => {
                            const leftPct = Math.max(
                              0,
                              Math.min(85, ((job.scheduledStartHour - startH) / totalHours) * 100)
                            );
                            const widthPct = Math.max(
                              14,
                              Math.min(100 - leftPct, (job.scheduledDurationHours / totalHours) * 100)
                            );
                            const meta = STAGE_META[job.stage];
                            const tech = technicians.find((t) => t.id === job.techId);

                            return (
                              <button
                                key={job.id}
                                onClick={() => onInspectVehicle(job.id)}
                                style={{
                                  left: `${leftPct}%`,
                                  width: `${widthPct}%`,
                                  backgroundColor: `${meta.colorHex}18`,
                                  borderColor: `${meta.colorHex}55`,
                                }}
                                className="absolute top-2.5 bottom-2.5 rounded-lg border px-3 py-1.5 text-left hover:brightness-95 dark:hover:brightness-110 transition-all overflow-hidden"
                              >
                                <div className="flex items-center justify-between gap-2 text-[11px]">
                                  <span
                                    className="font-mono font-semibold truncate"
                                    style={{ color: meta.colorHex }}
                                  >
                                    {job.roNumber} · {job.make} {job.model}
                                  </span>
                                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                                    {Math.round(job.progressPct)}%
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-700 dark:text-slate-200 truncate mt-0.5">
                                  {job.serviceTitle}
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                  {tech?.name || 'Unassigned'} · {meta.shortLabel}
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Intake Queue Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Intake Lane Queue
              </h3>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {queuedOrders.length} waiting
              </span>
            </div>
            {queuedOrders.length === 0 ? (
              <p className="text-xs text-slate-500">Intake lane is clear.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {queuedOrders.map((wo) => (
                  <button
                    key={wo.id}
                    onClick={() => onInspectVehicle(wo.id)}
                    className="w-full py-2.5 flex items-center justify-between text-left hover:opacity-80 transition-opacity"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        {wo.roNumber} · {wo.year} {wo.make} {wo.model}
                      </div>
                      <div className="text-[11px] text-slate-500">{wo.serviceTitle}</div>
                    </div>
                    <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                      Assign →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Ready for Pickup
              </h3>
              <span className="font-mono text-xs tabular-nums text-emerald-600 dark:text-emerald-400">
                {readyOrders.length} staged
              </span>
            </div>
            {readyOrders.length === 0 ? (
              <p className="text-xs text-slate-500">No vehicles currently staged in pickup lane.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {readyOrders.map((wo) => (
                  <button
                    key={wo.id}
                    onClick={() => onInspectVehicle(wo.id)}
                    className="w-full py-2.5 flex items-center justify-between text-left hover:opacity-80 transition-opacity"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        {wo.roNumber} · {wo.year} {wo.make} {wo.model}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {wo.customerName} · ${wo.estimateTotal.toLocaleString()}
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      Checkout →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
