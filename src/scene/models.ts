import * as THREE from 'three';
import { BayConfig, VehicleBodyType } from '../types/shop';
import { createSignTexture } from './textures';

export const RAYCAST_LAYER = 1;

export interface VehicleRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Object3D[];
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  paintMat: THREE.MeshPhysicalMaterial;
  selectionRing: THREE.Mesh;
  contactShadow: THREE.Mesh;
  proxy: THREE.Mesh;
  statusBeaconMat: THREE.MeshStandardMaterial;
}

export interface LiftRig {
  group: THREE.Group;
  liftAssembly: THREE.Group;
  proxy: THREE.Mesh;
  bayRing: THREE.Mesh;
  indicatorMat: THREE.MeshStandardMaterial;
  maxHeight: number;
  setElevation: (norm: number) => void;
}

export interface TechRig {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  torsoGroup: THREE.Group;
  cartGroup: THREE.Group | null;
}

function addToRaycastLayer(mesh: THREE.Mesh, userData: Record<string, unknown>) {
  mesh.layers.enable(RAYCAST_LAYER);
  mesh.userData = userData;
}

function createExtrudedBodyProfile(
  bodyType: VehicleBodyType
): { shape: THREE.Shape; width: number; hoodOffset: number } {
  const s = new THREE.Shape();
  if (bodyType === 'sedan') {
    // Side silhouette oriented so +X is front, +Y is up
    s.moveTo(-2.15, 0.24);
    s.lineTo(2.12, 0.24);
    s.lineTo(2.2, 0.52);
    s.quadraticCurveTo(2.15, 0.78, 1.65, 0.84);
    s.lineTo(0.88, 0.92);
    s.lineTo(0.28, 1.38);
    s.lineTo(-1.02, 1.38);
    s.lineTo(-1.68, 0.92);
    s.lineTo(-2.12, 0.82);
    s.lineTo(-2.22, 0.54);
    s.closePath();
    return { shape: s, width: 1.82, hoodOffset: 0.9 };
  }
  if (bodyType === 'suv') {
    s.moveTo(-2.25, 0.28);
    s.lineTo(2.2, 0.28);
    s.lineTo(2.28, 0.64);
    s.quadraticCurveTo(2.22, 0.96, 1.78, 1.0);
    s.lineTo(0.95, 1.04);
    s.lineTo(0.36, 1.68);
    s.lineTo(-1.82, 1.68);
    s.lineTo(-2.16, 1.04);
    s.lineTo(-2.28, 0.56);
    s.closePath();
    return { shape: s, width: 1.94, hoodOffset: 1.0 };
  }
  // Pickup truck
  s.moveTo(-2.55, 0.34);
  s.lineTo(2.42, 0.34);
  s.lineTo(2.48, 0.84);
  s.quadraticCurveTo(2.42, 1.08, 2.02, 1.12);
  s.lineTo(1.12, 1.14);
  s.lineTo(0.62, 1.76);
  s.lineTo(-0.56, 1.76);
  s.lineTo(-0.68, 1.12);
  s.lineTo(-2.46, 1.12);
  s.lineTo(-2.58, 0.62);
  s.closePath();
  return { shape: s, width: 2.02, hoodOffset: 1.1 };
}

