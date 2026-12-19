import React from 'react';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import { ShopSettings, ThemeMode } from '../types/shop';

interface SettingsViewProps {
  settings: ShopSettings;
  onUpdateSettings: (patch: Partial<ShopSettings>) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onResetSimulation: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  theme,
  onToggleTheme,
  onResetSimulation,
}: SettingsViewProps) {
  return (
    <div className="h-full overflow-y-auto bayline-scroll p-6 lg:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Shop Settings
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure labor pricing, live 3D yard simulation flow, and visual preferences.
          </p>
        </div>

        {/* Appearance */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-100 dark:divide-slate-800">
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Color Theme
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Synchronizes both dashboard UI panels and the 3D auto service garage lighting.
              </p>
            </div>
            <button
              onClick={onToggleTheme}
              className="h-9 px-3.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
            </button>
          </div>

          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                3D Hover Tooltips
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Show vehicle plate, RO number, and bay status when hovering objects in the yard.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.showTooltips}
              onChange={(e) => onUpdateSettings({ showTooltips: e.target.checked })}
              className="w-4 h-4 accent-blue-600 cursor-pointer"
            />
          </div>
        </section>

        {/* Shop Rates */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
          <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
            Rates & Shift Hours
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Shop Name</span>
              <input
                value={settings.shopName}
                onChange={(e) => onUpdateSettings({ shopName: e.target.value })}
                className="w-full h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Labor Rate ($ / hr)</span>
              <input
                type="number"
                min={60}
                max={400}
                value={settings.laborRate}
                onChange={(e) => onUpdateSettings({ laborRate: Number(e.target.value) || 145 })}
                className="w-full h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Sales Tax Rate (%)</span>
              <input
                type="number"
                step={0.25}
                min={0}
                max={20}
                value={settings.taxRate}
                onChange={(e) => onUpdateSettings({ taxRate: Number(e.target.value) || 0 })}
                className="w-full h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 dark:text-slate-400">Max Intake Queue Depth</span>
              <input
                type="number"
                min={1}
                max={5}
                value={settings.maxQueueSize}
                onChange={(e) =>
                  onUpdateSettings({
                    maxQueueSize: Math.max(1, Math.min(5, Number(e.target.value) || 3)),
                  })
                }
                className="w-full h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono tabular-nums"
              />
            </label>
          </div>
        </section>

        {/* Simulation Controls */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-100 dark:divide-slate-800">
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Autonomous Shop Flow
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automatically pull queued vehicles into open bays, raise lifts, advance stages, and spawn arrivals.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoFlow}
              onChange={(e) => onUpdateSettings({ autoFlow: e.target.checked })}
              className="w-4 h-4 accent-blue-600 cursor-pointer"
            />
          </div>

          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Reset Live Simulation
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Restore all bays, lifts, parts inventory, and invoices back to the initial shift state.
              </p>
            </div>
            <button
              onClick={onResetSimulation}
              className="h-9 px-3.5 rounded-md border border-red-300 dark:border-red-900/70 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Shop
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
