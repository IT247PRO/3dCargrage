import * as THREE from 'three';
import { BAY_CONFIGS } from '../data/seedData';

function configureTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createShopFloorTexture(
  anisotropy: number,
  isDark: boolean
): THREE.CanvasTexture {
  const w = 1536;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Epoxy concrete base
  ctx.fillStyle = isDark ? '#1E2532' : '#D9DFE7';
  ctx.fillRect(0, 0, w, h);

  // Subtle speckle noise
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const alpha = Math.random() * 0.035;
    ctx.fillStyle = isDark
      ? `rgba(255,255,255,${alpha})`
      : `rgba(15,23,42,${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Expansion concrete tile grid
  ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(71,85,105,0.14)';
  ctx.lineWidth = 2;
  const gridStep = 64;
  for (let x = 0; x <= w; x += gridStep) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // World mapping: floor plane is 34m wide (x: -17..17) by 16m deep (z: -10..6)
  const worldToU = (wx: number) => ((wx + 17) / 34) * w;
  const worldToV = (wz: number) => ((wz + 10) / 16) * h;

  // Drive aisle lane marking (z ~ 4.2)
  const aisleY = worldToV(2.1);
  ctx.strokeStyle = isDark ? 'rgba(250,204,21,0.55)' : 'rgba(217,119,6,0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(worldToU(-12.8), aisleY);
  ctx.lineTo(worldToU(16.2), aisleY);
  ctx.stroke();

  // Dashed center lane guide
  ctx.save();
  ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.35)' : 'rgba(51,65,85,0.32)';
  ctx.lineWidth = 4;
  ctx.setLineDash([28, 22]);
  ctx.beginPath();
  ctx.moveTo(worldToU(-15), worldToV(4.2));
  ctx.lineTo(worldToU(16.5), worldToV(4.2));
  ctx.stroke();
  ctx.restore();

  // Parts counter apron zone on left
  ctx.fillStyle = isDark ? 'rgba(30,64,175,0.16)' : 'rgba(37,99,235,0.08)';
  ctx.fillRect(worldToU(-16.8), worldToV(-9.5), worldToU(-12.6) - worldToU(-16.8), worldToV(1.6) - worldToV(-9.5));

  // Service bay floor boxes + safety stripes + big stencil numbers
  for (const bay of BAY_CONFIGS) {
    const bx = bay.position[0];
    const bz = bay.position[2];
    const left = worldToU(bx - 1.95);
    const right = worldToU(bx + 1.95);
    const top = worldToV(bz - 3.6);
    const bottom = worldToV(bz + 3.4);

    // Subtle darker bay epoxy pad
    ctx.fillStyle = isDark ? 'rgba(15,23,42,0.5)' : 'rgba(100,116,139,0.12)';
    ctx.fillRect(left, top, right - left, bottom - top);

    // Border outline
    ctx.strokeStyle =
      bay.type === 'diagnostic'
        ? isDark
          ? 'rgba(56,189,248,0.6)'
          : 'rgba(14,116,144,0.6)'
        : bay.type === 'alignment'
          ? isDark
            ? 'rgba(251,191,36,0.55)'
            : 'rgba(217,119,6,0.65)'
          : isDark
            ? 'rgba(96,165,250,0.45)'
            : 'rgba(37,99,235,0.42)';
    ctx.lineWidth = 4;
    ctx.strokeRect(left, top, right - left, bottom - top);

    // Front yellow safety threshold stripe
    ctx.fillStyle = isDark ? 'rgba(245,158,11,0.55)' : 'rgba(217,119,6,0.72)';
    ctx.fillRect(left, bottom - 8, right - left, 8);

    // Tire centering guide lines
    ctx.fillStyle = isDark ? 'rgba(226,232,240,0.16)' : 'rgba(30,41,59,0.14)';
    ctx.fillRect(worldToU(bx - 0.9), top + 40, 10, bottom - top - 90);
    ctx.fillRect(worldToU(bx + 0.72), top + 40, 10, bottom - top - 90);

    // Painted Bay Number near entrance
    ctx.fillStyle = isDark ? 'rgba(226,232,240,0.55)' : 'rgba(15,23,42,0.45)';
    ctx.font = 'bold 42px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(bay.number, (left + right) / 2, bottom - 24);
  }

  return configureTexture(canvas, anisotropy, true);
}

export function createAsphaltApronTexture(
  anisotropy: number,
  isDark: boolean
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isDark ? '#141B26' : '#C8CFD9';
  ctx.fillRect(0, 0, size, size);

  // Subtle asphalt aggregate texture
  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${Math.random() * 0.035})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // World mapping: apron is 70m x 50m (x: -35..35, z: -20..30)
  const wxToU = (wx: number) => ((wx + 35) / 70) * size;
  const wzToV = (wz: number) => ((wz + 20) / 50) * size;

  // Main exterior roadway stripe at z = 20..27
  ctx.fillStyle = isDark ? '#0F151E' : '#ADB6C4';
  ctx.fillRect(0, wzToV(19.5), size, wzToV(27.5) - wzToV(19.5));

  ctx.save();
  ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.28)' : 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 4;
  ctx.setLineDash([24, 22]);
  ctx.beginPath();
  ctx.moveTo(0, wzToV(23.5));
  ctx.lineTo(size, wzToV(23.5));
  ctx.stroke();
  ctx.restore();

  // Intake Lane painted corridor (x: 15.8..19.8, z: 1..19)
  ctx.strokeStyle = isDark ? 'rgba(59,130,246,0.55)' : 'rgba(37,99,235,0.6)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(wxToU(15.6), wzToV(1.5));
  ctx.lineTo(wxToU(15.6), wzToV(19));
  ctx.moveTo(wxToU(20.0), wzToV(1.5));
  ctx.lineTo(wxToU(20.0), wzToV(19));
  ctx.stroke();

  // Intake directional chevrons
  ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.45)' : 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 4;
  for (const cz of [16, 12.2, 8.4]) {
    const cx = wxToU(17.8);
    const cy = wzToV(cz);
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + 8);
    ctx.lineTo(cx, cy - 8);
    ctx.lineTo(cx + 12, cy + 8);
    ctx.stroke();
  }

  // Ready Pickup angled parking stalls (front left)
  const stallXs = [-11.8, -7.2, -2.6, 2.0];
  ctx.strokeStyle = isDark ? 'rgba(16,185,129,0.55)' : 'rgba(5,150,105,0.62)';
  ctx.lineWidth = 3;
  for (const sx of stallXs) {
    const u = wxToU(sx);
    const vTop = wzToV(8.6);
    const vBot = wzToV(14.0);
    ctx.beginPath();
    ctx.moveTo(u - 22, vTop);
    ctx.lineTo(u - 30, vBot);
    ctx.moveTo(u + 22, vTop);
    ctx.lineTo(u + 14, vBot);
    ctx.moveTo(u - 22, vTop);
    ctx.lineTo(u + 22, vTop);
    ctx.stroke();
  }

  // Subtle wordmark painted in Ready zone
  ctx.fillStyle = isDark ? 'rgba(16,185,129,0.5)' : 'rgba(5,150,105,0.65)';
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('READY PICKUP', wxToU(-4.8), wzToV(16.0));

  ctx.fillStyle = isDark ? 'rgba(96,165,250,0.6)' : 'rgba(37,99,235,0.75)';
  ctx.fillText('INTAKE', wxToU(17.8), wzToV(18.6));

  return configureTexture(canvas, anisotropy, true);
}

export function createSignTexture(
  title: string,
  subtitle: string | undefined,
  bgColor: string,
  textColor: string,
  accentColor: string,
  anisotropy: number,
  width = 512,
  height = 128
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  // Subtle bottom accent bar
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, height - 10, width, 10);

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (subtitle) {
    ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(title, width / 2, height * 0.42);
    ctx.fillStyle = accentColor;
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(subtitle, width / 2, height * 0.74);
  } else {
    ctx.font = '700 50px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(title, width / 2, height * 0.48);
  }

  return configureTexture(canvas, anisotropy, true);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.49
  );
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.52)');
  grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.24)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWallPanelTexture(
  anisotropy: number,
  isDark: boolean
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isDark ? '#1E293B' : '#E6EBF1';
  ctx.fillRect(0, 0, size, size);

  // Architectural vertical ribbing seams
  for (let x = 0; x < size; x += 32) {
    ctx.fillStyle = isDark ? 'rgba(0,0,0,0.2)' : 'rgba(15,23,42,0.05)';
    ctx.fillRect(x, 0, 2, size);
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.5)';
    ctx.fillRect(x + 2, 0, 2, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  tex.anisotropy = Math.min(8, anisotropy);
  return tex;
}
