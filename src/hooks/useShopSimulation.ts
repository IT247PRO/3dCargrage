import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BAY_CONFIGS,
  DRIVE_AISLE_Z,
  INITIAL_EQUIPMENT,
  INITIAL_INVOICES,
  INITIAL_PARTS,
  INITIAL_SETTINGS,
  INITIAL_TECHNICIANS,
  INITIAL_WORK_ORDERS,
  INTAKE_SLOTS,
  PARTS_COUNTER_POS,
  READY_SLOTS,
  VEHICLE_SPAWN_POOL,
} from '../data/seedData';
import {
  ActivityLogEntry,
  CompletedInvoice,
  EquipmentItem,
  EquipmentStatus,
  PartItem,
  RepairStage,
  ServiceCategory,
  ShopSettings,
  Technician,
  VehicleBodyType,
  WorkOrder,
} from '../types/shop';

const SETTINGS_STORAGE_KEY = 'bayline_settings_v1';

function nowTimeLabel() {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function normalizeAngleDiff(a: number, b: number): number {
  let diff = a - b;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function moveAlongWaypoints(wo: WorkOrder, dt: number): boolean {
  if (wo.waypoints.length === 0) {
    wo.speed = 0;
    return false;
  }
  const [tx, tz] = wo.waypoints[0];
  const dx = tx - wo.x;
  const dz = tz - wo.z;
  const dist = Math.hypot(dx, dz);
  const maxSpeed = 4.6;

  if (dist < 0.18) {
    wo.x = tx;
    wo.z = tz;
    wo.waypoints.shift();
    if (wo.waypoints.length === 0) {
      wo.speed = 0;
      return true; // arrived
    }
    return false;
  }

  const desiredHeading = Math.atan2(dx, dz);
  const diff = normalizeAngleDiff(desiredHeading, wo.heading);
  wo.heading += diff * Math.min(1, dt * 6.5);

  const step = Math.min(dist, maxSpeed * dt);
  wo.x += (dx / dist) * step;
  wo.z += (dz / dist) * step;
  wo.speed = step / Math.max(dt, 0.001);
  return false;
}

function cloneInitialWorkOrders(): WorkOrder[] {
  return INITIAL_WORK_ORDERS.map((w) => ({
    ...w,
    requiredPartIds: [...w.requiredPartIds],
    waypoints: [],
  }));
}

function cloneInitialTechs(): Technician[] {
  return INITIAL_TECHNICIANS.map((t) => ({ ...t }));
}

function cloneInitialEquipment(): EquipmentItem[] {
  return INITIAL_EQUIPMENT.map((e) => ({ ...e }));
}

function cloneInitialParts(): PartItem[] {
  return INITIAL_PARTS.map((p) => ({ ...p }));
}

export interface NewWorkOrderInput {
  year: number;
  make: string;
  model: string;
  trim: string;
  bodyType: VehicleBodyType;
  paintHex: string;
  paintName: string;
  plate: string;
  customerName: string;
  customerPhone: string;
  serviceTitle: string;
  category: ServiceCategory;
  priority: 'normal' | 'urgent' | 'fleet';
  laborHours: number;
  estimateTotal: number;
  notes: string;
  assignBayId?: string | null;
}

export function useShopSimulation() {
  const [settings, setSettings] = useState<ShopSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) return { ...INITIAL_SETTINGS, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return INITIAL_SETTINGS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  const workOrdersRef = useRef<WorkOrder[]>(cloneInitialWorkOrders());
  const techniciansRef = useRef<Technician[]>(cloneInitialTechs());
  const equipmentRef = useRef<EquipmentItem[]>(cloneInitialEquipment());
  const spawnCounterRef = useRef(0);
  const roSeqRef = useRef(2490);
  const lastUiSyncRef = useRef(0);
  const spawnCooldownRef = useRef(18);

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(() => cloneInitialWorkOrders());
  const [technicians, setTechnicians] = useState<Technician[]>(() => cloneInitialTechs());
  const [equipment, setEquipment] = useState<EquipmentItem[]>(() => cloneInitialEquipment());
  const [parts, setParts] = useState<PartItem[]>(() => cloneInitialParts());
  const [invoices, setInvoices] = useState<CompletedInvoice[]>(() => [...INITIAL_INVOICES]);
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([
    {
      id: 'act-1',
      timeLabel: '11:34 AM',
      roNumber: 'RO-2489',
      message: 'Honda Accord arrived in Service Intake lane',
      kind: 'arrival',
    },
    {
      id: 'act-2',
      timeLabel: '11:18 AM',
      roNumber: 'RO-2482',
      message: 'Awaiting Timing Belt & Water Pump Kit (WP-BELT-712)',
      kind: 'parts',
    },
    {
      id: 'act-3',
      timeLabel: '10:55 AM',
      roNumber: 'RO-2480',
      message: 'Checked out Chevrolet Silverado ($1,354)',
      kind: 'checkout',
    },
  ]);

  const pushLog = useCallback(
    (message: string, kind: ActivityLogEntry['kind'], roNumber: string | null = null) => {
      setActivityLog((prev) => [
        {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timeLabel: nowTimeLabel(),
          roNumber,
          message,
          kind,
        },
        ...prev.slice(0, 29),
      ]);
    },
    []
  );

  const syncToReact = useCallback(() => {
    setWorkOrders(workOrdersRef.current.map((w) => ({ ...w })));
    setTechnicians(techniciansRef.current.map((t) => ({ ...t })));
    setEquipment(equipmentRef.current.map((e) => ({ ...e })));
  }, []);

  const findFreeBay = useCallback((preferredCategory?: ServiceCategory): string | null => {
    const occupied = new Set(
      workOrdersRef.current.filter((w) => w.bayId && w.stage !== 'exiting').map((w) => w.bayId)
    );
    const maint = new Set(
      equipmentRef.current
        .filter((e) => e.bayId && e.status === 'maintenance')
        .map((e) => e.bayId)
    );
    const candidates = BAY_CONFIGS.filter((b) => !occupied.has(b.id) && !maint.has(b.id));
    if (candidates.length === 0) return null;

    if (preferredCategory === 'Alignment & Suspension') {
      const a = candidates.find((b) => b.type === 'alignment');
      if (a) return a.id;
    } else if (preferredCategory === 'Diagnostics & EV') {
      const d = candidates.find((b) => b.type === 'diagnostic');
      if (d) return d.id;
    } else if (preferredCategory === 'Tires & Wheels') {
      const t = candidates.find((b) => b.type === 'tire_station');
      if (t) return t.id;
    }
    return candidates[0].id;
  }, []);

  const findFreeReadySlot = useCallback((): number => {
    const used = new Set(
      workOrdersRef.current
        .filter((w) => w.readySlotIndex !== null && w.stage === 'ready')
        .map((w) => w.readySlotIndex)
    );
    for (let i = 0; i < READY_SLOTS.length; i++) {
      if (!used.has(i)) return i;
    }
    return 0;
  }, []);

  const transitionStage = useCallback(
    (roId: string, nextStage: RepairStage, explicitBayId?: string | null) => {
      const wo = workOrdersRef.current.find((w) => w.id === roId);
      if (!wo) return;

      const prevStage = wo.stage;
      wo.stage = nextStage;
      wo.stageElapsedSec = 0;

      if (nextStage === 'intake') {
        const qIdx = Math.min(
          INTAKE_SLOTS.length - 1,
          workOrdersRef.current.filter((w) => w.stage === 'intake' && w.id !== wo.id).length
        );
        wo.bayId = null;
        wo.readySlotIndex = null;
        wo.queueSlotIndex = qIdx;
        wo.targetLiftProgress = 0;
        wo.progressPct = 10;
        wo.waypoints = [[INTAKE_SLOTS[qIdx][0], INTAKE_SLOTS[qIdx][1]]];
      } else if (
        nextStage === 'diagnosing' ||
        nextStage === 'on_lift' ||
        nextStage === 'waiting_parts' ||
        nextStage === 'qa'
      ) {
        let bayId = explicitBayId ?? wo.bayId;
        if (!bayId) {
          bayId = findFreeBay(wo.category);
        }
        if (bayId) {
          const bay = BAY_CONFIGS.find((b) => b.id === bayId)!;
          const changedBay = wo.bayId !== bayId;
          wo.bayId = bayId;
          wo.queueSlotIndex = null;
          wo.readySlotIndex = null;
          if (changedBay) {
            wo.waypoints = [
              [wo.x, DRIVE_AISLE_Z],
              [bay.position[0], DRIVE_AISLE_Z],
              [bay.position[0], bay.position[2]],
            ];
          }
          if (nextStage === 'on_lift') {
            wo.targetLiftProgress = bay.hasLift ? 0.9 : 0;
            wo.progressPct = Math.max(wo.progressPct, 55);
            const eq = equipmentRef.current.find((e) => e.bayId === bayId);
            if (eq) eq.cyclesToday += 1;
          } else if (nextStage === 'waiting_parts') {
            wo.targetLiftProgress = bay.hasLift ? 0.72 : 0;
            wo.partsStatus = wo.partsStatus === 'in_stock' ? 'ordered' : wo.partsStatus;
          } else if (nextStage === 'diagnosing') {
            wo.targetLiftProgress = 0;
            wo.progressPct = Math.max(wo.progressPct, 30);
          } else if (nextStage === 'qa') {
            wo.targetLiftProgress = 0;
            wo.progressPct = Math.max(wo.progressPct, 88);
            wo.partsStatus = wo.requiredPartIds.length > 0 ? 'installed' : wo.partsStatus;
          }

          // Assign tech if unassigned
          if (!wo.techId) {
            const tech =
              techniciansRef.current.find((t) => t.homeBayId === bayId) ||
              techniciansRef.current.find((t) => !t.assignedRoId) ||
              techniciansRef.current[0];
            if (tech) {
              wo.techId = tech.id;
              tech.assignedRoId = wo.id;
              tech.status = 'working';
              tech.targetX = bay.position[0] + 1.45;
              tech.targetZ = bay.position[2] + 0.4;
            }
          }
        }
      } else if (nextStage === 'ready') {
        const slotIdx = findFreeReadySlot();
        const [rx, rz] = READY_SLOTS[slotIdx];
        const prevBay = BAY_CONFIGS.find((b) => b.id === wo.bayId);
        wo.targetLiftProgress = 0;
        wo.bayId = null;
        wo.queueSlotIndex = null;
        wo.readySlotIndex = slotIdx;
        wo.progressPct = 100;
        wo.etaMinutes = 0;
        if (wo.requiredPartIds.length > 0) wo.partsStatus = 'installed';
        if (prevBay) {
          wo.waypoints = [
            [prevBay.position[0], DRIVE_AISLE_Z],
            [rx, DRIVE_AISLE_Z],
            [rx, rz],
          ];
        } else {
          wo.waypoints = [
            [wo.x, DRIVE_AISLE_Z],
            [rx, rz],
          ];
        }
        // Free up assigned tech
        if (wo.techId) {
          const tech = techniciansRef.current.find((t) => t.id === wo.techId);
          if (tech && tech.assignedRoId === wo.id) {
            tech.assignedRoId = null;
            tech.status = 'idle';
          }
        }
      } else if (nextStage === 'exiting') {
        wo.bayId = null;
        wo.readySlotIndex = null;
        wo.queueSlotIndex = null;
        wo.targetLiftProgress = 0;
        wo.waypoints = [
          [wo.x, 22.8],
          [-34.0, 22.8],
        ];
        // Record completed invoice immediately
        const tech = techniciansRef.current.find((t) => t.id === wo.techId);
        const laborTotal = Math.round(wo.laborHours * settings.laborRate);
        const partsTotal = Math.max(0, wo.estimateTotal - laborTotal);
        const inv: CompletedInvoice = {
          id: `inv-${Date.now()}`,
          roNumber: wo.roNumber,
          vehicleLabel: `${wo.year} ${wo.make} ${wo.model}`,
          customerName: wo.customerName,
          serviceTitle: wo.serviceTitle,
          category: wo.category,
          techName: tech?.name || 'Service Team',
          laborTotal,
          partsTotal,
          totalAmount: wo.estimateTotal,
          cycleMinutes: Math.max(32, Math.round(wo.laborHours * 38)),
          closedAt: nowTimeLabel(),
        };
        setInvoices((prev) => [inv, ...prev]);
        pushLog(`Checked out ${wo.make} ${wo.model} ($${wo.estimateTotal.toLocaleString()})`, 'checkout', wo.roNumber);
      }

      if (prevStage !== nextStage && nextStage !== 'exiting') {
        pushLog(
          `${wo.make} ${wo.model} moved to ${nextStage.replace('_', ' ')}`,
          'stage',
          wo.roNumber
        );
      }

      syncToReact();
    },
    [findFreeBay, findFreeReadySlot, pushLog, settings.laborRate, syncToReact]
  );

  const assignTechToOrder = useCallback(
    (roId: string, techId: string) => {
      const wo = workOrdersRef.current.find((w) => w.id === roId);
      const tech = techniciansRef.current.find((t) => t.id === techId);
      if (!wo || !tech) return;
      wo.techId = techId;
      tech.assignedRoId = roId;
      const bay = BAY_CONFIGS.find((b) => b.id === wo.bayId);
      if (bay) {
        tech.targetX = bay.position[0] + 1.45;
        tech.targetZ = bay.position[2] + 0.35;
        tech.status = 'walking_parts';
      }
      pushLog(`Assigned ${tech.name} to ${wo.roNumber}`, 'stage', wo.roNumber);
      syncToReact();
    },
    [pushLog, syncToReact]
  );

  const assignBayToOrder = useCallback(
    (roId: string, bayId: string) => {
      const wo = workOrdersRef.current.find((w) => w.id === roId);
      if (!wo) return;
      const nextStage: RepairStage = wo.stage === 'intake' ? 'diagnosing' : wo.stage;
      transitionStage(roId, nextStage, bayId);
    },
    [transitionStage]
  );

  const orderPartRestock = useCallback(
    (partId: string, qty = 6) => {
      let partName = '';
      setParts((prev) =>
        prev.map((p) => {
          if (p.id !== partId) return p;
          partName = `${p.sku} (${qty} units)`;
          return { ...p, onOrderQty: p.onOrderQty + qty };
        })
      );
      // Update any waiting orders needing this part
      for (const wo of workOrdersRef.current) {
        if (wo.requiredPartIds.includes(partId) && wo.partsStatus === 'backorder') {
          wo.partsStatus = 'ordered';
        }
      }
      pushLog(`Ordered restock for ${partName || partId}`, 'parts', null);
      syncToReact();
    },
    [pushLog, syncToReact]
  );

  const receivePartStock = useCallback(
    (partId: string) => {
      let receivedSku = '';
      setParts((prev) =>
        prev.map((p) => {
          if (p.id !== partId) return p;
          const addQty = p.onOrderQty > 0 ? p.onOrderQty : 4;
          receivedSku = `${p.sku} (+${addQty})`;
          return { ...p, inStock: p.inStock + addQty, onOrderQty: 0 };
        })
      );
      // Unblock vehicles waiting on this part!
      for (const wo of workOrdersRef.current) {
        if (wo.requiredPartIds.includes(partId) && wo.stage === 'waiting_parts') {
          wo.partsStatus = 'in_stock';
          wo.stage = 'on_lift';
          wo.stageElapsedSec = 0;
          pushLog(`${wo.roNumber} unblocked — part received`, 'parts', wo.roNumber);
        }
      }
      pushLog(`Received stock for ${receivedSku || partId}`, 'parts', null);
      syncToReact();
    },
    [pushLog, syncToReact]
  );

  const setEquipmentStatus = useCallback(
    (eqId: string, status: EquipmentStatus) => {
      const eq = equipmentRef.current.find((e) => e.id === eqId);
      if (!eq) return;
      eq.status = status;
      pushLog(`${eq.name} set to ${status}`, 'equipment', null);
      syncToReact();
    },
    [pushLog, syncToReact]
  );

  const createWorkOrder = useCallback(
    (input: NewWorkOrderInput) => {
      const roNum = `RO-${roSeqRef.current++}`;
      const queueIdx = workOrdersRef.current.filter((w) => w.stage === 'intake').length;
      const clampedIdx = Math.min(INTAKE_SLOTS.length - 1, queueIdx);
      const id = `ro-${Date.now()}`;
      const bayId = input.assignBayId || null;

      const newOrder: WorkOrder = {
        id,
        roNumber: roNum,
        vin: `1G1${Math.random().toString(36).slice(2, 10).toUpperCase()}${Math.floor(100000 + Math.random() * 899999)}`.slice(0, 17),
        plate: input.plate.toUpperCase() || `9${Math.random().toString(36).slice(2, 5).toUpperCase()}${Math.floor(100 + Math.random() * 899)}`,
        year: input.year,
        make: input.make,
        model: input.model,
        trim: input.trim || 'Base',
        bodyType: input.bodyType,
        paintHex: input.paintHex,
        paintName: input.paintName,
        customerName: input.customerName || 'Walk-in Customer',
        customerPhone: input.customerPhone || '(415) 555-0100',
        serviceTitle: input.serviceTitle,
        category: input.category,
        priority: input.priority,
        stage: bayId ? 'diagnosing' : 'intake',
        bayId,
        readySlotIndex: null,
        queueSlotIndex: bayId ? null : clampedIdx,
        techId: null,
        partsStatus: 'in_stock',
        requiredPartIds: [],
        laborHours: input.laborHours,
        estimateTotal: input.estimateTotal,
        etaMinutes: Math.round(input.laborHours * 45),
        progressPct: bayId ? 15 : 5,
        scheduledStartHour: 13.0,
        scheduledDurationHours: Math.max(1.0, input.laborHours),
        createdAt: nowTimeLabel(),
        notes: input.notes,
        x: 30,
        y: 0,
        z: 22.8,
        heading: -Math.PI / 2,
        speed: 3.5,
        liftProgress: 0,
        targetLiftProgress: 0,
        stageElapsedSec: 0,
        waypoints: bayId
          ? [
              [17.8, 22.8],
              [17.8, DRIVE_AISLE_Z],
              [BAY_CONFIGS.find((b) => b.id === bayId)!.position[0], DRIVE_AISLE_Z],
              [
                BAY_CONFIGS.find((b) => b.id === bayId)!.position[0],
                BAY_CONFIGS.find((b) => b.id === bayId)!.position[2],
              ],
            ]
          : [
              [17.8, 22.8],
              [INTAKE_SLOTS[clampedIdx][0], INTAKE_SLOTS[clampedIdx][1]],
            ],
      };

      workOrdersRef.current.push(newOrder);
      pushLog(`New work order ${roNum} for ${newOrder.year} ${newOrder.make} ${newOrder.model}`, 'arrival', roNum);
      syncToReact();
      return id;
    },
    [pushLog, syncToReact]
  );

  const resetSimulation = useCallback(() => {
    workOrdersRef.current = cloneInitialWorkOrders();
    techniciansRef.current = cloneInitialTechs();
    equipmentRef.current = cloneInitialEquipment();
    setParts(cloneInitialParts());
    setInvoices([...INITIAL_INVOICES]);
    pushLog('Shop simulation reset to initial shift state', 'equipment', null);
    syncToReact();
  }, [pushLog, syncToReact]);

  // Core simulation step invoked from the 3D render loop (zero React re-renders per frame!)
  const stepSimulation = useCallback(
    (dt: number) => {
      const orders = workOrdersRef.current;
      const techs = techniciansRef.current;
      const equips = equipmentRef.current;

      // 1. Update vehicles: movement, lift elevation, smooth progress, autonomous stage cycle
      for (let i = orders.length - 1; i >= 0; i--) {
        const wo = orders[i];
        const arrived = moveAlongWaypoints(wo, dt);

        // Smooth lift raising/lowering only once parked inside bay
        const isMoving = wo.waypoints.length > 0;
        const bay = wo.bayId ? BAY_CONFIGS.find((b) => b.id === wo.bayId) : null;
        if (!isMoving && bay && bay.hasLift) {
          const liftSpeed = 0.28 * dt;
          if (wo.liftProgress < wo.targetLiftProgress) {
            wo.liftProgress = Math.min(wo.targetLiftProgress, wo.liftProgress + liftSpeed);
          } else if (wo.liftProgress > wo.targetLiftProgress) {
            wo.liftProgress = Math.max(wo.targetLiftProgress, wo.liftProgress - liftSpeed);
          }
          wo.y = wo.liftProgress * bay.liftMaxHeight;
          const eq = equips.find((e) => e.bayId === bay.id);
          if (eq) eq.currentLiftHeight = wo.liftProgress;
        } else if (!bay) {
          wo.liftProgress = Math.max(0, wo.liftProgress - 0.5 * dt);
          wo.y = 0;
        }

        // Remove vehicle once exited off screen
        if (wo.stage === 'exiting' && wo.waypoints.length === 0) {
          orders.splice(i, 1);
          continue;
        }

        // Auto-face forward when parked in bay/ready/intake
        if (arrived && bay) {
          wo.heading = 0;
        } else if (arrived && wo.stage === 'ready' && wo.readySlotIndex !== null) {
          wo.heading = READY_SLOTS[wo.readySlotIndex][2];
        } else if (arrived && wo.stage === 'intake') {
          wo.heading = Math.PI; // facing -Z toward bay lane
        }

        // Live autonomous progression if autoFlow enabled
        if (settings.autoFlow && !isMoving) {
          wo.stageElapsedSec += dt;
          if (wo.stage === 'diagnosing') {
            wo.progressPct = Math.min(52, wo.progressPct + dt * 0.9);
            if (wo.stageElapsedSec > 26 && bay) {
              wo.stage = 'on_lift';
              wo.targetLiftProgress = bay.hasLift ? 0.9 : 0;
              wo.stageElapsedSec = 0;
            }
          } else if (wo.stage === 'on_lift') {
            wo.progressPct = Math.min(88, wo.progressPct + dt * 0.85);
            wo.etaMinutes = Math.max(5, Math.round((100 - wo.progressPct) * 0.85));
            if (wo.stageElapsedSec > 42 && wo.liftProgress >= (bay?.hasLift ? 0.7 : 0)) {
              wo.stage = 'qa';
              wo.targetLiftProgress = 0;
              wo.stageElapsedSec = 0;
            }
          } else if (wo.stage === 'qa' && wo.liftProgress < 0.05) {
            wo.progressPct = Math.min(99, wo.progressPct + dt * 1.4);
            if (wo.stageElapsedSec > 14) {
              const slotIdx = findFreeReadySlot();
              const [rx, rz] = READY_SLOTS[slotIdx];
              const prevBay = bay;
              wo.stage = 'ready';
              wo.bayId = null;
              wo.readySlotIndex = slotIdx;
              wo.progressPct = 100;
              wo.etaMinutes = 0;
              wo.stageElapsedSec = 0;
              if (prevBay) {
                wo.waypoints = [
                  [prevBay.position[0], DRIVE_AISLE_Z],
                  [rx, DRIVE_AISLE_Z],
                  [rx, rz],
                ];
              }
            }
          } else if (wo.stage === 'intake') {
            // Pull into free bay if one opens
            const openBayId = findFreeBay(wo.category);
            if (openBayId && wo.stageElapsedSec > 6) {
              const nextBay = BAY_CONFIGS.find((b) => b.id === openBayId)!;
              wo.bayId = openBayId;
              wo.queueSlotIndex = null;
              wo.stage = 'diagnosing';
              wo.stageElapsedSec = 0;
              wo.waypoints = [
                [17.8, DRIVE_AISLE_Z],
                [nextBay.position[0], DRIVE_AISLE_Z],
                [nextBay.position[0], nextBay.position[2]],
              ];
            }
          } else if (wo.stage === 'ready' && wo.stageElapsedSec > 48) {
            wo.stage = 'exiting';
            wo.readySlotIndex = null;
            wo.waypoints = [
              [wo.x, 22.8],
              [-34.0, 22.8],
            ];
            const tech = techs.find((t) => t.id === wo.techId);
            const laborTotal = Math.round(wo.laborHours * settings.laborRate);
            const inv: CompletedInvoice = {
              id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              roNumber: wo.roNumber,
              vehicleLabel: `${wo.year} ${wo.make} ${wo.model}`,
              customerName: wo.customerName,
              serviceTitle: wo.serviceTitle,
              category: wo.category,
              techName: tech?.name || 'Service Team',
              laborTotal,
              partsTotal: Math.max(0, wo.estimateTotal - laborTotal),
              totalAmount: wo.estimateTotal,
              cycleMinutes: Math.max(38, Math.round(wo.laborHours * 36)),
              closedAt: nowTimeLabel(),
            };
            setInvoices((prev) => [inv, ...prev.slice(0, 40)]);
          }
        }
      }

      // 2. Spawn fresh vehicles occasionally into Intake Queue
      if (settings.autoFlow) {
        spawnCooldownRef.current -= dt;
        const intakeCount = orders.filter((w) => w.stage === 'intake').length;
        if (spawnCooldownRef.current <= 0 && intakeCount < settings.maxQueueSize && orders.length < 10) {
          spawnCooldownRef.current = 24;
          const template = VEHICLE_SPAWN_POOL[spawnCounterRef.current % VEHICLE_SPAWN_POOL.length];
          spawnCounterRef.current += 1;
          const qSlot = Math.min(INTAKE_SLOTS.length - 1, intakeCount);
          const roNum = `RO-${roSeqRef.current++}`;
          orders.push({
            id: `ro-auto-${Date.now()}`,
            roNumber: roNum,
            vin: `5NPE24AF0NH${Math.floor(100000 + Math.random() * 899999)}`,
            plate: `9${Math.random().toString(36).slice(2, 5).toUpperCase()}${Math.floor(100 + Math.random() * 899)}`,
            year: template.year,
            make: template.make,
            model: template.model,
            trim: template.trim,
            bodyType: template.bodyType,
            paintHex: template.paintHex,
            paintName: template.paintName,
            customerName: template.customerName,
            customerPhone: '(415) 555-0184',
            serviceTitle: template.serviceTitle,
            category: template.category,
            priority: 'normal',
            stage: 'intake',
            bayId: null,
            readySlotIndex: null,
            queueSlotIndex: qSlot,
            techId: null,
            partsStatus: 'in_stock',
            requiredPartIds: [],
            laborHours: template.laborHours,
            estimateTotal: template.estimateTotal,
            etaMinutes: Math.round(template.laborHours * 45),
            progressPct: 8,
            scheduledStartHour: 13.5,
            scheduledDurationHours: template.laborHours,
            createdAt: nowTimeLabel(),
            notes: 'Scheduled arrival pulled into service intake lane.',
            x: 32,
            y: 0,
            z: 22.8,
            heading: -Math.PI / 2,
            speed: 3.5,
            liftProgress: 0,
            targetLiftProgress: 0,
            stageElapsedSec: 0,
            waypoints: [
              [17.8, 22.8],
              [INTAKE_SLOTS[qSlot][0], INTAKE_SLOTS[qSlot][1]],
            ],
          });
        }
      }

      // 3. Animate technicians walking between active bay & Parts Counter
      for (const tech of techs) {
        tech.walkTimer += dt;
        const dx = tech.targetX - tech.x;
        const dz = tech.targetZ - tech.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.16) {
          tech.status = 'walking_parts';
          const step = Math.min(dist, 2.2 * dt);
          tech.x += (dx / dist) * step;
          tech.z += (dz / dist) * step;
          tech.heading = Math.atan2(dx, dz);
        } else {
          // Arrived at target
          const assignedBay = tech.homeBayId
            ? BAY_CONFIGS.find((b) => b.id === tech.homeBayId)
            : null;
          const distToParts = Math.hypot(
            tech.x - PARTS_COUNTER_POS[0],
            tech.z - PARTS_COUNTER_POS[1]
          );
          if (distToParts < 2.2) {
            // Brief pause at parts counter, then head back to bay
            if (tech.walkTimer > 6 && assignedBay) {
              tech.targetX = assignedBay.position[0] + 1.45;
              tech.targetZ = assignedBay.position[2] + 0.3;
              tech.walkTimer = 0;
            } else {
              tech.status = 'working';
              tech.heading = -Math.PI / 2;
            }
          } else {
            tech.status = assignedBay && orders.some((w) => w.bayId === assignedBay.id) ? 'working' : 'idle';
            tech.heading = -Math.PI / 2;
            // Periodically walk to parts counter for supplies
            if (tech.walkTimer > 22 && Math.random() < 0.015) {
              tech.targetX = PARTS_COUNTER_POS[0] + 1.4;
              tech.targetZ = PARTS_COUNTER_POS[1] + (Math.random() - 0.5) * 1.8;
              tech.walkTimer = 0;
            }
          }
        }
      }

      // 4. Periodically push updated snapshot to React UI (every 750ms) so KPIs stay live with minimal overhead
      const now = performance.now();
      if (now - lastUiSyncRef.current > 750) {
        lastUiSyncRef.current = now;
        syncToReact();
      }
    },
    [findFreeBay, findFreeReadySlot, settings.autoFlow, settings.laborRate, settings.maxQueueSize, syncToReact]
  );

  // Derived real-time KPIs (single source of truth from live simulation state)
  const kpis = useMemo(() => {
    const activeOrders = workOrders.filter((w) => w.stage !== 'exiting');
    const occupiedBays = BAY_CONFIGS.filter((b) =>
      activeOrders.some((w) => w.bayId === b.id)
    ).length;
    const inService = activeOrders.filter((w) =>
      ['diagnosing', 'on_lift', 'qa'].includes(w.stage)
    ).length;
    const intakeQueue = activeOrders.filter((w) => w.stage === 'intake').length;
    const waitingParts = activeOrders.filter((w) => w.stage === 'waiting_parts').length;
    const readyPickup = activeOrders.filter((w) => w.stage === 'ready').length;
    const closedRevenue = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
    const wipValue = activeOrders.reduce((sum, w) => sum + w.estimateTotal, 0);
    const lowStockCount = parts.filter((p) => p.inStock <= p.reorderPoint).length;
    const activeLifts = equipment.filter((e) => e.currentLiftHeight > 0.1).length;
    const maintenanceEquip = equipment.filter((e) => e.status === 'maintenance').length;
    const activeTechs = technicians.filter((t) => t.status !== 'idle').length;

    return {
      totalBays: BAY_CONFIGS.length,
      occupiedBays,
      occupancyPct: Math.round((occupiedBays / BAY_CONFIGS.length) * 100),
      inService,
      intakeQueue,
      waitingParts,
      readyPickup,
      closedRevenue,
      wipValue,
      lowStockCount,
      activeLifts,
      maintenanceEquip,
      activeTechs,
      totalTechs: technicians.length,
      activeOrderCount: activeOrders.length,
    };
  }, [workOrders, invoices, parts, equipment, technicians]);

  return {
    workOrders,
    workOrdersRef,
    technicians,
    techniciansRef,
    equipment,
    equipmentRef,
    parts,
    invoices,
    activityLog,
    settings,
    setSettings,
    kpis,
    stepSimulation,
    transitionStage,
    assignTechToOrder,
    assignBayToOrder,
    orderPartRestock,
    receivePartStock,
    setEquipmentStatus,
    createWorkOrder,
    resetSimulation,
  };
}
