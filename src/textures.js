import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Dark matte-reflective floor with a warm central overhead spotlight pool & subtle micro-grain.
 */
export function makeSpotlightFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(1108);

  const grad = ctx.createRadialGradient(256, 256, 12, 256, 256, 250);
  grad.addColorStop(0.0, '#3a3026');
  grad.addColorStop(0.24, '#241e19');
  grad.addColorStop(0.55, '#171310');
  grad.addColorStop(1.0, '#110e0c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concentric stage sheen + fine matte surface texture
  ctx.strokeStyle = 'rgba(255, 207, 112, 0.05)';
  ctx.lineWidth = 2;
  for (const r of [64, 116, 174]) {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,205,0.03)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
  }

  return finalizeTexture(c, 1, 1);
}

/**
 * Muted matte slate/gray-blue fabric texture for character's casual outfit.
 */
export function makeMatteSlateTexture(baseHex = '#323f52', seed = 412) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1500; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(8,12,20,0.08)';
    ctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 2, 2 + rng() * 2);
  }
  return finalizeTexture(c, 2, 2);
}

/**
 * Heavy textured stone/concrete "WEIGHT" block texture (25.0–33.0s).
 */
export function makeWeightBlockTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');
  const rng = mulberry32(9001);

  ctx.fillStyle = '#3a3c42';
  ctx.fillRect(0, 0, 512, 384);

  // Concrete mottling & cracks
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(10,10,12,0.12)';
    ctx.beginPath();
    ctx.arc(rng() * 512, rng() * 384, 3 + rng() * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(15,15,18,0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(48, 30);
  ctx.lineTo(92, 95);
  ctx.lineTo(76, 155);
  ctx.stroke();

  ctx.strokeStyle = '#ffcf70';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 476, 348);

  ctx.fillStyle = '#ffcf70';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 94px "Arial Black", "Liberation Sans", sans-serif';
  ctx.fillText('WEIGHT', 256, 196);

  return finalizeTexture(c, 1, 1);
}

/**
 * Textured dark toon brick wall texture (33.0–38.5s & 49.0–58.0s).
 */
export function makeDarkBrickTexture(repeatX = 3, repeatY = 2) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(3385);

  ctx.fillStyle = '#1b1715';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const rh = 512 / rows;
  const cw = 512 / cols;
  const tones = ['#5a3d35', '#68473e', '#4c342e', '#724f45'];

  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + shift + 4;
      const y = r * rh + 4;
      ctx.fillStyle = tones[Math.floor(rng() * tones.length)];
      ctx.fillRect(x, y, cw - 8, rh - 8);
      ctx.fillStyle = 'rgba(255,210,170,0.12)';
      ctx.fillRect(x + 2, y + 2, cw - 12, 5);
    }
  }
  return finalizeTexture(c, repeatX, repeatY);
}

/**
 * Neon-styled JOY 0-10 dial face texture (11.0–18.0s).
 */
export function makeJoyDialTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#141110';
  ctx.fillRect(0, 0, 512, 512);

  // Outer amber neon arc
  ctx.strokeStyle = '#ffcf70';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 266, 210, Math.PI * 0.82, Math.PI * 2.18);
  ctx.stroke();

  // Red zone at 0
  ctx.strokeStyle = '#ff4b4b';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(256, 266, 210, Math.PI * 0.82, Math.PI * 1.02);
  ctx.stroke();

  // Ticks 0..10
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.82 + (i / 10) * (Math.PI * 1.36);
    const x0 = 256 + Math.cos(a) * 176;
    const y0 = 266 + Math.sin(a) * 176;
    const x1 = 256 + Math.cos(a) * 204;
    const y1 = 266 + Math.sin(a) * 204;
    ctx.strokeStyle = i === 0 ? '#ff4b4b' : '#ffcf70';
    ctx.lineWidth = i % 5 === 0 ? 8 : 5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    if (i === 0 || i === 5 || i === 10) {
      ctx.fillStyle = i === 0 ? '#ff4b4b' : '#ffcf70';
      ctx.font = '900 44px "Arial Black", "Liberation Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i), 256 + Math.cos(a) * 138, 266 + Math.sin(a) * 138);
    }
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 56px "Arial Black", "Liberation Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('JOY', 256, 388);

  return finalizeTexture(c, 1, 1);
}

/**
 * Neon-bordered label plaque texture (EMOTIONS, ON/OFF, NOTHING, EVERYTHING, EMPTY, OVERLOADED).
 */
export function makeNeonPlaqueTexture({
  text = 'EMPTY',
  border = '#ffcf70',
  fg = '#ffcf70',
  bg = '#161210',
  width = 512,
  height = 176,
} = {}) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = border;
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fSize = text.length > 10 ? Math.floor(height * 0.34) : Math.floor(height * 0.44);
  ctx.font = `900 ${fSize}px "Arial Black", "Liberation Sans", sans-serif`;
  ctx.fillText(text, width / 2, height / 2 + 4, width - 54);

  return finalizeTexture(c, 1, 1);
}
