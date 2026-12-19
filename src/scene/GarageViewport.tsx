import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BAY_CONFIGS } from '../data/seedData';
import {
  CameraPreset,
  EquipmentItem,
  HoverInfo,
  STAGE_META,
  SelectionTarget,
  Technician,
  ThemeMode,
  WorkOrder,
} from '../types/shop';
import {
  LiftRig,
  RAYCAST_LAYER,
  TechRig,
  VehicleRig,
  buildLiftStation,
  buildShopArchitecture,
  buildTechnicianMesh,
  buildVehicleMesh,
} from './models';
import {
  createAsphaltApronTexture,
  createContactShadowTexture,
  createShopFloorTexture,
  createWallPanelTexture,
} from './textures';

export interface GarageViewportProps {
  theme: ThemeMode;
  workOrdersRef: React.MutableRefObject<WorkOrder[]>;
  techniciansRef: React.MutableRefObject<Technician[]>;
  equipmentRef: React.MutableRefObject<EquipmentItem[]>;
  stepSimulation: (dt: number) => void;
  isPlaying: boolean;
  simSpeed: number;
  cameraPreset: CameraPreset;
  presetVersion: number;
  selection: SelectionTarget;
  onSelect: (target: SelectionTarget) => void;
  onHoverChange: (info: HoverInfo | null) => void;
  showTooltips: boolean;
  focusRequest: { target: SelectionTarget; version: number } | null;
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [2.5, 22.5, 29.5], target: [0.5, 0.8, 0.5] },
  intake: { pos: [28.5, 11.5, 18.5], target: [16.5, 1.0, 6.2] },
  lifts: { pos: [-1.5, 8.2, 11.8], target: [-1.5, 1.6, -4.6] },
  parts: { pos: [-6.5, 7.6, 5.2], target: [-15.2, 1.4, -2.5] },
};

// Reusable module-scope math objects (zero GC inside animation loop)
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const _colorBgLight = new THREE.Color(0xe5ecf4);
const _colorBgDark = new THREE.Color(0x0c1322);
const _tmpColor = new THREE.Color();

