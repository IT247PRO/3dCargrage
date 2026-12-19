export type ViewId =
  | 'yard'
  | 'inventory'
  | 'orders'
  | 'schedule'
  | 'equipment'
  | 'technicians'
  | 'reports'
  | 'settings';

export type ThemeMode = 'light' | 'dark';

export type CameraPreset = 'overview' | 'intake' | 'lifts' | 'parts';

export type VehicleBodyType = 'sedan' | 'suv' | 'truck';

export type RepairStage =
  | 'intake'
  | 'diagnosing'
  | 'on_lift'
  | 'waiting_parts'
  | 'qa'
  | 'ready'
  | 'exiting';

export type BayType = 'two_post' | 'alignment' | 'diagnostic' | 'tire_station';

export type PartsStatus = 'in_stock' | 'ordered' | 'backorder' | 'installed' | 'none';

export type EquipmentStatus = 'active' | 'idle' | 'maintenance';

export type TechStatus = 'working' | 'walking_parts' | 'idle' | 'break';

export type ServiceCategory =
  | 'Brake & Chassis'
  | 'Engine & Driveline'
  | 'Alignment & Suspension'
  | 'Diagnostics & EV'
  | 'Tires & Wheels'
  | 'Scheduled Maintenance';

export interface BayConfig {
  id: string;
  number: string;
  label: string;
  type: BayType;
  typeLabel: string;
  position: [number, number, number]; // world x, y, z center of bay
  approachZ: number; // z coordinate of lane turn-in point
  hasLift: boolean;
  liftMaxHeight: number;
  liftCapacityLbs: number;
}

export interface EquipmentItem {
  id: string;
  name: string;
  bayId: string | null;
  category: 'Lift' | 'Alignment' | 'Diagnostics' | 'Tire & Wheel' | 'Shop Air & Fluid';
  manufacturer: string;
  model: string;
  serial: string;
  capacityLabel: string;
  status: EquipmentStatus;
  cyclesToday: number;
  totalCycles: number;
  lastServiceDate: string;
  nextServiceDue: string;
  currentLiftHeight: number; // 0 to 1 normalized
}

export interface PartItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  supplier: string;
  binLocation: string;
  inStock: number;
  reserved: number;
  reorderPoint: number;
  unitCost: number;
  retailPrice: number;
  leadTimeDays: number;
  onOrderQty: number;
}

export interface Technician {
  id: string;
  name: string;
  initials: string;
  role: string;
  certification: string;
  specialty: ServiceCategory;
  hourlyRate: number;
  efficiencyPct: number;
  billedHoursToday: number;
  avatarHue: string;
  uniformColor: string;
  homeBayId: string | null;
  status: TechStatus;
  // Live 3D pose driven by simulation engine
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  heading: number;
  assignedRoId: string | null;
  walkTimer: number;
  hasToolCart: boolean;
}

export interface WorkOrder {
  id: string;
  roNumber: string;
  vin: string;
  plate: string;
  year: number;
  make: string;
  model: string;
  trim: string;
  bodyType: VehicleBodyType;
  paintHex: string;
  paintName: string;
  customerName: string;
  customerPhone: string;
  serviceTitle: string;
  category: ServiceCategory;
  priority: 'normal' | 'urgent' | 'fleet';
  stage: RepairStage;
  bayId: string | null;
  readySlotIndex: number | null;
  queueSlotIndex: number | null;
  techId: string | null;
  partsStatus: PartsStatus;
  requiredPartIds: string[];
  laborHours: number;
  estimateTotal: number;
  etaMinutes: number;
  progressPct: number;
  scheduledStartHour: number; // e.g., 8.5 for 8:30 AM
  scheduledDurationHours: number;
  createdAt: string;
  notes: string;
  // Live 3D kinematics driven by simulation engine
  x: number;
  y: number; // elevation above ground (from lift)
  z: number;
  heading: number; // radians, 0 = facing +Z
  speed: number;
  liftProgress: number; // 0 = ground, 1 = raised
  targetLiftProgress: number;
  stageElapsedSec: number;
  waypoints: Array<[number, number]>;
}