export function buildVehicleMesh(
  id: string,
  bodyType: VehicleBodyType,
  paintHex: string,
  contactShadowTex: THREE.CanvasTexture,
  isSoftwareGl: boolean
): VehicleRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const { shape, width } = createExtrudedBodyProfile(bodyType);
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(paintHex),
    metalness: 0.42,
    roughness: 0.24,
    clearcoat: 0.92,
    clearcoatRoughness: 0.12,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.25,
    roughness: 0.72,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    metalness: 0.1,
    roughness: 0.08,
    clearcoat: 1.0,
    opacity: isSoftwareGl ? 0.86 : 0.82,
    transparent: true,
  });

  const alloyMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.88,
    roughness: 0.22,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    metalness: 0.04,
    roughness: 0.9,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    emissive: 0xfef3c7,
    emissiveIntensity: 0.8,
    roughness: 0.15,
    metalness: 0.1,
  });

  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.1,
  });

  // Extruded body shell (rotate so front +X maps to +Z heading)
  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: width - 0.16,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.08,
    bevelThickness: 0.08,
  });
  extrudeGeo.center();
  // Rotate so vehicle faces +Z (front of shape was +X -> rotateY(-PI/2))
  extrudeGeo.rotateY(-Math.PI / 2);

  // Align bottom accurately based on bounding box
  extrudeGeo.computeBoundingBox();
  const bb = extrudeGeo.boundingBox!;
  const bodyMesh = new THREE.Mesh(extrudeGeo, paintMat);
  const baseClearance = bodyType === 'truck' ? 0.34 : bodyType === 'suv' ? 0.28 : 0.22;
  bodyMesh.position.y = baseClearance - bb.min.y;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyGroup.add(bodyMesh);

  // Cabin greenhouse dark window wrap
  const glassW = width - 0.08;
  let glassLen = 1.95;
  let glassH = 0.38;
  let glassZ = -0.25;
  let glassY = 1.12;
  if (bodyType === 'suv') {
    glassLen = 2.48;
    glassH = 0.48;
    glassZ = -0.45;
    glassY = 1.32;
  } else if (bodyType === 'truck') {
    glassLen = 1.32;
    glassH = 0.46;
    glassZ = 0.06;
    glassY = 1.42;
  }
  const glassBox = new THREE.Mesh(new THREE.BoxGeometry(glassW, glassH, glassLen), glassMat);
  glassBox.position.set(0, glassY, glassZ);
  glassBox.castShadow = true;
  bodyGroup.add(glassBox);

  // Windshield angled pane
  const windGeo = new THREE.BoxGeometry(width - 0.22, 0.06, 0.72);
  const wind = new THREE.Mesh(windGeo, glassMat);
  wind.position.set(0, glassY - 0.02, glassZ + glassLen / 2 + 0.14);
  wind.rotation.x = bodyType === 'truck' ? 0.85 : 1.04;
  bodyGroup.add(wind);

  // Truck open dark cargo bed liner
  if (bodyType === 'truck') {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(width - 0.3, 0.1, 1.55), trimMat);
    bed.position.set(0, 1.15, -1.62);
    bodyGroup.add(bed);
    // Side running step bars
    for (const side of [-1, 1]) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 1.95), alloyMat);
      step.position.set(side * (width / 2 + 0.02), 0.38, -0.05);
      bodyGroup.add(step);
    }
  } else if (bodyType === 'suv') {
    // Roof rails
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 2.15), alloyMat);
      rail.position.set(side * 0.68, 1.72, -0.55);
      bodyGroup.add(rail);
    }
  }

  // Front & rear bumpers, grille, lights
  const frontZ = bodyType === 'truck' ? 2.52 : bodyType === 'suv' ? 2.3 : 2.24;
  const rearZ = bodyType === 'truck' ? -2.62 : bodyType === 'suv' ? -2.32 : -2.26;
  const lightY = bodyType === 'truck' ? 0.92 : bodyType === 'suv' ? 0.82 : 0.66;

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.02, 0.18, 0.18), trimMat);
  frontBumper.position.set(0, 0.36, frontZ - 0.04);
  bodyGroup.add(frontBumper);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(width * 0.56, 0.24, 0.08), trimMat);
  grille.position.set(0, lightY - 0.08, frontZ);
  bodyGroup.add(grille);

  for (const side of [-1, 1]) {
    // Headlight
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.08), headlightMat);
    hl.position.set(side * (width * 0.34), lightY, frontZ);
    bodyGroup.add(hl);

    // Taillight
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.08), taillightMat);
    tl.position.set(side * (width * 0.33), lightY + 0.06, rearZ);
    bodyGroup.add(tl);

    // Side mirrors
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.14), paintMat);
    mirror.position.set(side * (width / 2 + 0.08), glassY - 0.12, glassZ + glassLen / 2 - 0.12);
    bodyGroup.add(mirror);
  }

  // Wheels (4 composite tire + alloy rim + hub)
  const wheelRadius = bodyType === 'truck' ? 0.42 : bodyType === 'suv' ? 0.38 : 0.33;
  const wheelWidth = bodyType === 'truck' ? 0.28 : 0.24;
  const axleZ = bodyType === 'truck' ? 1.6 : bodyType === 'suv' ? 1.42 : 1.38;
  const trackX = width / 2 - 0.04;

  const tireGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wheelRadius * 0.64, wheelRadius * 0.64, wheelWidth + 0.02, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(wheelRadius * 0.22, wheelRadius * 0.22, wheelWidth + 0.04, 8);
  hubGeo.rotateZ(Math.PI / 2);

  const wheels: THREE.Object3D[] = [];
  for (const sx of [-1, 1]) {
    for (const sz of [1, -1]) {
      const wg = new THREE.Group();
      wg.position.set(sx * trackX, wheelRadius, sz * axleZ);
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.castShadow = true;
      wg.add(tire);
      const rim = new THREE.Mesh(rimGeo, alloyMat);
      wg.add(rim);
      const hub = new THREE.Mesh(hubGeo, trimMat);
      wg.add(hub);
      bodyGroup.add(wg);
      wheels.push(wg);
    }
  }

  // Small roof status puck (quiet color signifier for stage, no pulsing)
  const statusBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    emissive: 0x2563eb,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.07, 16), statusBeaconMat);
  beacon.position.set(0, bodyType === 'truck' ? 1.84 : bodyType === 'suv' ? 1.78 : 1.48, 0.15);
  bodyGroup.add(beacon);

  // Soft contact shadow directly underneath vehicle (stays near ground as car lifts)
  const shadowGeo = new THREE.PlaneGeometry(width + 1.15, (bodyType === 'truck' ? 5.9 : 5.2));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.035;
  group.add(contactShadow);

  // Selection ring (visible when selected/hovered)
  const ringGeo = new THREE.RingGeometry(
    Math.max(width, 2.4) * 1.12,
    Math.max(width, 2.4) * 1.24,
    36
  );
  ringGeo.rotateX(-Math.PI / 2);
  ringGeo.scale(0.68, 1, 1.08);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x2563eb,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const selectionRing = new THREE.Mesh(ringGeo, ringMat);
  selectionRing.position.y = 0.05;
  group.add(selectionRing);

  // Invisible raycast proxy box
  const proxyGeo = new THREE.BoxGeometry(width + 0.45, 1.9, bodyType === 'truck' ? 5.4 : 4.7);
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  const proxy = new THREE.Mesh(proxyGeo, proxyMat);
  proxy.position.y = 0.95;
  addToRaycastLayer(proxy, { kind: 'vehicle', id });
  bodyGroup.add(proxy);

  return {
    group,
    bodyGroup,
    wheels,
    headlightMat,
    taillightMat,
    paintMat,
    selectionRing,
    contactShadow,
    proxy,
    statusBeaconMat,
  };
}