export function GarageViewport({
  theme,
  workOrdersRef,
  techniciansRef,
  equipmentRef,
  stepSimulation,
  isPlaying,
  simSpeed,
  cameraPreset,
  presetVersion,
  selection,
  onSelect,
  onHoverChange,
  showTooltips,
  focusRequest,
}: GarageViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Keep latest props in refs so WebGL mount effect runs strictly once
  const themeRef = useRef(theme);
  const isPlayingRef = useRef(isPlaying);
  const simSpeedRef = useRef(simSpeed);
  const selectionRef = useRef(selection);
  const onSelectRef = useRef(onSelect);
  const onHoverRef = useRef(onHoverChange);
  const showTooltipsRef = useRef(showTooltips);
  const stepSimRef = useRef(stepSimulation);

  themeRef.current = theme;
  isPlayingRef.current = isPlaying;
  simSpeedRef.current = simSpeed;
  selectionRef.current = selection;
  onSelectRef.current = onSelect;
  onHoverRef.current = onHoverChange;
  showTooltipsRef.current = showTooltips;
  stepSimRef.current = stepSimulation;

  // Imperative camera transition target ref
  const cameraGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(...CAMERA_PRESETS.overview.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.overview.target),
    active: false,
  });

  // Trigger camera transition when preset changes
  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset];
    if (!preset) return;
    cameraGoalRef.current.pos.set(...preset.pos);
    cameraGoalRef.current.target.set(...preset.target);
    cameraGoalRef.current.active = true;
  }, [cameraPreset, presetVersion]);

  // Trigger smooth focus transition when user picks "Focus in 3D" or clicks an item
  useEffect(() => {
    if (!focusRequest || !focusRequest.target) return;
    const t = focusRequest.target;
    if (t.kind === 'vehicle') {
      const wo = workOrdersRef.current.find((w) => w.id === t.id);
      if (wo) {
        cameraGoalRef.current.target.set(wo.x, wo.y + 0.9, wo.z);
        cameraGoalRef.current.pos.set(wo.x + 4.8, wo.y + 5.6, wo.z + 8.8);
        cameraGoalRef.current.active = true;
      }
    } else if (t.kind === 'bay') {
      const bay = BAY_CONFIGS.find((b) => b.id === t.id);
      if (bay) {
        cameraGoalRef.current.target.set(bay.position[0], 1.2, bay.position[2]);
        cameraGoalRef.current.pos.set(bay.position[0] + 2.2, 6.2, bay.position[2] + 9.4);
        cameraGoalRef.current.active = true;
      }
    } else if (t.kind === 'equipment') {
      const eq = equipmentRef.current.find((e) => e.id === t.id);
      if (eq && eq.bayId) {
        const bay = BAY_CONFIGS.find((b) => b.id === eq.bayId);
        if (bay) {
          cameraGoalRef.current.target.set(bay.position[0], 1.5, bay.position[2]);
          cameraGoalRef.current.pos.set(bay.position[0] + 2.4, 5.8, bay.position[2] + 8.6);
          cameraGoalRef.current.active = true;
        }
      }
    }
  }, [focusRequest, workOrdersRef, equipmentRef]);

  // Theme texture swap signal ref
  const appliedThemeRef = useRef<ThemeMode | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL strictly via GPU renderer string
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser environment.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 600);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    const initDark = themeRef.current === 'dark';
    scene.background = new THREE.Color(initDark ? 0x0c1322 : 0xe5ecf4);
    scene.fog = new THREE.Fog(initDark ? 0x0c1322 : 0xe5ecf4, 48, 108);

    // Studio PBR reflections via RoomEnvironment on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 800) / Math.max(1, container.clientHeight || 600),
      0.5,
      160
    );
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 58;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minPolarAngle = 0.18;
    controls.update();

    // Cancel camera animation as soon as user interacts
    const onControlStart = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // Balanced 3-point warm/cool lighting rig
    const hemiLight = new THREE.HemisphereLight(
      initDark ? 0x60a5fa : 0xdbeafe,
      initDark ? 0x1e293b : 0x94a3b8,
      initDark ? 0.65 : 0.95
    );
    hemiLight.position.set(0, 32, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(initDark ? 0xc7d2fe : 0xfff7ed, initDark ? 1.1 : 1.75);
    keyLight.position.set(18, 28, 20);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 85;
    const d = 28;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, initDark ? 0.65 : 0.48);
    rimLight.position.set(-22, 16, -18);
    scene.add(rimLight);

    // Warm interior bay pool fill (no extra shadow cost)
    const bayFill = new THREE.PointLight(0xe0f2fe, initDark ? 18 : 6, 36, 1.4);
    bayFill.position.set(0, 5.2, -3.6);
    scene.add(bayFill);

    // Extended infinite-feel ground plane beyond the apron
    const outerGroundMat = new THREE.MeshStandardMaterial({
      color: initDark ? 0x0f1624 : 0xd5dce6,
      roughness: 0.96,
      metalness: 0.0,
    });
    const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), outerGroundMat);
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.02;
    outerGround.receiveShadow = true;
    scene.add(outerGround);

    // Procedural asphalt apron (70x50)
    let apronTex = createAsphaltApronTexture(maxAnisotropy, initDark);
    const apronMat = new THREE.MeshStandardMaterial({
      map: apronTex,
      roughness: 0.88,
      metalness: 0.04,
    });
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(70, 50), apronMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(0, 0, 5);
    apron.receiveShadow = true;
    scene.add(apron);

    // Procedural epoxy service bay floor (34x16)
    let floorTex = createShopFloorTexture(maxAnisotropy, initDark);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.38,
      metalness: 0.14,
    });
    const shopFloor = new THREE.Mesh(new THREE.PlaneGeometry(34, 16), floorMat);
    shopFloor.rotation.x = -Math.PI / 2;
    shopFloor.position.set(0, 0.02, -2);
    shopFloor.receiveShadow = true;
    scene.add(shopFloor);

    // Building architecture
    let wallTex = createWallPanelTexture(maxAnisotropy, initDark);
    const { ledMats, glassMats } = buildShopArchitecture(scene, maxAnisotropy, wallTex);
    appliedThemeRef.current = themeRef.current;

    // Contact shadow shared texture
    const contactShadowTex = createContactShadowTexture();

    // Service Bays & Lifts
    const liftRigs = new Map<string, LiftRig>();
    const raycastTargets: THREE.Object3D[] = [];
    for (const bay of BAY_CONFIGS) {
      const rig = buildLiftStation(bay, maxAnisotropy);
      scene.add(rig.group);
      liftRigs.set(bay.id, rig);
      raycastTargets.push(rig.proxy);
    }

    // Dynamic Vehicle & Technician rig registries
    const vehicleRigs = new Map<string, VehicleRig>();
    const techRigs = new Map<string, TechRig>();

    // Raycaster setup on dedicated layer
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(RAYCAST_LAYER);
    let hoveredTarget: SelectionTarget = null;
    let lastHoverCheck = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const updateMouseNDC = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickTarget = (e: PointerEvent): SelectionTarget => {
      updateMouseNDC(e);
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(raycastTargets, false);
      if (hits.length === 0) return null;
      // Prefer vehicle over bay when both hit along same ray
      const vehicleHit = hits.find((h) => h.object.userData.kind === 'vehicle');
      const best = vehicleHit || hits[0];
      return {
        kind: best.object.userData.kind,
        id: best.object.userData.id,
      } as SelectionTarget;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // User was orbiting/panning
      const hit = pickTarget(e);
      onSelectRef.current(hit);
      if (hit) {
        if (hit.kind === 'vehicle') {
          const wo = workOrdersRef.current.find((w) => w.id === hit.id);
          if (wo) {
            cameraGoalRef.current.target.set(wo.x, wo.y + 0.9, wo.z);
            cameraGoalRef.current.pos.set(wo.x + 5.2, wo.y + 5.8, wo.z + 9.2);
            cameraGoalRef.current.active = true;
          }
        } else if (hit.kind === 'bay') {
          const bay = BAY_CONFIGS.find((b) => b.id === hit.id);
          if (bay) {
            cameraGoalRef.current.target.set(bay.position[0], 1.2, bay.position[2]);
            cameraGoalRef.current.pos.set(bay.position[0] + 2.4, 6.2, bay.position[2] + 9.5);
            cameraGoalRef.current.active = true;
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;

      const hit = pickTarget(e);
      hoveredTarget = hit;
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';

      if (!hit || !showTooltipsRef.current) {
        onHoverRef.current(null);
        return;
      }

      if (hit.kind === 'vehicle') {
        const wo = workOrdersRef.current.find((w) => w.id === hit.id);
        if (wo) {
          const meta = STAGE_META[wo.stage];
          const bay = BAY_CONFIGS.find((b) => b.id === wo.bayId);
          onHoverRef.current({
            screenX: e.clientX,
            screenY: e.clientY,
            title: `${wo.year} ${wo.make} ${wo.model}`,
            subtitle: `${wo.roNumber} · ${wo.plate}`,
            meta: `${meta.label}${bay ? ` · Bay ${bay.number}` : ''} · ${wo.progressPct}%`,
            accentColor: meta.colorHex,
          });
          return;
        }
      } else if (hit.kind === 'bay') {
        const bay = BAY_CONFIGS.find((b) => b.id === hit.id);
        if (bay) {
          const occupant = workOrdersRef.current.find((w) => w.bayId === bay.id);
          onHoverRef.current({
            screenX: e.clientX,
            screenY: e.clientY,
            title: bay.label,
            subtitle: bay.typeLabel,
            meta: occupant
              ? `${occupant.roNumber} · ${occupant.make} ${occupant.model}`
              : 'Available',
            accentColor: occupant ? STAGE_META[occupant.stage].colorHex : '#10B981',
          });
          return;
        }
      }
      onHoverRef.current(null);
    };

    const onPointerLeave = () => {
      hoveredTarget = null;
      onHoverRef.current(null);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL rendering context was lost. Reloading surface...');
    };
    const onContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    // Pre-warm shaders on real GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Theme texture updater helper
    const syncThemeVisuals = (isDark: boolean) => {
      const newFloor = createShopFloorTexture(maxAnisotropy, isDark);
      floorMat.map = newFloor;
      floorMat.roughness = isDark ? 0.34 : 0.4;
      floorMat.needsUpdate = true;
      floorTex.dispose();
      floorTex = newFloor;

      const newApron = createAsphaltApronTexture(maxAnisotropy, isDark);
      apronMat.map = newApron;
      apronMat.needsUpdate = true;
      apronTex.dispose();
      apronTex = newApron;

      const newWall = createWallPanelTexture(maxAnisotropy, isDark);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mat = (obj as THREE.Mesh).material;
          if (mat instanceof THREE.MeshStandardMaterial && mat.map === wallTex) {
            mat.map = newWall;
            mat.needsUpdate = true;
          }
        }
      });
      wallTex.dispose();
      wallTex = newWall;

      outerGroundMat.color.setHex(isDark ? 0x0f1624 : 0xd5dce6);
      for (const m of ledMats) {
        m.emissiveIntensity = isDark ? 1.45 : 0.65;
      }
      for (const g of glassMats) {
        g.opacity = isDark ? 0.25 : 0.38;
      }
    };

    // Frame pacing loop (afterDraw on software WebGL, rAF on GPU)
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsedWalk = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      // Advance simulation by elapsed time * speed
      if (isPlayingRef.current) {
        const simDt = rawDt * simSpeedRef.current;
        stepSimRef.current(simDt);
        elapsedWalk += simDt;
      }

      // Smooth theme transition
      const isDark = themeRef.current === 'dark';
      if (appliedThemeRef.current !== themeRef.current) {
        appliedThemeRef.current = themeRef.current;
        syncThemeVisuals(isDark);
      }
      const targetBg = isDark ? _colorBgDark : _colorBgLight;
      (scene.background as THREE.Color).lerp(targetBg, 1 - Math.exp(-5 * rawDt));
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.copy(scene.background as THREE.Color);
      }
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, isDark ? 0.68 : 0.96, 0.08);
      keyLight.intensity = THREE.MathUtils.lerp(keyLight.intensity, isDark ? 1.05 : 1.75, 0.08);
      bayFill.intensity = THREE.MathUtils.lerp(bayFill.intensity, isDark ? 22 : 5.5, 0.08);

      // Sync vehicle rigs
      const orders = workOrdersRef.current;
      const activeIds = new Set<string>();
      const sel = selectionRef.current;

      for (const wo of orders) {
        activeIds.add(wo.id);
        let rig = vehicleRigs.get(wo.id);
        if (!rig) {
          rig = buildVehicleMesh(wo.id, wo.bodyType, wo.paintHex, contactShadowTex, isSoftwareGl);
          scene.add(rig.group);
          vehicleRigs.set(wo.id, rig);
          raycastTargets.push(rig.proxy);
        }

        rig.group.position.set(wo.x, 0, wo.z);
        rig.bodyGroup.position.y = wo.y;
        rig.group.rotation.y = wo.heading;

        // Spin wheels proportional to movement speed
        if (Math.abs(wo.speed) > 0.05 && isPlayingRef.current) {
          for (const w of rig.wheels) {
            w.rotation.x += wo.speed * rawDt * simSpeedRef.current * 2.4;
          }
        }

        // Contact shadow softens and slightly expands as car rises on lift
        const shadowMat = rig.contactShadow.material as THREE.MeshBasicMaterial;
        shadowMat.opacity = THREE.MathUtils.clamp(0.54 - wo.y * 0.16, 0.18, 0.54);
        const sScale = 1 + wo.y * 0.08;
        rig.contactShadow.scale.set(sScale, sScale, sScale);

        // Headlights glow stronger in dark mode or when moving
        rig.headlightMat.emissiveIntensity = isDark ? 1.6 : wo.speed > 0.1 ? 1.1 : 0.4;
        rig.taillightMat.emissiveIntensity = isDark ? 1.5 : 0.6;

        // Roof status beacon matches repair stage color
        _tmpColor.set(STAGE_META[wo.stage].colorHex);
        rig.statusBeaconMat.color.copy(_tmpColor);
        rig.statusBeaconMat.emissive.copy(_tmpColor);
        rig.statusBeaconMat.emissiveIntensity = isDark ? 0.9 : 0.45;

        // Selection / hover ring fade
        const isSelected = sel?.kind === 'vehicle' && sel.id === wo.id;
        const isHovered = hoveredTarget?.kind === 'vehicle' && hoveredTarget.id === wo.id;
        const ringMat = rig.selectionRing.material as THREE.MeshBasicMaterial;
        const targetOp = isSelected ? 0.92 : isHovered ? 0.52 : 0;
        ringMat.opacity = THREE.MathUtils.lerp(ringMat.opacity, targetOp, 0.18);
        ringMat.color.setHex(isSelected ? 0x2563eb : 0x60a5fa);
      }

      // Remove completed/departed vehicle rigs
      for (const [id, rig] of vehicleRigs.entries()) {
        if (!activeIds.has(id)) {
          scene.remove(rig.group);
          const idx = raycastTargets.indexOf(rig.proxy);
          if (idx >= 0) raycastTargets.splice(idx, 1);
          rig.group.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const m = child as THREE.Mesh;
              m.geometry.dispose();
              if (Array.isArray(m.material)) {
                m.material.forEach((mm) => mm.dispose());
              } else if (m.material) {
                m.material.dispose();
              }
            }
          });
          vehicleRigs.delete(id);
        }
      }

      // Sync lift elevations & bay indicator colors
      for (const bay of BAY_CONFIGS) {
        const rig = liftRigs.get(bay.id);
        if (!rig) continue;
        const occupant = orders.find((w) => w.bayId === bay.id);
        const eq = equipmentRef.current.find((e) => e.bayId === bay.id);
        const liftVal = occupant ? occupant.liftProgress : 0;
        rig.setElevation(liftVal);

        if (eq?.status === 'maintenance') {
          rig.indicatorMat.color.setHex(0xdc2626);
          rig.indicatorMat.emissive.setHex(0xdc2626);
        } else if (occupant) {
          _tmpColor.set(STAGE_META[occupant.stage].colorHex);
          rig.indicatorMat.color.copy(_tmpColor);
          rig.indicatorMat.emissive.copy(_tmpColor);
        } else {
          rig.indicatorMat.color.setHex(0x10b981);
          rig.indicatorMat.emissive.setHex(0x10b981);
        }

        const isBaySel = sel?.kind === 'bay' && sel.id === bay.id;
        const isBayHov = hoveredTarget?.kind === 'bay' && hoveredTarget.id === bay.id;
        const brMat = rig.bayRing.material as THREE.MeshBasicMaterial;
        brMat.opacity = THREE.MathUtils.lerp(
          brMat.opacity,
          isBaySel ? 0.34 : isBayHov ? 0.18 : 0,
          0.18
        );
      }

      // Sync animated technicians & rolling tool carts
      const techs = techniciansRef.current;
      for (const tech of techs) {
        let rig = techRigs.get(tech.id);
        if (!rig) {
          rig = buildTechnicianMesh(tech.uniformColor, tech.avatarHue, tech.hasToolCart);
          scene.add(rig.group);
          techRigs.set(tech.id, rig);
        }
        rig.group.position.set(tech.x, 0, tech.z);
        rig.group.rotation.y = tech.heading;

        const isWalking = tech.status === 'walking_parts';
        if (isWalking) {
          const swing = Math.sin(elapsedWalk * 8.5) * 0.42;
          rig.leftLeg.rotation.x = swing;
          rig.rightLeg.rotation.x = -swing;
          rig.leftArm.rotation.x = -swing * 0.7;
          rig.rightArm.rotation.x = swing * 0.7;
          rig.torsoGroup.position.y = 0.72 + Math.abs(Math.sin(elapsedWalk * 8.5)) * 0.04;
        } else {
          rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, 0.15);
          rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, 0.15);
          const workArm = tech.status === 'working' ? Math.sin(elapsedWalk * 3.2) * 0.18 : 0;
          rig.leftArm.rotation.x = -0.35 + workArm;
          rig.rightArm.rotation.x = -0.35 - workArm;
          rig.torsoGroup.position.y = 0.72;
        }
      }

      // Smooth damped camera preset transitions
      if (cameraGoalRef.current.active) {
        _targetCamPos.copy(cameraGoalRef.current.pos);
        _targetLookAt.copy(cameraGoalRef.current.target);
        const damp = 1 - Math.exp(-4.6 * rawDt);
        camera.position.lerp(_targetCamPos, damp);
        controls.target.lerp(_targetLookAt, damp);
        if (
          camera.position.distanceTo(_targetCamPos) < 0.08 &&
          controls.target.distanceTo(_targetLookAt) < 0.08
        ) {
          cameraGoalRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      floorTex.dispose();
      apronTex.dispose();
      wallTex.dispose();
      contactShadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#E8EEF5] dark:bg-[#0E1524] text-slate-700 dark:text-slate-300 p-8">
        <div className="max-w-md text-center space-y-2">
          <p className="font-display font-semibold text-base text-slate-900 dark:text-white">
            3D Shop Viewport Unavailable
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">{webglError}</p>
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full select-none" />;
}
