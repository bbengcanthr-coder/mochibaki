import * as THREE from 'three';
import {
  speckleTexture, std, sakuraFlowerShape, heartShape, starShape, leafShape,
  easeOutBack, rng, sparkTexture,
} from './util.js';

// ─────────────────────────────────────────────────────────────
//  DATA
// ─────────────────────────────────────────────────────────────
export const MOCHI_FLAVORS = [
  { id: 'matcha', th: 'มัทฉะ', jp: '抹茶', color: '#a9cf8c', sheen: '#e4f3d6' },
  { id: 'sakura', th: 'ซากุระ', jp: '桜', color: '#f9c3d2', sheen: '#fff0f5' },
  { id: 'ichigo', th: 'สตรอว์เบอร์รี', jp: '苺', color: '#ffacbc', sheen: '#ffe3ea' },
  { id: 'milk', th: 'นมฮอกไกโด', jp: 'ミルク', color: '#fff6ea', sheen: '#ffffff' },
  { id: 'yuzu', th: 'ส้มยูซุ', jp: '柚子', color: '#f8dd86', sheen: '#fff6cf' },
  { id: 'imo', th: 'มันม่วง', jp: '紅芋', color: '#c8a5de', sheen: '#efe4f7' },
  { id: 'goma', th: 'งาดำ', jp: '黒胡麻', color: '#9a96a0', sheen: '#d9d6de' },
];

export const DANGO_FLAVORS = [
  { id: 'hanami', th: 'ฮานามิ 3 สี', jp: '花見', balls: ['#f9b7c9', '#fff6ea', '#a9cf8c'] },
  { id: 'mitarashi', th: 'มิตาราชิ', jp: 'みたらし', balls: ['#f5e3c6', '#f5e3c6', '#f5e3c6'], glaze: '#b86a22' },
  { id: 'anko', th: 'ถั่วแดง', jp: '餡子', balls: ['#fbf1e4', '#fbf1e4', '#fbf1e4'], cap: '#6a3040' },
  { id: 'matcha', th: 'มัทฉะ', jp: '抹茶', balls: ['#a9cf8c', '#a9cf8c', '#a9cf8c'] },
  { id: 'sakura', th: 'ซากุระ', jp: '桜', balls: ['#f9c3d2', '#f9c3d2', '#f9c3d2'] },
  { id: 'kinako', th: 'คินาโกะ', jp: 'きな粉', balls: ['#e9c98e', '#e9c98e', '#e9c98e'], dust: true },
  { id: 'goma', th: 'งาดำ', jp: '胡麻', balls: ['#9a96a0', '#9a96a0', '#9a96a0'] },
];

export const EYES = [
  { id: 'dot', th: 'ตาแป๋ว' }, { id: 'sparkle', th: 'ตาวิ้ง' }, { id: 'happy', th: 'ยิ้มตาปิด' },
  { id: 'wink', th: 'ขยิบตา' }, { id: 'sleepy', th: 'ง่วงงุน' }, { id: 'cross', th: 'หยีตา' },
];
export const MOUTHS = [
  { id: 'cat', th: 'ปากแมว' }, { id: 'smile', th: 'ยิ้มหวาน' }, { id: 'open', th: 'อ้าปาก' },
  { id: 'tongue', th: 'แลบลิ้น' }, { id: 'tiny', th: 'ปากจิ๋ว' }, { id: 'none', th: 'ไม่มี' },
];
export const BLUSHES = [
  { id: 'round', th: 'แก้มชมพู' }, { id: 'lines', th: 'เขินจัง' }, { id: 'none', th: 'ไม่มี' },
];
export const TOPPINGS = [
  { id: 'sakura', th: 'ดอกซากุระ' }, { id: 'strawberry', th: 'สตรอว์เบอร์รี' }, { id: 'heart', th: 'หัวใจ' },
  { id: 'star', th: 'ดาว' }, { id: 'bow', th: 'โบว์' }, { id: 'leaf', th: 'ใบไม้' },
  { id: 'sprinkles', th: 'เม็ดสายรุ้ง' }, { id: 'gold', th: 'ทองคำเปลว' }, { id: 'sesame', th: 'งาขาวดำ' },
];

