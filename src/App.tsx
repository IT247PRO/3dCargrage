import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Menu,
  Pause,
  Play,
  Plus,
  Search,
} from 'lucide-react';
import { CommandPalette } from './components/CommandPalette';
import { InspectionDrawer } from './components/InspectionDrawer';
import { NewWorkOrderModal } from './components/NewWorkOrderModal';
import { Sidebar } from './components/Sidebar';
import { useShopSimulation } from './hooks/useShopSimulation';
import { GarageViewport } from './scene/GarageViewport';
import {
  CameraPreset,
  HoverInfo,
  SelectionTarget,
  ThemeMode,
  ViewId,
} from './types/shop';
import { BayScheduleView } from './views/BayScheduleView';
import { EquipmentView } from './views/EquipmentView';
import { PartsInventoryView } from './views/PartsInventoryView';
import { ReportsView } from './views/ReportsView';
import { SettingsView } from './views/SettingsView';
import { TechniciansView } from './views/TechniciansView';
import { WorkOrdersView } from './views/WorkOrdersView';

const VIEW_TITLES: Record<ViewId, string> = {
  yard: 'Bay Yard',
  inventory: 'Parts Inventory',
  orders: 'Work Orders',
  schedule: 'Bay Schedule',
  equipment: 'Lifts & Equipment',
  technicians: 'Technicians',
  reports: 'Reports',
  settings: 'Settings',
};

