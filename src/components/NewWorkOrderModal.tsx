import React, { useState } from 'react';
import { X } from 'lucide-react';
import { BAY_CONFIGS, PAINT_OPTIONS } from '../data/seedData';
import { NewWorkOrderInput } from '../hooks/useShopSimulation';
import { ServiceCategory, VehicleBodyType, WorkOrder } from '../types/shop';

interface NewWorkOrderModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: NewWorkOrderInput) => void;
  workOrders: WorkOrder[];
  laborRate: number;
}

const CATEGORIES: ServiceCategory[] = [
  'Brake & Chassis',
  'Engine & Driveline',
  'Alignment & Suspension',
  'Diagnostics & EV',
  'Tires & Wheels',
  'Scheduled Maintenance',
];

export function NewWorkOrderModal({
  open,
  onClose,
  onCreate,
  workOrders,
  laborRate,
}: NewWorkOrderModalProps) {
  const [make, setMake] = useState('Audi');
  const [model, setModel] = useState('Q5');
  const [year, setYear] = useState(2023);
  const [bodyType, setBodyType] = useState<VehicleBodyType>('suv');
  const [paintHex, setPaintHex] = useState(PAINT_OPTIONS[4].hex);
  const [plate, setPlate] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('(415) 555-0199');
  const [serviceTitle, setServiceTitle] = useState('Brake Pads & Inspection');
  const [category, setCategory] = useState<ServiceCategory>('Brake & Chassis');
  const [priority, setPriority] = useState<'normal' | 'urgent' | 'fleet'>('normal');
  const [laborHours, setLaborHours] = useState(2.0);
  const [assignBayId, setAssignBayId] = useState('');
  const [notes, setNotes] = useState('');

  if (!open) return null;

  const occupiedBays = new Set(workOrders.filter((w) => w.bayId).map((w) => w.bayId));
  const estTotal = Math.round(laborHours * laborRate + 140);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const paintObj = PAINT_OPTIONS.find((p) => p.hex === paintHex) || PAINT_OPTIONS[0];
    onCreate({
      year: Number(year) || 2023,
      make: make.trim() || 'Toyota',
      model: model.trim() || 'Camry',
      trim: 'Standard',
      bodyType,
      paintHex,
      paintName: paintObj.name,
      plate,
      customerName: customerName.trim() || 'Walk-in Guest',
      customerPhone,
      serviceTitle: serviceTitle.trim() || 'General Inspection',
      category,
      priority,
      laborHours: Number(laborHours) || 1.5,
      estimateTotal: estTotal,
      notes: notes.trim(),
      assignBayId: assignBayId || null,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/50" onClick={onClose} aria-hidden="true" />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-lg rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              New Work Order
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dispatches a live vehicle directly into the 3D service yard
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-md flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto bayline-scroll text-xs">
          <div className="grid grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Year</span>
              <input
                type="number"
                min={1995}
                max={2027}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Make</span>
              <input
                required
                value={make}
                onChange={(e) => setMake(e.target.value)}
                className="w-full h-9 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Model</span>
              <input
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full h-9 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Body Style</span>
              <select
                value={bodyType}
                onChange={(e) => setBodyType(e.target.value as VehicleBodyType)}
                className="w-full h-9 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                <option value="sedan">Sedan</option>
                <option value="suv">SUV / Crossover</option>
                <option value="truck">Pickup Truck</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-600 dark:text-slate-400 font-medium">License Plate</span>
              <input
                value={plate}
                onChange={(e) => setPlate(e.target.value)}
                placeholder="Auto-assigned if blank"
                className="w-full h-9 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono uppercase"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="text-slate-600 dark:text-slate-400 font-medium">Exterior Color</span>
            <div className="flex items-center gap-2">
              {PAINT_OPTIONS.map((p) => (
                <button
                  key={p.hex}
                  type="button"
                  title={p.name}
                  onClick={() => setPaintHex(p.hex)}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    paintHex === p.hex
                      ? 'border-blue-600 scale-110'
                      : 'border-slate-300 dark:border-slate-600'
                  }`}
                  style={{ backgroundColor: p.hex }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Customer Name</span>
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Jordan Rivera"
                className="w-full h-9 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Phone</span>
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full h-9 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-slate-600 dark:text-slate-400 font-medium">Requested Service</span>
            <input
              required
              value={serviceTitle}
              onChange={(e) => setServiceTitle(e.target.value)}
              className="w-full h-9 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </label>

          <div className="grid grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                className="w-full h-9 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Priority</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'normal' | 'urgent' | 'fleet')}
                className="w-full h-9 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              >
                <option value="normal">Standard</option>
                <option value="urgent">Urgent</option>
                <option value="fleet">Fleet</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Labor Hrs</span>
              <input
                type="number"
                step={0.5}
                min={0.5}
                max={12}
                value={laborHours}
                onChange={(e) => setLaborHours(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono tabular-nums"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-slate-600 dark:text-slate-400 font-medium">Initial Dispatch</span>
            <select
              value={assignBayId}
              onChange={(e) => setAssignBayId(e.target.value)}
              className="w-full h-9 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            >
              <option value="">Pull into Service Intake Lane</option>
              {BAY_CONFIGS.filter((b) => !occupiedBays.has(b.id)).map((b) => (
                <option key={b.id} value={b.id}>
                  Direct to {b.label} ({b.typeLabel})
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-slate-600 dark:text-slate-400 font-medium">Notes</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Customer concern, symptoms, or approval notes..."
              className="w-full p-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white resize-none"
            />
          </label>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/50">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Est. total:{' '}
            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
              ${estTotal.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
            >
              Create & Dispatch
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