// ─────────────────────────────────────────────────────────────
//  MATERIALS (shared)
// ─────────────────────────────────────────────────────────────
const M = {};
function mats() {
  if (M.ink) return M;
  M.ink = new THREE.MeshStandardMaterial({ color: '#2d1d22', roughness: 0.25, metalness: 0 });
  M.white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2, emissive: '#ffffff', emissiveIntensity: 0.35 });
  M.mouth = new THREE.MeshStandardMaterial({ color: '#8e2f3e', roughness: 0.4, side: THREE.DoubleSide });
  M.tongue = new THREE.MeshStandardMaterial({ color: '#ff8fa3', roughness: 0.45, side: THREE.DoubleSide });
  M.blush = new THREE.MeshBasicMaterial({ color: '#ff8eaa', transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  M.blushLine = new THREE.MeshStandardMaterial({ color: '#ff6f8f', roughness: 0.5 });
  M.skewer = std('#e8cf9c', { roughness: 0.85 });
  M.sakura = new THREE.MeshPhysicalMaterial({ color: '#ffc3d4', roughness: 0.55, sheen: 1, sheenColor: new THREE.Color('#ffffff') });
  M.sakuraCenter = std('#ff86a8', { roughness: 0.5 });
  M.stamen = std('#ffd45e', { roughness: 0.4 });
  M.straw = new THREE.MeshPhysicalMaterial({ color: '#ff4f64', roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  M.seed = std('#ffe08a', { roughness: 0.4 });
  M.calyx = std('#5dbb63', { roughness: 0.6, side: THREE.DoubleSide });
  M.heart = new THREE.MeshPhysicalMaterial({ color: '#ff7aa2', roughness: 0.3, clearcoat: 0.8 });
  M.star = new THREE.MeshPhysicalMaterial({ color: '#ffd45c', roughness: 0.3, clearcoat: 0.8 });
  M.bow = new THREE.MeshPhysicalMaterial({ color: '#ff8fb5', roughness: 0.45, sheen: 1, sheenColor: new THREE.Color('#ffd6e4') });
  M.leaf = std('#7cc46a', { roughness: 0.55, side: THREE.DoubleSide });
  M.leafVein = std('#4f9a48', { roughness: 0.6 });
  M.gold = new THREE.MeshStandardMaterial({ color: '#f7cf5c', metalness: 1, roughness: 0.22, side: THREE.DoubleSide, emissive: '#7a5410', emissiveIntensity: 0.25 });
  M.sesW = std('#fff6e2', { roughness: 0.5 });
  M.sesB = std('#2b2324', { roughness: 0.45 });
  M.sprinkles = ['#ff8fab', '#ffd45c', '#8fd3ff', '#9ee29a', '#c9a5ff', '#ffffff'].map((c) => std(c, { roughness: 0.4 }));
  M.paper = std('#fffaf0', { roughness: 0.9 });
  M.paperEdge = std('#f3e6cf', { roughness: 0.9 });
  M.ribbon = std('#e5484d', { roughness: 0.5 });
  return M;
}

function doughMaterial(color, sheen) {
  return new THREE.MeshPhysicalMaterial({
    color, map: speckleTexture(), roughness: 0.66, metalness: 0,
    sheen: 0.9, sheenColor: new THREE.Color(sheen || '#ffffff'), sheenRoughness: 0.55,
    clearcoat: 0.08, clearcoatRoughness: 0.8,
  });
}

// ─────────────────────────────────────────────────────────────
//  GEOMETRY HELPERS
// ─────────────────────────────────────────────────────────────
function stroke(pts, width, mat) {
  const g = new THREE.Group();
  const v = pts.map((p) => new THREE.Vector3(p[0], p[1], 0));
  const curve = new THREE.CatmullRomCurve3(v, false, 'centripetal');
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(10, pts.length * 8), width / 2, 8, false), mat);
  g.add(tube);
  const capG = new THREE.SphereGeometry(width / 2, 10, 8);
  const a = new THREE.Mesh(capG, mat); a.position.copy(v[0]); g.add(a);
  const b = new THREE.Mesh(capG, mat); b.position.copy(v[v.length - 1]); g.add(b);
  return g;
}

function arc(r, a0, a1, n = 14, cx = 0, cy = 0, sy = 1) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * (i / n);
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * sy]);
  }
  return pts;
}

function flat(shape, mat, depth = 0.012, bevel = 0.006) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 18,
  });
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

// ─────────────────────────────────────────────────────────────
//  FACE PARTS  (built in XY plane facing +Z, unit = mochi scale)
// ─────────────────────────────────────────────────────────────
function eyePart(kind, side) {
  const m = mats();
  const g = new THREE.Group();
  g.userData.blink = false;
  const dot = (r, sy = 1) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m.ink);
    e.scale.set(1, sy, 0.42); return e;
  };
  const hl = (r, x, y) => { const h = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), m.white); h.position.set(x, y, r * 0.6); h.scale.z = 0.5; return h; };
  if (kind === 'dot' || (kind === 'wink' && side < 0)) {
    g.add(dot(0.046, 1.12)); g.add(hl(0.014, -0.014, 0.02));
    g.userData.blink = true;
  } else if (kind === 'sparkle') {
    g.add(dot(0.066, 1.18)); g.add(hl(0.024, -0.02, 0.028)); g.add(hl(0.011, 0.022, -0.026));
    g.userData.blink = true;
  } else if (kind === 'happy' || kind === 'wink') {
    g.add(stroke(arc(0.048, Math.PI * 0.08, Math.PI * 0.92, 14, 0, -0.022), 0.017, m.ink));
  } else if (kind === 'sleepy') {
    g.add(stroke(arc(0.05, Math.PI * 1.12, Math.PI * 1.88, 14, 0, 0.03, 0.6), 0.016, m.ink));
  } else if (kind === 'cross') {
    const s = side; // left ">", right "<"
    g.add(stroke([[-0.04 * s, 0.036], [0.034 * s, 0], [-0.04 * s, -0.036]], 0.017, m.ink));
  }
  return g;
}

