import React from 'react';
import {
  BarChart3,
  CalendarClock,
  CarFront,
  ClipboardList,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
  Users,
  Wrench,
} from 'lucide-react';
import { ThemeMode, ViewId } from '../types/shop';

interface SidebarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  counts: {
    activeOrders: number;
    lowStock: number;
    occupiedBays: number;
    totalBays: number;
    maintenanceEquip: number;
    activeTechs: number;
    totalTechs: number;
  };
}

interface NavItem {
  id: ViewId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  meta?: (c: SidebarProps['counts']) => string | null;
  warn?: (c: SidebarProps['counts']) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'yard',
    label: 'Bay Yard',
    icon: CarFront,
    meta: (c) => `${c.occupiedBays}/${c.totalBays}`,
  },
  {
    id: 'inventory',
    label: 'Parts Inventory',
    icon: Package,
    meta: (c) => (c.lowStock > 0 ? `${c.lowStock} low` : null),
    warn: (c) => c.lowStock > 0,
  },
  {
    id: 'orders',
    label: 'Work Orders',
    icon: ClipboardList,
    meta: (c) => `${c.activeOrders}`,
  },
  {
    id: 'schedule',
    label: 'Bay Schedule',
    icon: CalendarClock,
  },
  {
    id: 'equipment',
    label: 'Lifts & Equipment',
    icon: Wrench,
    meta: (c) => (c.maintenanceEquip > 0 ? `${c.maintenanceEquip} svc` : null),
    warn: (c) => c.maintenanceEquip > 0,
  },
  {
    id: 'technicians',
    label: 'Technicians',
    icon: Users,
    meta: (c) => `${c.activeTechs}/${c.totalTechs}`,
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: BarChart3,
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
  },
];

export function Sidebar({
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  theme,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
  counts,
}: SidebarProps) {
  const navContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#0F1623] border-r border-slate-200/90 dark:border-slate-800/90 select-none">
      {/* Brand Header */}
      <div
        className={`h-14 flex items-center border-b border-slate-200/80 dark:border-slate-800/80 shrink-0 ${
          collapsed ? 'justify-center px-2' : 'px-4 justify-between'
        }`}
      >
        <button
          onClick={() => {
            onSelectView('yard');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 focus:outline-none whitespace-nowrap shrink-0"
        >
          <span className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center text-white font-display font-bold text-sm shrink-0">
            B
          </span>
          {!collapsed && (
            <span className="font-display font-bold text-[15px] tracking-tight text-slate-900 dark:text-white">
              Bayline
            </span>
          )}
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 py-3 px-2.5 space-y-0.5 overflow-y-auto bayline-scroll">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          const metaText = item.meta ? item.meta(counts) : null;
          const isWarn = item.warn ? item.warn(counts) : false;

          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center rounded-md text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                collapsed ? 'justify-center h-10 px-0' : 'justify-between h-9 px-2.5'
              } ${
                active
                  ? 'bg-slate-900 text-white dark:bg-blue-600 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && metaText && (
                <span
                  className={`font-mono text-[11px] tabular-nums shrink-0 ${
                    active
                      ? 'text-white/80'
                      : isWarn
                        ? 'text-amber-600 dark:text-amber-400 font-medium'
                        : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {metaText}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Utility Bar */}
      <div className="p-2.5 border-t border-slate-200/80 dark:border-slate-800/80 space-y-1 shrink-0">
        <button
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className={`w-full flex items-center rounded-md text-[13px] font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100 transition-colors h-9 ${
            collapsed ? 'justify-center px-0' : 'px-2.5 gap-2.5'
          }`}
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 shrink-0" />
          ) : (
            <Moon className="w-4 h-4 shrink-0" />
          )}
          {!collapsed && (
            <span className="whitespace-nowrap">
              {theme === 'dark' ? 'Light theme' : 'Dark theme'}
            </span>
          )}
        </button>

        <button
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`hidden lg:flex w-full items-center rounded-md text-[13px] font-medium text-slate-500 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100 transition-colors h-9 ${
            collapsed ? 'justify-center px-0' : 'px-2.5 gap-2.5'
          }`}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4 shrink-0" />
          ) : (
            <PanelLeftClose className="w-4 h-4 shrink-0" />
          )}
          {!collapsed && <span className="whitespace-nowrap">Collapse</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop rail */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ease-bayline h-screen ${
          collapsed ? 'w-[64px]' : 'w-[228px]'
        }`}
      >
        {navContent}
      </aside>

      {/* Mobile slide-in drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[240px] max-w-[80vw] h-full shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
