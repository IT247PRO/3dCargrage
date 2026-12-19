import React from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Package,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { BAY_CONFIGS } from '../data/seedData';
import {
  EquipmentItem,
  PARTS_STATUS_LABELS,
  PartItem,
  REPAIR_STAGE_ORDER,
  RepairStage,
  STAGE_META,
  SelectionTarget,
  Technician,
  WorkOrder,
} from '../types/shop';

interface InspectionDrawerProps {
  selection: SelectionTarget;
  onClose: () => void;
  workOrders: WorkOrder[];
  technicians: Technician[];
  parts: PartItem[];
  equipment: EquipmentItem[];
  onTransitionStage: (roId: string, stage: RepairStage) => void;
  onAssignTech: (roId: string, techId: string) => void;
  onAssignBay: (roId: string, bayId: string) => void;
  onOrderPart: (partId: string) => void;
  onReceivePart: (partId: string) => void;
  onSelectVehicle: (roId: string) => void;
  onSetEquipmentStatus: (eqId: string, status: 'active' | 'idle' | 'maintenance') => void;
}

export function InspectionDrawer({
  selection,
  onClose,
  workOrders,
  technicians,
  parts,
  equipment,
  onTransitionStage,
  onAssignTech,
  onAssignBay,
  onOrderPart,
  onReceivePart,
  onSelectVehicle,
  onSetEquipmentStatus,
}: InspectionDrawerProps) {
  if (!selection) return null;

  const renderVehicleDetail = (wo: WorkOrder) => {
    const stageMeta = STAGE_META[wo.stage];
    const partsMeta = PARTS_STATUS_LABELS[wo.partsStatus];
    const bay = BAY_CONFIGS.find((b) => b.id === wo.bayId);
    const linkedParts = parts.filter((p) => wo.requiredPartIds.includes(p.id));
    const currentIdx = REPAIR_STAGE_ORDER.indexOf(wo.stage);

    return (
      <>
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {wo.roNumber} · {wo.plate} · {wo.priority === 'urgent' ? 'Urgent' : wo.priority === 'fleet' ? 'Fleet' : 'Standard'}
            </div>
            <h2 className="mt-1 font-display text-[17px] font-bold text-slate-900 dark:text-white leading-tight truncate">
              {wo.year} {wo.make} {wo.model}
            </h2>
            <p className="text-[12px] text-slate-500 dark:text-slate-400">
              {wo.trim} · {wo.paintName}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close inspector"
            className="w-8 h-8 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bayline-scroll px-5 py-4 space-y-5">
          {/* Status + Progress */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className={`font-semibold ${stageMeta.textClass}`}>
                {stageMeta.label}
              </span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {Math.round(wo.progressPct)}% · {wo.etaMinutes > 0 ? `ETA ${wo.etaMinutes}m` : 'Ready'}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.max(4, wo.progressPct))}%`,
                  backgroundColor: stageMeta.colorHex,
                }}
              />
            </div>
            {bay && bay.hasLift && (
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                <span>Lift elevation</span>
                <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  {Math.round(wo.liftProgress * 100)}% ({(wo.y * 3.28).toFixed(1)} ft)
                </span>
              </div>
            )}
          </div>

          {/* Quick Stage Transitions */}
          <div className="space-y-2">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Advance Repair Stage
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {REPAIR_STAGE_ORDER.map((stage) => {
                const m = STAGE_META[stage];
                const active = wo.stage === stage;
                return (
                  <button
                    key={stage}
                    onClick={() => onTransitionStage(wo.id, stage)}
                    className={`px-2 py-1.5 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                        : 'border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {m.shortLabel}
                  </button>
                );
              })}
            </div>
            {currentIdx >= 0 && currentIdx < REPAIR_STAGE_ORDER.length - 1 ? (
              <button
                onClick={() => onTransitionStage(wo.id, REPAIR_STAGE_ORDER[currentIdx + 1])}
                className="w-full h-9 mt-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                Move to {STAGE_META[REPAIR_STAGE_ORDER[currentIdx + 1]].label}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            ) : wo.stage === 'ready' ? (
              <button
                onClick={() => onTransitionStage(wo.id, 'exiting')}
                className="w-full h-9 mt-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Checkout & Close Invoice (${wo.estimateTotal.toLocaleString()})
              </button>
            ) : null}
          </div>

          <div className="h-px bg-slate-200/80 dark:bg-slate-800" />

          {/* Vehicle & Customer Specs */}
          <dl className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
            <div className="col-span-2">
              <dt className="text-slate-500 dark:text-slate-400">Service Job</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                {wo.serviceTitle}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Customer</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                {wo.customerName}
              </dd>
              <dd className="text-[11px] font-mono tabular-nums text-slate-400">
                {wo.customerPhone}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Estimate / Labor</dt>
              <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
                ${wo.estimateTotal.toLocaleString()}
              </dd>
              <dd className="text-[11px] font-mono tabular-nums text-slate-400">
                {wo.laborHours.toFixed(1)} hrs flat rate
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-slate-500 dark:text-slate-400">VIN</dt>
              <dd className="font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-300 mt-0.5 tracking-wide">
                {wo.vin}
              </dd>
            </div>
          </dl>

          {/* Assignments */}
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Wrench className="w-3 h-3" /> Service Bay
              </span>
              <select
                value={wo.bayId || ''}
                onChange={(e) => {
                  if (e.target.value) onAssignBay(wo.id, e.target.value);
                }}
                className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Unassigned</option>
                {BAY_CONFIGS.map((b) => (
                  <option key={b.id} value={b.id}>
                    Bay {b.number} · {b.typeLabel}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <User className="w-3 h-3" /> Technician
              </span>
              <select
                value={wo.techId || ''}
                onChange={(e) => {
                  if (e.target.value) onAssignTech(wo.id, e.target.value);
                }}
                className="w-full h-8 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Unassigned</option>
                {technicians.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="h-px bg-slate-200/80 dark:bg-slate-800" />

          {/* Parts Status */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-slate-400" /> Parts
              </span>
              <span className={`font-medium ${partsMeta.textClass}`}>{partsMeta.label}</span>
            </div>

            {linkedParts.length === 0 ? (
              <p className="text-xs text-slate-500">No inventory parts linked to this RO.</p>
            ) : (
              <div className="space-y-2">
                {linkedParts.map((part) => {
                  const low = part.inStock <= part.reorderPoint;
                  return (
                    <div
                      key={part.id}
                      className="flex items-center justify-between gap-2 py-2 border-b border-slate-100 dark:border-slate-800/80 last:border-0 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                          {part.name}
                        </div>
                        <div className="font-mono text-[11px] tabular-nums text-slate-500">
                          {part.sku} ·{' '}
                          <span className={low ? 'text-red-600 dark:text-red-400' : ''}>
                            {part.inStock} stock
                          </span>
                          {part.onOrderQty > 0 ? ` · ${part.onOrderQty} on order` : ''}
                        </div>
                      </div>
                      {part.onOrderQty > 0 ? (
                        <button
                          onClick={() => onReceivePart(part.id)}
                          className="px-2 py-1 rounded text-[11px] font-medium bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap shrink-0"
                        >
                          Receive
                        </button>
                      ) : low ? (
                        <button
                          onClick={() => onOrderPart(part.id)}
                          className="px-2 py-1 rounded text-[11px] font-medium border border-amber-500/50 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 whitespace-nowrap shrink-0"
                        >
                          Order
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {wo.notes && (
            <>
              <div className="h-px bg-slate-200/80 dark:bg-slate-800" />
              <div className="space-y-1">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Technician Notes
                </div>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {wo.notes}
                </p>
              </div>
            </>
          )}
        </div>
      </>
    );
  };

  const renderBayDetail = (bayId: string) => {
    const bay = BAY_CONFIGS.find((b) => b.id === bayId);
    if (!bay) return null;
    const occupant = workOrders.find((w) => w.bayId === bay.id);
    const eq = equipment.find((e) => e.bayId === bay.id);

    return (
      <>
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              {bay.typeLabel}
            </div>
            <h2 className="mt-0.5 font-display text-[17px] font-bold text-slate-900 dark:text-white">
              {bay.label}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bayline-scroll px-5 py-4 space-y-5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-slate-500 dark:text-slate-400">Bay Status</div>
              <div className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                {eq?.status === 'maintenance'
                  ? 'Maintenance Lockout'
                  : occupant
                    ? 'Occupied'
                    : 'Available'}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Capacity</div>
              <div className="mt-0.5 font-mono tabular-nums text-slate-900 dark:text-white">
                {bay.liftCapacityLbs > 0
                  ? `${bay.liftCapacityLbs.toLocaleString()} lb`
                  : 'Flat stall'}
              </div>
            </div>
          </div>

          {eq && (
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="font-medium text-slate-800 dark:text-slate-200">{eq.name}</div>
              <div className="text-slate-500 font-mono text-[11px] tabular-nums">
                {eq.manufacturer} {eq.model} · {eq.cyclesToday} cycles today
              </div>
              <div className="flex gap-1.5 pt-1">
                {(['active', 'idle', 'maintenance'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => onSetEquipmentStatus(eq.id, st)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium border capitalize transition-colors ${
                      eq.status === st
                        ? st === 'maintenance'
                          ? 'bg-red-600 text-white border-red-600'
                          : 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="font-medium text-slate-700 dark:text-slate-300">Current Vehicle</div>
            {occupant ? (
              <button
                onClick={() => onSelectVehicle(occupant.id)}
                className="w-full text-left p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
              >
                <div className="font-mono text-[11px] text-slate-500">
                  {occupant.roNumber} · {occupant.plate}
                </div>
                <div className="font-semibold text-sm text-slate-900 dark:text-white mt-0.5">
                  {occupant.year} {occupant.make} {occupant.model}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">{occupant.serviceTitle}</div>
                <div className={`mt-1.5 text-[11px] font-semibold ${STAGE_META[occupant.stage].textClass}`}>
                  Inspect work order →
                </div>
              </button>
            ) : (
              <p className="text-slate-500">Bay is currently open for incoming work orders.</p>
            )}
          </div>
        </div>
      </>
    );
  };

  let body: React.ReactNode = null;
  if (selection.kind === 'vehicle') {
    const wo = workOrders.find((w) => w.id === selection.id);
    if (!wo) return null;
    body = renderVehicleDetail(wo);
  } else if (selection.kind === 'bay') {
    body = renderBayDetail(selection.id);
  } else if (selection.kind === 'equipment') {
    const eq = equipment.find((e) => e.id === selection.id);
    if (!eq || !eq.bayId) return null;
    body = renderBayDetail(eq.bayId);
  }

  return (
    <aside className="hud-panel fixed top-16 right-4 bottom-4 w-[356px] max-w-[calc(100vw-2rem)] z-30 rounded-xl flex flex-col overflow-hidden transition-transform duration-200 ease-bayline">
      {body}
    </aside>
  );
}