function mouthPart(kind) {
  const m = mats();
  const g = new THREE.Group();
  if (kind === 'cat') {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const x = -0.062 + (0.124 * i) / 24;
      pts.push([x, -0.024 * Math.sin(Math.PI * Math.abs(x) / 0.062) + 0.006]);
    }
    g.add(stroke(pts, 0.012, m.ink));
  } else if (kind === 'smile') {
    g.add(stroke(arc(0.055, Math.PI * 1.2, Math.PI * 1.8, 16, 0, 0.035), 0.013, m.ink));
  } else if (kind === 'open') {
    const s = new THREE.Shape();
    s.moveTo(-0.05, 0.012); s.lineTo(0.05, 0.012);
    s.bezierCurveTo(0.05, -0.05, -0.05, -0.05, -0.05, 0.012);
    const mouth = new THREE.Mesh(new THREE.ShapeGeometry(s, 20), m.mouth);
    g.add(mouth);
    const t = new THREE.Mesh(new THREE.CircleGeometry(0.024, 20, 0, Math.PI), m.tongue);
    t.rotation.z = Math.PI; t.position.set(0, -0.016, 0.002); t.scale.set(1, 0.7, 1);
    g.add(t);
  } else if (kind === 'tongue') {
    g.add(stroke(arc(0.05, Math.PI * 1.15, Math.PI * 1.85, 16, 0, 0.035), 0.012, m.ink));
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 10), m.tongue);
    t.scale.set(1, 1.15, 0.35); t.position.set(0.012, -0.034, 0); g.add(t);
  } else if (kind === 'tiny') {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 10), m.mouth);
    o.scale.set(1.2, 0.9, 0.35); g.add(o);
  }
  return g;
}

function blushPart(kind) {
  const m = mats();
  const g = new THREE.Group();
  if (kind === 'round') {
    const c = new THREE.Mesh(new THREE.CircleGeometry(0.058, 28), m.blush);
    c.scale.set(1, 0.66, 1); c.renderOrder = 2; g.add(c);
  } else if (kind === 'lines') {
    for (let i = -1; i <= 1; i++) {
      const s = stroke([[i * 0.026 - 0.01, -0.018], [i * 0.026 + 0.01, 0.018]], 0.009, m.blushLine);
      g.add(s);
    }
  }
  return g;
}