export interface CompletedInvoice {
  id: string;
  roNumber: string;
  vehicleLabel: string;
  customerName: string;
  serviceTitle: string;
  category: ServiceCategory;
  techName: string;
  laborTotal: number;
  partsTotal: number;
  totalAmount: number;
  cycleMinutes: number;
  closedAt: string;
}

export interface ActivityLogEntry {
  id: string;
  timeLabel: string;
  roNumber: string | null;
  message: string;
  kind: 'stage' | 'parts' | 'checkout' | 'arrival' | 'equipment';
}

export interface ShopSettings {
  shopName: string;
  laborRate: number;
  taxRate: number;
  autoFlow: boolean;
  showTooltips: boolean;
  showBayLabels: boolean;
  maxQueueSize: number;
  shiftStartHour: number;
  shiftEndHour: number;
}

export type SelectionTarget =
  | { kind: 'vehicle'; id: string }
  | { kind: 'bay'; id: string }
  | { kind: 'equipment'; id: string }
  | null;

export interface HoverInfo {
  screenX: number;
  screenY: number;
  title: string;
  subtitle: string;
  meta: string;
  accentColor: string;
}

export interface StageMeta {
  id: RepairStage;
  label: string;
  shortLabel: string;
  colorHex: string;
  textClass: string;
  swatchClass: string;
}

export const STAGE_META: Record<RepairStage, StageMeta> = {
  intake: {
    id: 'intake',
    label: 'Intake Queue',
    shortLabel: 'Intake',
    colorHex: '#64748B',
    textClass: 'text-slate-600 dark:text-slate-300',
    swatchClass: 'bg-slate-500',
  },
  diagnosing: {
    id: 'diagnosing',
    label: 'Diagnosing',
    shortLabel: 'Diagnosing',
    colorHex: '#D97706',
    textClass: 'text-amber-700 dark:text-amber-400',
    swatchClass: 'bg-amber-500',
  },
  on_lift: {
    id: 'on_lift',
    label: 'On Lift',
    shortLabel: 'On Lift',
    colorHex: '#2563EB',
    textClass: 'text-blue-700 dark:text-blue-400',
    swatchClass: 'bg-blue-600',
  },
  waiting_parts: {
    id: 'waiting_parts',
    label: 'Waiting Parts',
    shortLabel: 'Wait Parts',
    colorHex: '#DC2626',
    textClass: 'text-red-700 dark:text-red-400',
    swatchClass: 'bg-red-600',
  },
  qa: {
    id: 'qa',
    label: 'QA & Road Test',
    shortLabel: 'QA Check',
    colorHex: '#7C3AED',
    textClass: 'text-violet-700 dark:text-violet-400',
    swatchClass: 'bg-violet-600',
  },
  ready: {
    id: 'ready',
    label: 'Ready Pickup',
    shortLabel: 'Ready',
    colorHex: '#059669',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    swatchClass: 'bg-emerald-600',
  },
  exiting: {
    id: 'exiting',
    label: 'Checking Out',
    shortLabel: 'Exiting',
    colorHex: '#0D9488',
    textClass: 'text-teal-700 dark:text-teal-400',
    swatchClass: 'bg-teal-600',
  },
};

export const PARTS_STATUS_LABELS: Record<PartsStatus, { label: string; textClass: string }> = {
  none: { label: 'No parts needed', textClass: 'text-slate-500 dark:text-slate-400' },
  in_stock: { label: 'In stock', textClass: 'text-emerald-700 dark:text-emerald-400' },
  ordered: { label: 'Ordered · ETA today', textClass: 'text-amber-700 dark:text-amber-400' },
  backorder: { label: 'Low / Backorder', textClass: 'text-red-700 dark:text-red-400' },
  installed: { label: 'Installed', textClass: 'text-blue-700 dark:text-blue-400' },
};

export const REPAIR_STAGE_ORDER: RepairStage[] = [
  'intake',
  'diagnosing',
  'on_lift',
  'waiting_parts',
  'qa',
  'ready',
];