export function buildLiftStation(bay: BayConfig, anisotropy: number): LiftRig {
  const group = new THREE.Group();
  group.position.set(bay.position[0], 0, bay.position[2]);

  const cobaltMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    metalness: 0.48,
    roughness: 0.34,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.32,
  });
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.28,
    roughness: 0.42,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.65,
    roughness: 0.38,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    metalness: 0.35,
    roughness: 0.36,
  });

  // Overhead illuminated Bay Number Signboard
  const signTex = createSignTexture(
    `BAY ${bay.number}`,
    bay.type === 'alignment'
      ? 'ALIGNMENT'
      : bay.type === 'diagnostic'
        ? 'DIAG / EV'
        : bay.type === 'tire_station'
          ? 'TIRES'
          : 'SERVICE LIFT',
    '#0F172A',
    '#F8FAFC',
    bay.type === 'alignment' ? '#F59E0B' : bay.type === 'diagnostic' ? '#38BDF8' : '#3B82F6',
    anisotropy,
    384,
    128
  );
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.85, 0.14),
    [
      darkMetalMat,
      darkMetalMat,
      darkMetalMat,
      darkMetalMat,
      new THREE.MeshBasicMaterial({ map: signTex }),
      darkMetalMat,
    ]
  );
  sign.position.set(0, 4.75, -3.7);
  group.add(sign);

  // Overhead status indicator bar on front of sign
  const indicatorMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });
  const indBar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.18), indicatorMat);
  indBar.position.set(0, 4.22, -3.7);
  group.add(indBar);

  // Bay selection outline ring on floor
  const bayPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.85, 6.95),
    new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  bayPlane.rotation.x = -Math.PI / 2;
  bayPlane.position.y = 0.04;
  group.add(bayPlane);

  const liftAssembly = new THREE.Group();
  group.add(liftAssembly);

  if (bay.type === 'two_post') {
    const colX = 1.62;
    for (const sx of [-1, 1]) {
      // Base plate
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.56), darkMetalMat);
      base.position.set(sx * colX, 0.03, 0);
      base.receiveShadow = true;
      group.add(base);

      // Vertical post
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.85, 0.34), cobaltMat);
      post.position.set(sx * colX, 1.95, 0);
      post.castShadow = true;
      post.receiveShadow = true;
      group.add(post);

      // Animated carriage sleeve on liftAssembly
      const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.62, 0.42), steelMat);
      carriage.position.set(sx * colX, 0.36, 0);
      carriage.castShadow = true;
      liftAssembly.add(carriage);

      // Front and rear swing lifting arms
      for (const sz of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.14), yellowMat);
        arm.position.set(sx * (colX - 0.52), 0.14, sz * 0.72);
        arm.rotation.y = sx * sz * -0.58;
        arm.castShadow = true;
        liftAssembly.add(arm);

        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.08, 12), darkMetalMat);
        pad.position.set(sx * (colX - 0.88), 0.18, sz * 1.0);
        liftAssembly.add(pad);
      }
    }

    // Overhead crossbar
    const beam = new THREE.Mesh(new THREE.BoxGeometry(colX * 2 + 0.34, 0.18, 0.24), cobaltMat);
    beam.position.set(0, 3.86, 0);
    beam.castShadow = true;
    group.add(beam);

    // Hydraulic power unit cylinder on right post
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.68, 12), steelMat);
    motor.position.set(colX + 0.28, 1.45, 0.15);
    group.add(motor);
  } else if (bay.type === 'alignment') {
    const colX = 1.65;
    for (const sx of [-1, 1]) {
      for (const sz of [-2.25, 2.25]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.8, 0.22), steelMat);
        post.position.set(sx * colX, 1.4, sz);
        post.castShadow = true;
        group.add(post);
      }
      // Elevating runway
      const runway = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 5.1), steelMat);
      runway.position.set(sx * 0.92, 0.12, 0);
      runway.castShadow = true;
      runway.receiveShadow = true;
      liftAssembly.add(runway);

      // Yellow safety edge stripe
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 5.1), yellowMat);
      stripe.position.set(sx * 1.24, 0.12, 0);
      liftAssembly.add(stripe);
    }
    // Cross bridges connecting runways
    for (const sz of [-2.15, 2.15]) {
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.16, 0.22), yellowMat);
      bridge.position.set(0, 0.11, sz);
      liftAssembly.add(bridge);
    }

    // Hunter-style alignment camera tower beam in front (rear wall side)
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.95, 0.22), redMat);
    tower.position.set(0, 1.48, -3.15);
    tower.castShadow = true;
    group.add(tower);
    const camBar = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.24, 0.22), darkMetalMat);
    camBar.position.set(0, 2.85, -3.15);
    camBar.castShadow = true;
    group.add(camBar);
  } else if (bay.type === 'diagnostic') {
    // Rolling diagnostic tower & monitor cart
    const diagBase = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.05, 0.62), darkMetalMat);
    diagBase.position.set(1.38, 0.54, -2.1);
    diagBase.castShadow = true;
    group.add(diagBase);

    const screenTex = createSignTexture(
      'SCOPE',
      'OBD-II LIVE',
      '#0B1220',
      '#38BDF8',
      '#22C55E',
      anisotropy,
      256,
      128
    );
    const monitor = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.44, 0.06),
      [
        darkMetalMat,
        darkMetalMat,
        darkMetalMat,
        darkMetalMat,
        new THREE.MeshBasicMaterial({ map: screenTex }),
        darkMetalMat,
      ]
    );
    monitor.position.set(1.38, 1.45, -2.1);
    monitor.rotation.y = -0.35;
    group.add(monitor);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8), steelMat);
    mast.position.set(1.38, 1.18, -2.1);
    group.add(mast);

    // Subtle EV floor rubber safety mat
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.03, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.92, metalness: 0.05 })
    );
    mat.position.y = 0.03;
    mat.receiveShadow = true;
    group.add(mat);
  } else if (bay.type === 'tire_station') {
    // Low scissor pad lift
    for (const sx of [-0.82, 0.82]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 3.1), steelMat);
      pad.position.set(sx, 0.08, 0);
      pad.castShadow = true;
      liftAssembly.add(pad);
    }
    // Tire changer machine on right
    const changer = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.0, 0.78), redMat);
    changer.position.set(1.5, 0.5, -2.35);
    changer.castShadow = true;
    group.add(changer);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.14), steelMat);
    arm.position.set(1.5, 1.45, -2.55);
    group.add(arm);

    // Wheel spin balancer next to rear wall
    const balancer = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.92, 0.65), cobaltMat);
    balancer.position.set(0.25, 0.46, -2.85);
    balancer.castShadow = true;
    group.add(balancer);
    const hood = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.28, 14, 1, false, 0, Math.PI),
      darkMetalMat
    );
    hood.rotation.z = Math.PI / 2;
    hood.position.set(0.25, 0.98, -2.75);
    group.add(hood);

    // Wall-mounted tire rack with tires
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.92 });
    for (let i = 0; i < 6; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.11, 10, 18), tireMat);
      t.position.set(-1.35 + i * 0.26, 2.35, -3.55);
      t.rotation.y = Math.PI / 2;
      group.add(t);
    }
  }

  // Clickable floor proxy covering bay
  const proxy = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.6, 6.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  proxy.position.y = 0.25;
  addToRaycastLayer(proxy, { kind: 'bay', id: bay.id });
  group.add(proxy);

  return {
    group,
    liftAssembly,
    proxy,
    bayRing: bayPlane,
    indicatorMat,
    maxHeight: bay.liftMaxHeight,
    setElevation: (norm: number) => {
      liftAssembly.position.y = Math.max(0, Math.min(1, norm)) * bay.liftMaxHeight;
    },
  };
}