// ─────────────────────────────────────────────────────────────
//  TOPPINGS (built along +Z = surface normal, unit = mochi scale)
// ─────────────────────────────────────────────────────────────
function toppingPart(kind, r) {
  const m = mats();
  const g = new THREE.Group();
  if (kind === 'sakura') {
    const f = flat(sakuraFlowerShape(0.075), m.sakura, 0.01, 0.006);
    g.add(f);
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 10), m.sakuraCenter); c.position.z = 0.016; c.scale.z = 0.5; g.add(c);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + Math.PI / 2 + 0.6;
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 8, 6), m.stamen);
      s.position.set(Math.cos(a) * 0.026, Math.sin(a) * 0.026, 0.02); g.add(s);
    }
    g.rotation.z = r() * Math.PI;
  } else if (kind === 'strawberry') {
    // profile: tip (t=0) → shoulders (t≈0.78) → flat top (t=1) where the calyx sits
    const sr = (t) => t < 0.78
      ? 0.074 * Math.pow(Math.sin((Math.PI / 2) * (t / 0.78)), 0.75)
      : 0.074 * Math.pow(Math.cos((Math.PI / 2) * ((t - 0.78) / 0.22)), 0.45);
    const H = 0.19, z0 = -0.03;
    const prof = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24; prof.push(new THREE.Vector2(Math.max(0.0005, sr(t)), t * H)); }
    const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), m.straw);
    body.rotation.x = Math.PI / 2; // +y → +z : calyx faces outward
    body.position.z = z0;
    g.add(body);
    const seedG = new THREE.SphereGeometry(0.0055, 6, 4);
    const rr = rng(Math.floor(r() * 1e9));
    for (let i = 0; i < 24; i++) {
      const t = 0.12 + rr() * 0.66;
      const a = rr() * Math.PI * 2;
      const rad = sr(t) + 0.001;
      const s = new THREE.Mesh(seedG, m.seed);
      s.position.set(Math.cos(a) * rad, Math.sin(a) * rad, z0 + t * H);
      s.scale.set(0.7, 0.7, 1.3); g.add(s);
    }
    const calyx = flat(starShape(0.062, 0.34, 6), m.calyx, 0.004, 0.003);
    calyx.position.z = z0 + H - 0.004; g.add(calyx);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.04, 8), m.calyx);
    stem.rotation.x = Math.PI / 2; stem.position.z = z0 + H + 0.018; g.add(stem);
    g.userData.tilt = 0.15;
  } else if (kind === 'heart') {
    const h = flat(heartShape(0.1), m.heart, 0.018, 0.01);
    h.position.z = 0.004; g.add(h);
    g.rotation.z = (r() - 0.5) * 0.8;
  } else if (kind === 'star') {
    const s = flat(starShape(0.06, 0.5), m.star, 0.016, 0.01);
    g.add(s); g.rotation.z = r() * Math.PI;
  } else if (kind === 'bow') {
    const loopG = new THREE.TorusGeometry(0.035, 0.014, 10, 24);
    const l1 = new THREE.Mesh(loopG, m.bow); l1.scale.set(1.25, 0.8, 0.8); l1.position.set(-0.04, 0, 0.012); l1.rotation.y = 0.25;
    const l2 = l1.clone(); l2.position.x = 0.04; l2.rotation.y = -0.25;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 10), m.bow); knot.position.z = 0.016;
    const tail = (sx) => {
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.022 * sx, -0.06); sh.lineTo(0.008 * sx, -0.052); sh.lineTo(-0.002 * sx, -0.066); sh.lineTo(-0.01 * sx, 0); sh.closePath();
      const t = flat(sh, m.bow, 0.004, 0.003); t.position.z = 0.006; return t;
    };
    g.add(l1, l2, knot, tail(1), tail(-1));
    g.rotation.z = (r() - 0.5) * 0.5;
  } else if (kind === 'leaf') {
    const l = flat(leafShape(0.13), m.leaf, 0.004, 0.003);
    g.add(l);
    const v = stroke([[0, -0.06], [0.004, 0], [0, 0.06]], 0.005, m.leafVein); v.position.z = 0.007; g.add(v);
    g.rotation.z = r() * Math.PI * 2;
  }
  return g;
}

// ─────────────────────────────────────────────────────────────
//  TREAT
// ─────────────────────────────────────────────────────────────
const _ray = new THREE.Raycaster();
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion();
const Z = new THREE.Vector3(0, 0, 1);

export class Treat {
  constructor(scene, sound) {
    this.scene = scene;
    this.sound = sound;
    this.holder = new THREE.Group();      // rotates by drag
    this.squash = new THREE.Group();      // spring squash
    this.holder.add(this.squash);
    this.content = new THREE.Group();
    this.squash.add(this.content);
    scene.add(this.holder);
    this.bodies = [];         // raycast targets
    this.faceRoots = [];      // {center, radius, scale, group}
    this.stickers = [];       // undo stack of groups
    this.anims = [];
    this.spring = { y: 1, v: 0 };
    this.rotY = 0; this.rotYTarget = 0; this.tiltX = 0; this.tiltTarget = 0;
    this.blinkT = 2.5;
    this.config = null;
    this.revealing = false;
    this.particles = null;
  }

  setPosition(v) { this.holder.position.copy(v); }

  clear() {
    this.content.traverse((o) => { if (o.geometry && !o.userData.keepGeo) o.geometry.dispose(); });
    this.content.clear();
    this.bodies = []; this.faceRoots = []; this.stickers = [];
  }

  build(cfg) {
    // cfg: {type, flavor, eyes, mouth, blush}
    const keepStickers = this.config && this.config.type === cfg.type;
    const saved = keepStickers ? this.stickers.slice() : [];
    saved.forEach((s) => s.parent && s.parent.remove(s));
    this.clear();
    this.config = { ...cfg };
    if (cfg.type === 'mochi') this.buildMochi(cfg); else this.buildDango(cfg);
    this.stickerRoot = new THREE.Group();
    this.content.add(this.stickerRoot);
    saved.forEach((s) => { this.stickerRoot.add(s); this.stickers.push(s); });
    this.buildFace(cfg);
  }