const THEME_STORAGE_KEY = 'bayline_theme_v1';

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  const [activeView, setActiveView] = useState<ViewId>('yard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [newOrderOpen, setNewOrderOpen] = useState(false);

  // 3D viewport controls
  const [isPlaying, setIsPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [presetVersion, setPresetVersion] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [selection, setSelection] = useState<SelectionTarget>(null);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const [focusRequest, setFocusRequest] = useState<{
    target: SelectionTarget;
    version: number;
  } | null>(null);

  const sim = useShopSimulation();

  // Global keyboard shortcuts (Cmd/Ctrl+K for palette, H to hide/show 3D dock, Space to play/pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 'h' && activeView === 'yard') {
        setDockCollapsed((c) => !c);
      } else if (e.key === 'Escape' && selection) {
        setSelection(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, selection]);

  const handleSetCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setPresetVersion((v) => v + 1);
  }, []);

  const handleFocusTarget = useCallback((target: SelectionTarget) => {
    setActiveView('yard');
    setSelection(target);
    setFocusRequest((prev) => ({
      target,
      version: (prev?.version || 0) + 1,
    }));
  }, []);

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-[#F2F4F7] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        theme={theme}
        onToggleTheme={toggleTheme}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        counts={{
          activeOrders: sim.kpis.activeOrderCount,
          lowStock: sim.kpis.lowStockCount,
          occupiedBays: sim.kpis.occupiedBays,
          totalBays: sim.kpis.totalBays,
          maintenanceEquip: sim.kpis.maintenanceEquip,
          activeTechs: sim.kpis.activeTechs,
          totalTechs: sim.kpis.totalTechs,
        }}
      />

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Command Bar */}
        <header className="h-14 shrink-0 px-4 lg:px-6 flex items-center justify-between gap-4 bg-white dark:bg-[#0F1623] border-b border-slate-200/90 dark:border-slate-800/90 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden w-9 h-9 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display font-bold text-[15px] tracking-tight text-slate-900 dark:text-white whitespace-nowrap truncate">
              {VIEW_TITLES[activeView]}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setPaletteOpen(true)}
              className="h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700/90 bg-slate-50 dark:bg-slate-900/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs flex items-center gap-2.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Search vehicles, ROs, parts...</span>
              <span className="sm:hidden">Search</span>
              <kbd className="hidden md:inline-block font-mono text-[10px] text-slate-400 border border-slate-200 dark:border-slate-700 rounded px-1 py-0.5 ml-2">
                ⌘K
              </kbd>
            </button>

            <button
              onClick={() => setNewOrderOpen(true)}
              className="h-9 px-3.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">New Work Order</span>
              <span className="sm:hidden">New RO</span>
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 relative min-h-0 overflow-hidden">
          {/* Keep the 3D WebGL canvas alive while switching views? Mounting only on 'yard' keeps CPU/GPU minimal on data views, while simulation state stays 100% live via ref */}
          {activeView === 'yard' && (
            <div className="relative w-full h-full">
              <GarageViewport
                theme={theme}
                workOrdersRef={sim.workOrdersRef}
                techniciansRef={sim.techniciansRef}
                equipmentRef={sim.equipmentRef}
                stepSimulation={sim.stepSimulation}
                isPlaying={isPlaying}
                simSpeed={simSpeed}
                cameraPreset={cameraPreset}
                presetVersion={presetVersion}
                selection={selection}
                onSelect={setSelection}
                onHoverChange={setHoverInfo}
                showTooltips={sim.settings.showTooltips}
                focusRequest={focusRequest}
              />

              {/* Top Single-Row Live KPI HUD Strip (derived 100% from simulation state) */}
              <div className="pointer-events-none absolute top-3 left-3 right-3 z-10 flex justify-center">
                <div className="pointer-events-auto hud-panel rounded-xl px-2 py-2 flex items-center divide-x divide-slate-200/80 dark:divide-slate-700/70 overflow-x-auto max-w-full">
                  <div className="px-3.5 py-0.5 shrink-0">
                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      Active Bays
                    </div>
                    <div className="font-mono font-semibold text-sm tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                      {sim.kpis.occupiedBays}/{sim.kpis.totalBays}{' '}
                      <span className="text-[11px] font-normal text-slate-400">
                        {sim.kpis.occupancyPct}%
                      </span>
                    </div>
                  </div>
                  <div className="px-3.5 py-0.5 shrink-0">
                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      In Service
                    </div>
                    <div className="font-mono font-semibold text-sm tabular-nums text-blue-600 dark:text-blue-400">
                      {sim.kpis.inService}
                    </div>
                  </div>
                  <div className="px-3.5 py-0.5 shrink-0">
                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      Intake Queue
                    </div>
                    <div className="font-mono font-semibold text-sm tabular-nums text-slate-900 dark:text-white">
                      {sim.kpis.intakeQueue}
                    </div>
                  </div>
                  <div className="px-3.5 py-0.5 shrink-0">
                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      Waiting Parts
                    </div>
                    <div
                      className={`font-mono font-semibold text-sm tabular-nums ${
                        sim.kpis.waitingParts > 0
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {sim.kpis.waitingParts}
                    </div>
                  </div>
                  <div className="px-3.5 py-0.5 shrink-0">
                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      Ready Pickup
                    </div>
                    <div className="font-mono font-semibold text-sm tabular-nums text-emerald-600 dark:text-emerald-400">
                      {sim.kpis.readyPickup}
                    </div>
                  </div>
                  <div className="px-3.5 py-0.5 shrink-0">
                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      Revenue Today
                    </div>
                    <div className="font-mono font-semibold text-sm tabular-nums text-slate-900 dark:text-white">
                      ${sim.kpis.closedRevenue.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              {/* Unified Collapsible Bottom Control Dock */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[94vw]">
                <button
                  onClick={() => setDockCollapsed((c) => !c)}
                  className="hud-panel mb-1.5 h-6 px-3 rounded-t-lg rounded-b-md text-[10px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 transition-colors"
                >
                  {dockCollapsed ? (
                    <>
                      <ChevronUp className="w-3 h-3" /> Show Controls
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3 h-3" /> Hide Controls
                    </>
                  )}
                </button>

                {!dockCollapsed && (
                  <div className="hud-panel rounded-xl px-2.5 py-2 flex items-center gap-2 overflow-x-auto max-w-full">
                    {/* Camera Presets */}
                    <div className="flex items-center gap-1 pr-2 border-r border-slate-200 dark:border-slate-700/70">
                      {(
                        [
                          { id: 'overview', label: 'Overview' },
                          { id: 'intake', label: 'Intake' },
                          { id: 'lifts', label: 'Lift Bays' },
                          { id: 'parts', label: 'Parts' },
                        ] as const
                      ).map((preset) => (
                        <button
                          key={preset.id}
                          onClick={() => handleSetCameraPreset(preset.id)}
                          className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            cameraPreset === preset.id
                              ? 'bg-slate-900 dark:bg-blue-600 text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    {/* Simulation Playback */}
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setIsPlaying((p) => !p)}
                        title={isPlaying ? 'Pause simulation' : 'Play simulation'}
                        className="h-7 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="w-3 h-3" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3" /> Play
                          </>
                        )}
                      </button>

                      <div className="flex items-center gap-0.5 pl-1">
                        {[1, 2, 4].map((spd) => (
                          <button
                            key={spd}
                            onClick={() => setSimSpeed(spd)}
                            className={`h-7 w-7 rounded-md font-mono text-[11px] font-medium transition-colors ${
                              simSpeed === spd
                                ? 'bg-blue-600 text-white'
                                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {spd}x
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Hover Tooltip */}
              {hoverInfo && (
                <div
                  className="pointer-events-none fixed z-40 hud-panel rounded-lg px-3 py-2 max-w-[240px]"
                  style={{
                    left: Math.min(window.innerWidth - 250, hoverInfo.screenX + 14),
                    top: Math.max(12, hoverInfo.screenY - 12),
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-sm shrink-0"
                      style={{ backgroundColor: hoverInfo.accentColor }}
                    />
                    <span className="font-display font-bold text-xs text-slate-900 dark:text-white truncate">
                      {hoverInfo.title}
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {hoverInfo.subtitle}
                  </div>
                  <div className="text-[11px] text-slate-700 dark:text-slate-200 mt-0.5">
                    {hoverInfo.meta}
                  </div>
                </div>
              )}

              {/* Slide-over Inspection Drawer */}
              <InspectionDrawer
                selection={selection}
                onClose={() => setSelection(null)}
                workOrders={sim.workOrders}
                technicians={sim.technicians}
                parts={sim.parts}
                equipment={sim.equipment}
                onTransitionStage={sim.transitionStage}
                onAssignTech={sim.assignTechToOrder}
                onAssignBay={sim.assignBayToOrder}
                onOrderPart={sim.orderPartRestock}
                onReceivePart={sim.receivePartStock}
                onSelectVehicle={(id) => handleFocusTarget({ kind: 'vehicle', id })}
                onSetEquipmentStatus={sim.setEquipmentStatus}
              />
            </div>
          )}

          {activeView === 'inventory' && (
            <PartsInventoryView
              parts={sim.parts}
              workOrders={sim.workOrders}
              onOrderRestock={sim.orderPartRestock}
              onReceiveStock={sim.receivePartStock}
            />
          )}

          {activeView === 'orders' && (
            <WorkOrdersView
              workOrders={sim.workOrders}
              technicians={sim.technicians}
              onInspectVehicle={(id) => handleFocusTarget({ kind: 'vehicle', id })}
              onTransitionStage={sim.transitionStage}
              onOpenNewOrder={() => setNewOrderOpen(true)}
            />
          )}

          {activeView === 'schedule' && (
            <BayScheduleView
              workOrders={sim.workOrders}
              technicians={sim.technicians}
              shiftStartHour={sim.settings.shiftStartHour}
              shiftEndHour={sim.settings.shiftEndHour}
              onInspectVehicle={(id) => handleFocusTarget({ kind: 'vehicle', id })}
              onInspectBay={(id) => handleFocusTarget({ kind: 'bay', id })}
            />
          )}

          {activeView === 'equipment' && (
            <EquipmentView
              equipment={sim.equipment}
              workOrders={sim.workOrders}
              onSetStatus={sim.setEquipmentStatus}
              onFocusBay={(id) => handleFocusTarget({ kind: 'bay', id })}
            />
          )}

          {activeView === 'technicians' && (
            <TechniciansView
              technicians={sim.technicians}
              workOrders={sim.workOrders}
              onAssignTech={sim.assignTechToOrder}
              onInspectVehicle={(id) => handleFocusTarget({ kind: 'vehicle', id })}
            />
          )}

          {activeView === 'reports' && (
            <ReportsView
              workOrders={sim.workOrders}
              invoices={sim.invoices}
              parts={sim.parts}
              activityLog={sim.activityLog}
              occupancyPct={sim.kpis.occupancyPct}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              settings={sim.settings}
              onUpdateSettings={(patch) => sim.setSettings((s) => ({ ...s, ...patch }))}
              theme={theme}
              onToggleTheme={toggleTheme}
              onResetSimulation={sim.resetSimulation}
            />
          )}
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        workOrders={sim.workOrders}
        parts={sim.parts}
        technicians={sim.technicians}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSelectView={setActiveView}
        onFocusTarget={handleFocusTarget}
        onSetCameraPreset={handleSetCameraPreset}
        onOpenNewOrder={() => setNewOrderOpen(true)}
      />

      <NewWorkOrderModal
        open={newOrderOpen}
        onClose={() => setNewOrderOpen(false)}
        onCreate={(input) => {
          const newId = sim.createWorkOrder(input);
          setActiveView('yard');
          setSelection({ kind: 'vehicle', id: newId });
        }}
        workOrders={sim.workOrders}
        laborRate={sim.settings.laborRate}
      />
    </div>
  );
}
