import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CarFront,
  Moon,
  Package,
  Plus,
  Search,
  Sun,
  Users,
  Wrench,
} from 'lucide-react';
import { BAY_CONFIGS } from '../data/seedData';
import {
  CameraPreset,
  PartItem,
  STAGE_META,
  SelectionTarget,
  Technician,
  ThemeMode,
  ViewId,
  WorkOrder,
} from '../types/shop';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  workOrders: WorkOrder[];
  parts: PartItem[];
  technicians: Technician[];
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectView: (view: ViewId) => void;
  onFocusTarget: (target: SelectionTarget) => void;
  onSetCameraPreset: (preset: CameraPreset) => void;
  onOpenNewOrder: () => void;
}

interface PaletteEntry {
  id: string;
  group: string;
  label: string;
  meta: string;
  icon: React.ComponentType<{ className?: string }>;
  onRun: () => void;
}

export function CommandPalette({
  open,
  onClose,
  workOrders,
  parts,
  technicians,
  theme,
  onToggleTheme,
  onSelectView,
  onFocusTarget,
  onSetCameraPreset,
  onOpenNewOrder,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteEntry[] = [];

    // Actions
    list.push({
      id: 'act-new-ro',
      group: 'Quick Actions',
      label: 'New Work Order',
      meta: 'Dispatch vehicle to bay or intake',
      icon: Plus,
      onRun: () => {
        onClose();
        onOpenNewOrder();
      },
    });
    list.push({
      id: 'act-theme',
      group: 'Quick Actions',
      label: theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
      meta: 'Appearance',
      icon: theme === 'dark' ? Sun : Moon,
      onRun: () => {
        onToggleTheme();
        onClose();
      },
    });

    // Camera presets
    const camPresets: Array<{ id: CameraPreset; label: string }> = [
      { id: 'overview', label: 'Camera: Overview' },
      { id: 'intake', label: 'Camera: Intake Lane' },
      { id: 'lifts', label: 'Camera: Lift Bays' },
      { id: 'parts', label: 'Camera: Parts Counter' },
    ];
    for (const c of camPresets) {
      list.push({
        id: `cam-${c.id}`,
        group: 'Views',
        label: c.label,
        meta: 'Bay Yard 3D',
        icon: CarFront,
        onRun: () => {
          onSelectView('yard');
          onSetCameraPreset(c.id);
          onClose();
        },
      });
    }

    // Pages
    const views: Array<{ id: ViewId; label: string }> = [
      { id: 'yard', label: 'Bay Yard (3D Scene)' },
      { id: 'inventory', label: 'Parts Inventory' },
      { id: 'orders', label: 'Work Orders' },
      { id: 'schedule', label: 'Bay Schedule' },
      { id: 'equipment', label: 'Lifts & Equipment' },
      { id: 'technicians', label: 'Technicians' },
      { id: 'reports', label: 'Reports & Analytics' },
      { id: 'settings', label: 'Settings' },
    ];
    for (const v of views) {
      list.push({
        id: `view-${v.id}`,
        group: 'Pages',
        label: v.label,
        meta: 'Navigate',
        icon: ArrowRight,
        onRun: () => {
          onSelectView(v.id);
          onClose();
        },
      });
    }

    // Live Work Orders / Vehicles
    for (const wo of workOrders.filter((w) => w.stage !== 'exiting')) {
      list.push({
        id: `wo-${wo.id}`,
        group: 'Vehicles & Work Orders',
        label: `${wo.roNumber} · ${wo.year} ${wo.make} ${wo.model}`,
        meta: `${wo.plate} · ${wo.customerName} · ${STAGE_META[wo.stage].shortLabel}`,
        icon: CarFront,
        onRun: () => {
          onSelectView('yard');
          onFocusTarget({ kind: 'vehicle', id: wo.id });
          onClose();
        },
      });
    }

    // Bays
    for (const bay of BAY_CONFIGS) {
      list.push({
        id: `bay-${bay.id}`,
        group: 'Service Bays',
        label: bay.label,
        meta: bay.typeLabel,
        icon: Wrench,
        onRun: () => {
          onSelectView('yard');
          onFocusTarget({ kind: 'bay', id: bay.id });
          onClose();
        },
      });
    }

    // Parts
    for (const p of parts) {
      list.push({
        id: `part-${p.id}`,
        group: 'Parts',
        label: `${p.sku} · ${p.name}`,
        meta: `${p.inStock} in stock · Bin ${p.binLocation}`,
        icon: Package,
        onRun: () => {
          onSelectView('inventory');
          onClose();
        },
      });
    }

    // Technicians
    for (const t of technicians) {
      list.push({
        id: `tech-${t.id}`,
        group: 'Technicians',
        label: t.name,
        meta: `${t.role} · ${t.certification}`,
        icon: Users,
        onRun: () => {
          onSelectView('technicians');
          onClose();
        },
      });
    }

    if (!q) return list.slice(0, 14);
    return list
      .filter(
        (e) =>
          e.label.toLowerCase().includes(q) ||
          e.meta.toLowerCase().includes(q) ||
          e.group.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [
    query,
    workOrders,
    parts,
    technicians,
    theme,
    onClose,
    onOpenNewOrder,
    onToggleTheme,
    onSelectView,
    onSetCameraPreset,
    onFocusTarget,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(entries.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && entries[activeIndex]) {
        e.preventDefault();
        entries[activeIndex].onRun();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, entries, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
      <div
        className="fixed inset-0 bg-slate-950/45"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick jump search"
        className="relative z-10 w-full max-w-xl rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 h-12 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search vehicles, RO#, bays, parts SKU, technicians..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <kbd className="font-mono text-[11px] text-slate-400 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5">
            ESC
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto bayline-scroll py-2">
          {entries.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500">
              No matching records for &ldquo;{query}&rdquo;
            </div>
          ) : (
            entries.map((entry, idx) => {
              const Icon = entry.icon;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={entry.id}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={entry.onRun}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                    isActive
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium truncate">{entry.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {entry.group} · {entry.meta}
                      </div>
                    </div>
                  </div>
                  {isActive && (
                    <ArrowRight className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