  buildMochi(cfg) {
    const fl = MOCHI_FLAVORS.find((f) => f.id === cfg.flavor) || MOCHI_FLAVORS[0];
    const pts = [[0, 0], [0.26, 0.0], [0.44, 0.018], [0.545, 0.075], [0.59, 0.165], [0.588, 0.27], [0.555, 0.375], [0.48, 0.475], [0.36, 0.555], [0.2, 0.605], [0.0, 0.622]]
      .map(([x, y]) => new THREE.Vector2(x, y));
    const curve = new THREE.SplineCurve(pts);
    const prof = curve.getPoints(48);
    prof[0].set(0, 0); prof[prof.length - 1].x = 0;
    const geo = new THREE.LatheGeometry(prof, 72);
    geo.computeVertexNormals();
    const body = new THREE.Mesh(geo, doughMaterial(fl.color, fl.sheen));
    body.castShadow = true; body.receiveShadow = true;
    body.position.y = 0.004;
    this.content.add(body);
    this.bodies.push(body);
    this.faceRoots.push({ center: new THREE.Vector3(0, 0.3, 0), radius: 0.59, scale: 1, front: new THREE.Vector3(0, 0.02, 1).normalize() });
    this.revealOrigin = new THREE.Vector3(0, 0.62, 0);
    this.dims = { w: 1.35, h: 0.85, cy: 0.33, cx: 0 };
  }