export function buildTechnicianMesh(
  uniformColor: string,
  avatarHue: string,
  hasToolCart: boolean
): TechRig {
  const group = new THREE.Group();

  const uniformMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(uniformColor),
    roughness: 0.72,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd9ad8b,
    roughness: 0.68,
    metalness: 0.02,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(avatarHue),
    roughness: 0.55,
    metalness: 0.1,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
  });

  // Legs
  const legGeo = new THREE.BoxGeometry(0.15, 0.72, 0.16);
  const leftLeg = new THREE.Mesh(legGeo, bootMat);
  leftLeg.position.set(-0.1, 0.36, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, bootMat);
  rightLeg.position.set(0.1, 0.36, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  // Upper body group for subtle bounce
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.72;
  group.add(torsoGroup);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.24), uniformMat);
  torso.position.y = 0.32;
  torso.castShadow = true;
  torsoGroup.add(torso);

  // Safety chest reflective stripe
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.43, 0.06, 0.25),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.3 })
  );
  stripe.position.y = 0.42;
  torsoGroup.add(stripe);

  // Arms
  const armGeo = new THREE.BoxGeometry(0.12, 0.52, 0.12);
  const leftArm = new THREE.Mesh(armGeo, uniformMat);
  leftArm.position.set(-0.29, 0.34, 0);
  leftArm.castShadow = true;
  torsoGroup.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, uniformMat);
  rightArm.position.set(0.29, 0.34, 0);
  rightArm.castShadow = true;
  torsoGroup.add(rightArm);

  // Head + cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), skinMat);
  head.position.y = 0.8;
  head.castShadow = true;
  torsoGroup.add(head);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.09, 14), capMat);
  cap.position.y = 0.89;
  torsoGroup.add(cap);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.16), capMat);
  brim.position.set(0, 0.86, 0.14);
  torsoGroup.add(brim);

  let cartGroup: THREE.Group | null = null;
  if (hasToolCart) {
    cartGroup = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.35, metalness: 0.42 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.6 });
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 0.48), redMat);
    cabinet.position.y = 0.5;
    cabinet.castShadow = true;
    cartGroup.add(cabinet);
    const topMat = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.52), steelMat);
    topMat.position.y = 0.91;
    cartGroup.add(topMat);
    for (const sx of [-0.3, 0.3]) {
      for (const sz of [-0.18, 0.18]) {
        const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10), steelMat);
        caster.rotation.z = Math.PI / 2;
        caster.position.set(sx, 0.06, sz);
        cartGroup.add(caster);
      }
    }
    cartGroup.position.set(0.68, 0, 0.25);
    group.add(cartGroup);
  }

  return { group, leftLeg, rightLeg, leftArm, rightArm, torsoGroup, cartGroup };
}

