import * as THREE from 'three';

export const FONT_TH = '"MN Burger", "Yusei Magic", sans-serif';
export const FONT_JP = '"Yusei Magic", "MN Burger", sans-serif';

export function canvasTexture(w, h, draw, { repeat = null, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

// rounded box from an extruded rounded rectangle (pivot at center)
export function roundedBoxGeometry(w, h, d, r = 0.05, seg = 4) {
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const s = new THREE.Shape();
  const x = -w / 2 + r, y = -h / 2 + r, ww = w - 2 * r, hh = h - 2 * r;
  s.moveTo(x, y - r);
  s.lineTo(x + ww, y - r);
  s.quadraticCurveTo(x + ww + r, y - r, x + ww + r, y);
  s.lineTo(x + ww + r, y + hh);
  s.quadraticCurveTo(x + ww + r, y + hh + r, x + ww, y + hh + r);
  s.lineTo(x, y + hh + r);
  s.quadraticCurveTo(x - r, y + hh + r, x - r, y + hh);
  s.lineTo(x - r, y);
  s.quadraticCurveTo(x - r, y - r, x, y - r);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelSegments: seg,
    steps: 1, bevelSize: r, bevelThickness: r, curveSegments: seg,
  });
  geo.translate(0, 0, -(d - 2 * r) / 2);
  geo.computeVertexNormals();
  // planar UVs on front face are fine for our solid-colored props
  return geo;
}

export function mesh(geo, mat, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });

// mulberry32
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const damp = (k, dt) => 1 - Math.exp(-k * dt);
export const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
export const easeInOut = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

// wood grain texture (light, multiplied by material color)
let _wood = null;
export function woodTexture() {
  if (_wood) return _wood;
  _wood = canvasTexture(256, 512, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    const r = rng(7);
    for (let i = 0; i < 70; i++) {
      const x = r() * w;
      g.strokeStyle = `rgba(120,70,30,${0.04 + r() * 0.08})`;
      g.lineWidth = 1 + r() * 3;
      g.beginPath(); g.moveTo(x, 0);
      for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y * 0.02 + i) * (3 + r() * 4), y);
      g.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const x = r() * w, y = r() * h;
      g.strokeStyle = 'rgba(110,60,25,0.12)'; g.lineWidth = 1.5;
      for (let k = 1; k < 5; k++) { g.beginPath(); g.ellipse(x, y, 3 * k, 9 * k, 0, 0, Math.PI * 2); g.stroke(); }
    }
  }, { repeat: [1, 1] });
  return _wood;
}

let _plaster = null;
export function plasterTexture() {
  if (_plaster) return _plaster;
  _plaster = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = `rgba(140,110,90,${r() * 0.05})`;
      g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
    }
  }, { repeat: [3, 3] });
  return _plaster;
}

let _speckle = null;
export function speckleTexture() {
  if (_speckle) return _speckle;
  _speckle = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#f4f2f0'; g.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = r() * h, rad = 20 + r() * 60;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() < 0.6 ? `rgba(255,255,255,${0.4 + r() * 0.5})` : `rgba(0,0,0,${r() * 0.05})`;
      const s = 0.6 + r() * 1.6; g.fillRect(r() * w, r() * h, s, s);
    }
  }, { repeat: [2, 1] });
  return _speckle;
}

// soft round sprite for sparkles / glows
let _spark = null;
export function sparkTexture() {
  if (_spark) return _spark;
  _spark = canvasTexture(128, 128, (g, w) => {
    const c = w / 2;
    const gr = g.createRadialGradient(c, c, 0, c, c, c);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.75)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, rr = i % 2 ? 10 : 60;
      g.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr);
    }
    g.closePath(); g.fill();
  });
  return _spark;
}

// 2D sakura petal shape
export function petalShape(s = 1) {
  const sh = new THREE.Shape();
  sh.moveTo(0, -0.5 * s);
  sh.bezierCurveTo(0.42 * s, -0.25 * s, 0.38 * s, 0.32 * s, 0.1 * s, 0.5 * s);
  sh.lineTo(0, 0.38 * s);
  sh.lineTo(-0.1 * s, 0.5 * s);
  sh.bezierCurveTo(-0.38 * s, 0.32 * s, -0.42 * s, -0.25 * s, 0, -0.5 * s);
  return sh;
}

export function sakuraFlowerShape(R = 1) {
  const sh = new THREE.Shape();
  const N = 220;
  for (let i = 0; i <= N; i++) {
    const th = (i / N) * Math.PI * 2;
    let phi = ((th + Math.PI / 2) % (Math.PI * 2 / 5)) - Math.PI / 5; // -36..36deg
    let r = R * (0.42 + 0.58 * Math.pow(Math.cos(phi * 2.2), 0.7));
    r -= R * 0.2 * Math.exp(-Math.pow(phi / 0.09, 2));
    const x = Math.cos(th) * r, y = Math.sin(th) * r;
    if (i === 0) sh.moveTo(x, y); else sh.lineTo(x, y);
  }
  return sh;
}

export function heartShape(s = 1) {
  const sh = new THREE.Shape();
  sh.moveTo(0, -0.55 * s);
  sh.bezierCurveTo(0.15 * s, -0.38 * s, 0.6 * s, -0.12 * s, 0.55 * s, 0.2 * s);
  sh.bezierCurveTo(0.5 * s, 0.55 * s, 0.08 * s, 0.55 * s, 0, 0.28 * s);
  sh.bezierCurveTo(-0.08 * s, 0.55 * s, -0.5 * s, 0.55 * s, -0.55 * s, 0.2 * s);
  sh.bezierCurveTo(-0.6 * s, -0.12 * s, -0.15 * s, -0.38 * s, 0, -0.55 * s);
  return sh;
}

export function starShape(R = 1, r = 0.48, n = 5) {
  const sh = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2;
    const rr = i % 2 ? r * R : R;
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    if (i === 0) sh.moveTo(x, y); else sh.lineTo(x, y);
  }
  sh.closePath();
  return sh;
}

export function leafShape(s = 1) {
  const sh = new THREE.Shape();
  sh.moveTo(0, -0.5 * s);
  sh.quadraticCurveTo(0.34 * s, -0.1 * s, 0, 0.5 * s);
  sh.quadraticCurveTo(-0.34 * s, -0.1 * s, 0, -0.5 * s);
  return sh;
}

// Thai-aware line wrapping for canvas
const segmenter = (typeof Intl !== 'undefined' && Intl.Segmenter) ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
export function wrapText(g, text, maxW) {
  const words = segmenter ? Array.from(segmenter.segment(text), (s) => s.segment) : text.split(/(\s+)/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur + w;
    if (g.measureText(test).width > maxW && cur.trim()) {
      lines.push(cur.trim()); cur = w.trimStart();
    } else cur = test;
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}