  buildDango(cfg) {
    const fl = DANGO_FLAVORS.find((f) => f.id === cfg.flavor) || DANGO_FLAVORS[0];
    const R = 0.27, y = R + 0.035;
    const skew = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 2.05, 12), mats().skewer);
    skew.rotation.z = Math.PI / 2; skew.position.set(0.2, y, 0); skew.castShadow = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.06, 12), mats().skewer);
    tip.rotation.z = Math.PI / 2; tip.position.set(-0.855, y, 0);
    this.content.add(skew, tip);
    const xs = [-0.52, 0, 0.52];
    xs.forEach((x, i) => {
      const geo = new THREE.SphereGeometry(R, 56, 40);
      const mat = doughMaterial(fl.balls[i], '#ffffff');
      if (fl.dust) { mat.sheenColor = new THREE.Color('#fff1cf'); mat.roughness = 0.85; }
      const ball = new THREE.Mesh(geo, mat);
      ball.position.set(x, y, 0);
      ball.scale.set(1, 0.95, 1);
      ball.castShadow = true; ball.receiveShadow = true;
      this.content.add(ball);
      this.bodies.push(ball);
      if (fl.glaze) {
        const gm = new THREE.MeshPhysicalMaterial({ color: fl.glaze, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.82 });
        const gl = new THREE.Mesh(new THREE.SphereGeometry(R * 1.035, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.4), gm);
        gl.position.copy(ball.position); gl.scale.copy(ball.scale);
        this.content.add(gl);
        // drips
        const dr = rng(i * 13 + 5);
        for (let k = 0; k < 4; k++) {
          const a = dr() * Math.PI * 2;
          const d = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), gm);
          const th = Math.PI * 0.4;
          d.position.set(x + Math.sin(th) * Math.cos(a) * R * 1.02, y + Math.cos(th) * R * 0.95 - 0.01, Math.sin(th) * Math.sin(a) * R * 1.02);
          d.scale.set(0.8, 1.4, 0.8);
          this.content.add(d);
        }
      }
      if (fl.cap) {
        const capGeo = new THREE.SphereGeometry(R * 1.06, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.36);
        const pos = capGeo.attributes.position;
        const nr = rng(i * 31 + 2);
        for (let k = 0; k < pos.count; k++) {
          _v.fromBufferAttribute(pos, k);
          const f = 1 + (nr() - 0.5) * 0.04;
          pos.setXYZ(k, _v.x * f, _v.y * f, _v.z * f);
        }
        capGeo.computeVertexNormals();
        const cap = new THREE.Mesh(capGeo, std(fl.cap, { roughness: 0.55 }));
        cap.position.copy(ball.position); cap.scale.copy(ball.scale); cap.castShadow = true;
        this.content.add(cap);
      }
      this.faceRoots.push({ center: ball.position.clone(), radius: R, scale: 0.56, front: new THREE.Vector3(0, -0.05, 1).normalize() });
    });
    this.revealOrigin = new THREE.Vector3(0, y + R, 0);
    this.dims = { w: 2.15, h: 0.8, cy: 0.3, cx: 0.18 };
  }

  // raycast from outside toward a root's center along a direction → surface point & normal (local to content)
  surfaceAt(root, yaw, pitch) {
    const dir = root.front.clone();
    dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
    dir.applyAxisAngle(side, -pitch);
    this.content.updateWorldMatrix(true, true);
    const cW = this.content.localToWorld(root.center.clone());
    const dW = dir.clone().transformDirection(this.content.matrixWorld);
    _ray.set(cW.clone().addScaledVector(dW, 3), dW.clone().negate());
    const hits = _ray.intersectObjects(this.bodies, false);
    if (!hits.length) return null;
    const h = hits[0];
    const p = this.content.worldToLocal(h.point.clone());
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
    const inv = new THREE.Quaternion(); this.content.getWorldQuaternion(inv); inv.invert();
    n.applyQuaternion(inv).normalize();
    return { p, n };
  }

  attach(obj, p, n, lift, scale = 1, spin = 0) {
    obj.position.copy(p).addScaledVector(n, lift);
    // orient +Z to normal while keeping "up" roughly upward
    const up = new THREE.Vector3(0, 1, 0);
    const x = new THREE.Vector3().crossVectors(up, n);
    if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
    x.normalize();
    const y = new THREE.Vector3().crossVectors(n, x).normalize();
    const mtx = new THREE.Matrix4().makeBasis(x, y, n);
    obj.quaternion.setFromRotationMatrix(mtx);
    if (spin) obj.rotateZ(spin);
    obj.scale.setScalar(scale);
  }

  buildFace(cfg) {
    if (this.faceGroup) this.content.remove(this.faceGroup);
    this.faceGroup = new THREE.Group();
    this.content.add(this.faceGroup);
    this.eyeMeshes = [];
    for (const root of this.faceRoots) {
      const s = root.scale;
      const toAng = (arcLen) => (arcLen * s) / root.radius;
      const put = (obj, ax, ay, lift = 0.004) => {
        const hit = this.surfaceAt(root, toAng(ax), toAng(ay));
        if (!hit) return;
        this.attach(obj, hit.p, hit.n, lift * s, s);
        this.faceGroup.add(obj);
      };
      const ey = 0.045, ex = 0.15;
      const L = eyePart(cfg.eyes, -1), R = eyePart(cfg.eyes, 1);
      put(L, -ex, ey); put(R, ex, ey);
      if (L.userData.blink) this.eyeMeshes.push(L);
      if (R.userData.blink) this.eyeMeshes.push(R);
      if (cfg.mouth !== 'none') put(mouthPart(cfg.mouth), 0, -0.055, 0.006);
      if (cfg.blush !== 'none') {
        put(blushPart(cfg.blush), -0.245, -0.035, 0.006);
        put(blushPart(cfg.blush), 0.245, -0.035, 0.006);
      }
    }
  }

  // tap → place topping. hit = raycaster intersection on a body
  placeTopping(kind, hit) {
    if (this.stickers.length >= 60) return false;
    const r = Math.random;
    const isDango = this.config.type === 'dango';
    const sc = isDango ? 0.68 : 1;
    this.content.updateWorldMatrix(true, true);
    const local = this.content.worldToLocal(hit.point.clone());
    const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const inv = new THREE.Quaternion(); this.content.getWorldQuaternion(inv); inv.invert();
    n.applyQuaternion(inv).normalize();
    const group = new THREE.Group();
    const m = mats();

    if (kind === 'sprinkles' || kind === 'sesame' || kind === 'gold') {
      const count = kind === 'gold' ? 5 : kind === 'sesame' ? 12 : 11;
      const t1 = new THREE.Vector3().crossVectors(n, Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize();
      const t2 = new THREE.Vector3().crossVectors(n, t1).normalize();
      const capG = new THREE.CapsuleGeometry(0.009, 0.03, 4, 8);
      const sesG = new THREE.SphereGeometry(0.012, 10, 6);
      for (let i = 0; i < count; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.13 * sc;
        const target = local.clone().addScaledVector(t1, Math.cos(a) * d).addScaledVector(t2, Math.sin(a) * d);
        // re-project to surface
        const tw = this.content.localToWorld(target.clone());
        const nw = n.clone().transformDirection(this.content.matrixWorld);
        _ray.set(tw.clone().addScaledVector(nw, 0.5), nw.clone().negate());
        const h = _ray.intersectObjects(this.bodies, false)[0];
        if (!h) continue;
        const p = this.content.worldToLocal(h.point.clone());
        const nn = h.face.normal.clone().transformDirection(h.object.matrixWorld).applyQuaternion(inv).normalize();
        let piece;
        if (kind === 'sprinkles') {
          piece = new THREE.Mesh(capG, m.sprinkles[Math.floor(r() * m.sprinkles.length)]);
          const wrap = new THREE.Group(); piece.rotation.z = Math.PI / 2; wrap.add(piece);
          this.attach(wrap, p, nn, 0.004, sc, r() * Math.PI);
          piece.castShadow = true; group.add(wrap);
        } else if (kind === 'sesame') {
          piece = new THREE.Mesh(sesG, r() < 0.5 ? m.sesW : m.sesB);
          piece.scale.set(0.55, 1, 0.35);
          const wrap = new THREE.Group(); wrap.add(piece);
          this.attach(wrap, p, nn, 0.003, sc, r() * Math.PI);
          group.add(wrap);
        } else {
          const sh = new THREE.Shape();
          const k = 5 + Math.floor(r() * 3);
          for (let j = 0; j < k; j++) {
            const aa = (j / k) * Math.PI * 2, rr = 0.016 + r() * 0.022;
            if (j === 0) sh.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr); else sh.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
          }
          piece = new THREE.Mesh(new THREE.ShapeGeometry(sh), m.gold);
          const wrap = new THREE.Group(); wrap.add(piece);
          this.attach(wrap, p, nn, 0.003, sc, r() * Math.PI);
          group.add(wrap);
        }
      }
      group.userData.popChildren = true;
    } else {
      const part = toppingPart(kind, r);
      part.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      const wrap = new THREE.Group(); wrap.add(part);
      this.attach(wrap, local, n, 0.002, sc, 0);
      group.add(wrap);
    }
    this.stickerRoot.add(group);
    this.stickers.push(group);
    // pop-in animation
    const targets = group.userData.popChildren ? group.children : [group];
    targets.forEach((o, i) => {
      const s0 = o.scale.x;
      o.scale.setScalar(0.0001);
      this.anims.push({ t: -i * 0.025, d: 0.38, fn: (k) => o.scale.setScalar(Math.max(0.0001, s0 * easeOutBack(k))) });
    });
    this.poke(0.07);
    return true;
  }

  randomHit() {
    const root = this.faceRoots[Math.floor(Math.random() * this.faceRoots.length)];
    if (!root) return null;
    const yaw = (Math.random() - 0.5) * 2.2;
    const pitch = this.config.type === 'mochi' ? 0.35 + Math.random() * 0.9 : 0.15 + Math.random() * 1.0;
    const dir = root.front.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
    dir.applyAxisAngle(side, -pitch);
    this.content.updateWorldMatrix(true, true);
    const cW = this.content.localToWorld(root.center.clone());
    const dW = dir.transformDirection(this.content.matrixWorld);
    _ray.set(cW.clone().addScaledVector(dW, 3), dW.clone().negate());
    return _ray.intersectObjects(this.bodies, false)[0] || null;
  }

  undo() {
    const s = this.stickers.pop();
    if (!s) return false;
    s.parent.remove(s);
    s.traverse((o) => o.geometry && o.geometry.dispose());
    this.poke(0.05);
    return true;
  }

  clearToppings() {
    while (this.stickers.length) this.undo();
  }

  poke(amount = 0.15) { this.spring.v -= amount * 10; }

  hitTest(raycaster) {
    const h = raycaster.intersectObjects(this.bodies, false);
    return h[0] || null;
  }

  spin(dx, dy) {
    this.rotYTarget += dx * 0.011;
    this.tiltTarget = Math.max(-0.35, Math.min(0.45, this.tiltTarget + dy * 0.006));
  }
  resetSpin() { this.rotYTarget = Math.round(this.rotYTarget / (Math.PI * 2)) * Math.PI * 2; this.tiltTarget = 0; }

  update(dt, t) {
    // spring squash (bottom-anchored)
    const sp = this.spring;
    const k = 120, c = 9;
    sp.v += (-(sp.y - 1) * k - sp.v * c) * dt;
    sp.y += sp.v * dt;
    const breathe = this.revealing ? 0 : Math.sin(t * 2.1) * 0.012;
    const sy = sp.y + breathe;
    const sxz = 1 / Math.sqrt(Math.max(0.3, sy));
    this.squash.scale.set(sxz, sy, sxz);

    this.rotY += (this.rotYTarget - this.rotY) * (1 - Math.exp(-dt * 10));
    this.tiltX += (this.tiltTarget - this.tiltX) * (1 - Math.exp(-dt * 10));
    this.holder.rotation.y = this.rotY;
    this.holder.rotation.x = this.tiltX;
    if (this.shakeZ !== undefined) this.holder.rotation.z = this.shakeZ;

    // blinking
    this.blinkT -= dt;
    if (this.blinkT < 0) {
      const eyes = this.eyeMeshes || [];
      eyes.forEach((e) => {
        const base = e.scale.y;
        this.anims.push({ t: 0, d: 0.16, fn: (k2) => { e.scale.y = base * (1 - 0.9 * Math.sin(Math.PI * k2)); } });
      });
      this.blinkT = 2.4 + Math.random() * 3.2;
    }

    // tween list
    for (let i = this.anims.length - 1; i >= 0; i--) {
      const a = this.anims[i];
      a.t += dt;
      if (a.t < 0) continue;
      const kk = Math.min(1, a.t / a.d);
      a.fn(kk);
      if (kk >= 1) { this.anims.splice(i, 1); a.done && a.done(); }
    }

    if (this.particles) this.updateParticles(dt);
    if (this.scroll && this.scroll.userData.update) this.scroll.userData.update(dt, t);
  }

  tween(d, fn, delay = 0) {
    return new Promise((res) => this.anims.push({ t: -delay, d, fn, done: res }));
  }

  // ── reveal ──────────────────────────────────────────────────
  makeScroll() {
    const m = mats();
    const g = new THREE.Group();
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 28), m.paper);
    roll.rotation.z = Math.PI / 2; roll.castShadow = true; g.add(roll);
    const ends = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.425, 16), m.paperEdge);
    ends.rotation.z = Math.PI / 2; g.add(ends);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.079, 0.079, 0.07, 28), m.ribbon);
    band.rotation.z = Math.PI / 2; g.add(band);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), m.ribbon);
    knot.position.set(0, 0.075, 0.02); g.add(knot);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTexture(), color: '#fff3c4', transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.setScalar(1.1); g.add(glow);
    g.userData.glow = glow;
    return g;
  }

  burst(origin, count = 90) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
    const vel = [];
    const palette = ['#ffd45c', '#ff9cb8', '#ffffff', '#b9e39e', '#ffc8d8'].map((c) => new THREE.Color(c));
    for (let i = 0; i < count; i++) {
      pos[i * 3] = origin.x; pos[i * 3 + 1] = origin.y; pos[i * 3 + 2] = origin.z;
      const a = Math.random() * Math.PI * 2, u = Math.random() * 0.9 + 0.1;
      const sp = 1.2 + Math.random() * 2.4;
      vel.push(new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - u * u) * sp, u * sp * 1.2, Math.sin(a) * Math.sqrt(1 - u * u) * sp));
      const c = palette[i % palette.length]; col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.12, map: sparkTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    const pts = new THREE.Points(geo, mat);
    this.scene.add(pts);
    if (this.particles) this.scene.remove(this.particles.pts);
    this.particles = { pts, vel, life: 0 };
  }

  updateParticles(dt) {
    const p = this.particles;
    p.life += dt;
    const a = p.pts.geometry.attributes.position;
    for (let i = 0; i < p.vel.length; i++) {
      const v = p.vel[i];
      v.y -= 2.2 * dt; v.multiplyScalar(1 - dt * 1.3);
      a.array[i * 3] += v.x * dt; a.array[i * 3 + 1] += v.y * dt; a.array[i * 3 + 2] += v.z * dt;
    }
    a.needsUpdate = true;
    p.pts.material.opacity = Math.max(0, 1 - p.life / 1.8);
    if (p.life > 1.9) { this.scene.remove(p.pts); p.pts.geometry.dispose(); this.particles = null; }
  }

  async reveal(sound) {
    this.revealing = true;
    this.resetSpin();
    // 1) wiggle
    sound && sound.shake();
    await this.tween(0.85, (k) => { this.shakeZ = Math.sin(k * Math.PI * 10) * 0.09 * (1 - k * 0.3); });
    this.shakeZ = 0;
    // 2) big squash
    sound && sound.squish();
    this.spring.v -= 6;
    await this.tween(0.18, () => {});
    // 3) scroll pops out
    const scroll = (this.scroll = this.makeScroll());
    const o = this.revealOrigin.clone();
    this.content.updateWorldMatrix(true, true);
    const ow = this.content.localToWorld(o.clone());
    scroll.position.copy(ow);
    scroll.scale.setScalar(0.01);
    this.scene.add(scroll);
    sound && sound.whoosh(true);
    sound && sound.fanfare(false);
    this.burst(ow.clone().add(new THREE.Vector3(0, 0.1, 0)), 110);
    this.spring.v += 7;
    await this.tween(0.75, (k) => {
      const e = easeOutBack(k);
      scroll.scale.setScalar(0.01 + e * 0.99);
      scroll.position.y = ow.y + 0.12 + e * 0.55;
      scroll.rotation.y = k * Math.PI * 2;
      scroll.rotation.z = Math.sin(k * Math.PI) * 0.3;
      scroll.userData.glow.material.opacity = k * 0.9;
    });
    scroll.userData.update = (dt, t) => { scroll.position.y += Math.sin(t * 3) * 0.0015; scroll.rotation.y += dt * 0.8; };
    await this.tween(0.5, () => {});
  }

  endReveal() {
    this.revealing = false;
    if (this.scroll) { this.scene.remove(this.scroll); this.scroll = null; }
  }
}