export function buildShopArchitecture(
  scene: THREE.Scene,
  anisotropy: number,
  wallTex: THREE.CanvasTexture
): {
  ledMats: THREE.MeshStandardMaterial[];
  glassMats: THREE.MeshPhysicalMaterial[];
} {
  const archGroup = new THREE.Group();
  scene.add(archGroup);

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.72,
    metalness: 0.12,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.68,
    roughness: 0.38,
  });
  const trimSteelMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.65,
    roughness: 0.35,
  });
  const counterTopMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.2,
    roughness: 0.3,
  });
  const redChestMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    metalness: 0.4,
    roughness: 0.36,
  });

  // Back structural wall behind bays
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(34.6, 5.8, 0.45), wallMat);
  backWall.position.set(0, 2.9, -9.2);
  backWall.receiveShadow = true;
  backWall.castShadow = true;
  archGroup.add(backWall);

  // Lower dark protective wainscot along back wall
  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(34.6, 1.35, 0.5), frameMat);
  wainscot.position.set(0, 0.675, -9.16);
  archGroup.add(wainscot);

  // Left side wall (Parts & Inventory wing)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.8, 13.6), wallMat);
  leftWall.position.set(-17.1, 2.9, -2.5);
  leftWall.receiveShadow = true;
  leftWall.castShadow = true;
  archGroup.add(leftWall);

  // Structural steel I-beam columns along back wall and front open edge
  const colPositions = [-16.9, -12.4, -7.6, -2.8, 2.0, 6.8, 11.6, 16.4];
  for (const cx of colPositions) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.9, 0.32), frameMat);
    col.position.set(cx, 2.95, -8.9);
    col.castShadow = true;
    archGroup.add(col);
  }
  // Right outer corner column & open truss fascia (keeps sightlines completely clear!)
  for (const cx of [-16.9, 16.4]) {
    const frontCol = new THREE.Mesh(new THREE.BoxGeometry(0.34, 5.8, 0.34), frameMat);
    frontCol.position.set(cx, 2.9, 1.8);
    frontCol.castShadow = true;
    archGroup.add(frontCol);
  }

  // Rear upper clerestory glazing windows
  const glassMats: THREE.MeshPhysicalMaterial[] = [];
  const winMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: 0.35,
  });
  glassMats.push(winMat);
  for (let i = 0; i < 6; i++) {
    const wx = -12.0 + i * 4.8;
    const win = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.15, 0.52), winMat);
    win.position.set(wx, 4.95, -9.16);
    archGroup.add(win);
  }

  // Overhead steel beam perimeter frame (cutaway ceiling — no solid roof blocking camera!)
  const rearBeam = new THREE.Mesh(new THREE.BoxGeometry(34.6, 0.36, 0.42), frameMat);
  rearBeam.position.set(0, 5.82, -8.9);
  archGroup.add(rearBeam);

  // Overhead linear LED shop fixtures suspended gently (thin bars for crisp specular realism)
  const ledMats: THREE.MeshStandardMaterial[] = [];
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  ledMats.push(ledMat);
  for (let i = 0; i < 6; i++) {
    const lx = -10.0 + i * 4.8;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 3.2), frameMat);
    housing.position.set(lx, 5.72, -4.4);
    archGroup.add(housing);
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 3.05), ledMat);
    diffuser.position.set(lx, 5.66, -4.4);
    archGroup.add(diffuser);
  }

  // Main exterior brand fascia badge above rear wall
  const brandTex = createSignTexture(
    'BAYLINE SERVICE',
    'AUTOMOTIVE OPERATIONS CENTER',
    '#0F172A',
    '#F8FAFC',
    '#2563EB',
    anisotropy,
    1024,
    160
  );
  const brandSign = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 1.45, 0.22),
    [
      frameMat,
      frameMat,
      frameMat,
      frameMat,
      new THREE.MeshBasicMaterial({ map: brandTex }),
      frameMat,
    ]
  );
  brandSign.position.set(0, 6.45, -8.8);
  archGroup.add(brandSign);

  // Red rolling tool chests along back wall behind each bay
  for (let i = 0; i < 5; i++) {
    const tx = -11.4 + i * 4.8;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.12, 0.68), redChestMat);
    chest.position.set(tx, 0.56, -8.45);
    chest.castShadow = true;
    archGroup.add(chest);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.06, 0.7), trimSteelMat);
    top.position.set(tx, 1.14, -8.45);
    archGroup.add(top);
  }

  // ---- Parts Counter & Inventory Wing (left side) ----
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 5.4), frameMat);
  counterBase.position.set(-13.4, 0.525, -1.6);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  archGroup.add(counterBase);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 5.55), counterTopMat);
  counterTop.position.set(-13.4, 1.09, -1.6);
  archGroup.add(counterTop);

  // POS Monitors on parts counter
  for (const mz of [-2.8, -0.4]) {
    const mon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.62), frameMat);
    mon.position.set(-13.55, 1.38, mz);
    mon.rotation.y = 0.2;
    archGroup.add(mon);
  }

  // PARTS glowing sign on left wall
  const partsTex = createSignTexture(
    'PARTS DEPT',
    'INVENTORY & PICKUP',
    '#0F172A',
    '#F8FAFC',
    '#3B82F6',
    anisotropy,
    512,
    128
  );
  const partsSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.1, 4.6),
    [
      new THREE.MeshBasicMaterial({ map: partsTex }),
      frameMat,
      frameMat,
      frameMat,
      frameMat,
      frameMat,
    ]
  );
  partsSign.position.set(-16.75, 4.3, -2.6);
  archGroup.add(partsSign);

  // Industrial parts shelving racks filled with colorful boxes & oil drums
  const binColors = [0x2563eb, 0xd97706, 0x059669, 0x475569, 0xb91c1c, 0xcbd5e1];
  for (const rz of [-6.8, -4.4, -2.0]) {
    const rackFrame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.9, 2.1), trimSteelMat);
    rackFrame.position.set(-16.1, 1.45, rz);
    rackFrame.castShadow = true;
    archGroup.add(rackFrame);

    for (let shelf = 0; shelf < 3; shelf++) {
      for (let b = 0; b < 3; b++) {
        const boxColor = binColors[(shelf * 3 + b + Math.abs(Math.round(rz))) % binColors.length];
        const crate = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.44, 0.56),
          new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.72, metalness: 0.08 })
        );
        crate.position.set(-15.95, 0.55 + shelf * 0.85, rz - 0.62 + b * 0.62);
        archGroup.add(crate);
      }
    }
  }

  // ---- Intake Lane Canopy Awning & Check-In Kiosk (Right front) ----
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 6.8), frameMat);
  canopyRoof.position.set(17.8, 3.85, 5.2);
  canopyRoof.castShadow = true;
  archGroup.add(canopyRoof);

  const intakeSignTex = createSignTexture(
    'SERVICE INTAKE',
    'CHECK-IN LANE',
    '#1D4ED8',
    '#FFFFFF',
    '#F59E0B',
    anisotropy,
    512,
    112
  );
  const intakeFascia = new THREE.Mesh(
    new THREE.BoxGeometry(5.4, 0.78, 0.16),
    [
      frameMat,
      frameMat,
      frameMat,
      frameMat,
      new THREE.MeshBasicMaterial({ map: intakeSignTex }),
      frameMat,
    ]
  );
  intakeFascia.position.set(17.8, 4.1, 8.65);
  archGroup.add(intakeFascia);

  for (const cz of [2.4, 8.0]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.85, 0.24), frameMat);
    post.position.set(20.2, 1.925, cz);
    post.castShadow = true;
    archGroup.add(post);
  }

  // Check-in podium kiosk
  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.25, 0.52), frameMat);
  kiosk.position.set(20.3, 0.625, 5.2);
  kiosk.castShadow = true;
  archGroup.add(kiosk);

  // Safety traffic cones along intake edge
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
  for (const cz of [11.2, 14.5, 17.6]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 12), coneMat);
    cone.position.set(15.2, 0.31, cz);
    cone.castShadow = true;
    archGroup.add(cone);
  }

  // Exterior perimeter planter beds + trimmed hedges (natural outdoor framing)
  const planterMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2f5a38, roughness: 0.88 });
  const planterConfigs = [
    { x: -19.5, z: 6.5, w: 2.2, d: 10 },
    { x: 23.0, z: 10.5, w: 2.2, d: 12 },
    { x: -17.5, z: 17.6, w: 12, d: 1.8 },
  ];
  for (const p of planterConfigs) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.38, p.d), planterMat);
    curb.position.set(p.x, 0.19, p.z);
    curb.receiveShadow = true;
    archGroup.add(curb);
    const bush = new THREE.Mesh(new THREE.BoxGeometry(p.w - 0.5, 0.72, p.d - 0.5), hedgeMat);
    bush.position.set(p.x, 0.64, p.z);
    bush.castShadow = true;
    archGroup.add(bush);
  }

  // Exterior bollards along front corners
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4, metalness: 0.3 });
  for (const [bx, bz] of [
    [-16.2, 2.5],
    [-15.2, 2.5],
    [15.4, 2.4],
    [20.4, 1.8],
  ]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.92, 12), bollardMat);
    bollard.position.set(bx, 0.46, bz);
    bollard.castShadow = true;
    archGroup.add(bollard);
  }

  return { ledMats, glassMats };
}
