import * as THREE from 'three';
import {
  canvasTexture, roundedBoxGeometry, mesh, std, woodTexture, plasterTexture, rng,
  petalShape, damp, FONT_JP, sparkTexture,
} from './util.js';

const GROUND_Y = -1.25;

export class Shop {
  constructor(canvas, { logoImage, lowPower = false } = {}) {
    this.lowPower = lowPower;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
    this.logoImage = logoImage;
    this.interactive = [];   // {object, onTap}
    this.updaters = [];

    this.rig = {
      pos: new THREE.Vector3(0, 2.2, 14), target: new THREE.Vector3(0, 1.6, 0), off: new THREE.Vector2(),
      gPos: new THREE.Vector3(0, 2.2, 14), gTarget: new THREE.Vector3(0, 1.6, 0), gOff: new THREE.Vector2(),
      speed: 2.6, sway: 0,
    };

    // close-up stall only — no surrounding scenery
    this.scene.background = new THREE.Color('#1c1630');
    this.scene.fog = new THREE.Fog('#1c1630', 9, 20);
    this.clouds = []; this.trees = [];
    this.buildLights();
    this.buildGround();
    this.buildShop();
    this.buildRoofAndSign();
    this.buildNoren();
    this.buildLanterns();
    this.buildCounterProps();
    this.buildInterior();
  }

  // ── environment ─────────────────────────────────────────────
  buildSky() {
    const sky = canvasTexture(4, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#120f33');
      gr.addColorStop(0.42, '#29235a');
      gr.addColorStop(0.7, '#5a3f78');
      gr.addColorStop(0.88, '#a6607e');
      gr.addColorStop(1, '#d98a8c');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    this.scene.background = sky;
    this.scene.fog = new THREE.Fog('#3a2c5c', 20, 62);

    // distant mountain (Fuji) + hills
    const fuji = new THREE.Group();
    const m1 = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 15, 9, 48, 1, true), std('#3e4479', { roughness: 1 }));
    m1.position.y = 4.5;
    // snow cap with a jagged lower edge
    const capGeo = new THREE.CylinderGeometry(1.46, 6.3, 3.15, 32, 1, false);
    const cp = capGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      if (cp.getY(i) < 0 && Math.hypot(cp.getX(i), cp.getZ(i)) > 3) {
        const a = Math.atan2(cp.getZ(i), cp.getX(i));
        const k = Math.round((a / (Math.PI * 2)) * 32);
        if (k % 2) { const f = 0.86; cp.setXYZ(i, cp.getX(i) * f, cp.getY(i) + 0.42, cp.getZ(i) * f); }
      }
    }
    capGeo.computeVertexNormals();
    const cap = new THREE.Mesh(capGeo, std('#c9d0f2', { roughness: 1, emissive: '#7c86c8', emissiveIntensity: 0.35 }));
    cap.position.y = 5.9 + 1.575;
    fuji.add(m1, cap);
    fuji.position.set(-6, GROUND_Y - 0.5, -46);
    this.scene.add(fuji);

    const hillMat = std('#2c3f4f', { roughness: 1 });
    const hillMat2 = std('#33485a', { roughness: 1 });
    [[-22, -32, 14], [18, -34, 16], [2, -38, 12], [-34, -24, 10], [32, -26, 11]].forEach(([x, z, s], i) => {
      const h = new THREE.Mesh(new THREE.SphereGeometry(s, 32, 16), i % 2 ? hillMat : hillMat2);
      h.scale.set(1.6, 0.42, 1); h.position.set(x, GROUND_Y - s * 0.12, z); this.scene.add(h);
    });

    // stars twinkle
    if (this.stars) { this.stars[0].material.opacity = 0.65 + Math.sin(t * 1.7) * 0.3; this.stars[1].material.opacity = 0.65 + Math.sin(t * 1.3 + 2) * 0.3; }
    // clouds
    this.clouds = [];
    const cm = new THREE.MeshStandardMaterial({ color: '#4c3f78', roughness: 1, emissive: '#6a5a9e', emissiveIntensity: 0.35, fog: false });
    const cr = rng(42);
    for (let i = 0; i < 5; i++) {
      const c = new THREE.Group();
      const n = 4 + Math.floor(cr() * 3);
      for (let k = 0; k < n; k++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), cm);
        const sz = 0.9 + cr() * 1.0;
        s.scale.set(sz * 1.3, sz, sz);
        s.position.set((k - n / 2) * 1.2 + cr() * 0.5, cr() * 0.6, cr() * 0.4);
        c.add(s);
      }
      c.position.set(-30 + i * 10 + cr() * 4, 9 + cr() * 6, -30 - cr() * 8);
      c.userData.speed = 0.25 + cr() * 0.3;
      this.scene.add(c); this.clouds.push(c);
    }
  }

  buildStars() {
    const N = 520, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const r = rng(99);
    for (let i = 0; i < N; i++) {
      const a = r() * Math.PI * 2, el = 0.08 + Math.pow(r(), 0.7) * 1.35;
      const R = 55;
      pos[i * 3] = Math.cos(a) * Math.cos(el) * R;
      pos[i * 3 + 1] = Math.sin(el) * R;
      pos[i * 3 + 2] = -Math.abs(Math.sin(a) * Math.cos(el) * R) - 8;
      const c = new THREE.Color().setHSL(0.12 + r() * 0.6, 0.5, 0.82 + r() * 0.18);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.stars = [];
    [0, 1].forEach((k) => {
      const g2 = geo.clone();
      g2.setDrawRange(k * N / 2, N / 2);
      const m = new THREE.PointsMaterial({ size: k ? 0.55 : 0.38, map: sparkTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      const p = new THREE.Points(g2, m);
      this.scene.add(p); this.stars.push(p);
    });
    // moon
    const moon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 32, 20), new THREE.MeshBasicMaterial({ color: '#fff4d6', fog: false }));
    moon.position.set(15, 19, -44);
    this.scene.add(moon);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTexture(), color: '#ffe9c4', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    halo.scale.setScalar(16); halo.position.copy(moon.position); this.scene.add(halo);
  }

  buildLights() {
    const hemi = new THREE.HemisphereLight('#8d8fd8', '#3b2a3e', 0.75);
    this.scene.add(hemi);
    const sun = (this.sun = new THREE.DirectionalLight('#aeb8ff', 0.85));
    sun.position.set(9, 14, 6);
    sun.castShadow = true;
    const sz = this.lowPower ? 1024 : 2048;
    sun.shadow.mapSize.set(sz, sz);
    const sc = sun.shadow.camera;
    sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -6; sc.near = 1; sc.far = 40;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 4;
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight('#ffcfae', 0.55);
    fill.position.set(-4, 3, 9);
    this.scene.add(fill);
    const inside = new THREE.PointLight('#ffb26b', 11, 8, 1.5);
    inside.position.set(0, 2.1, -1.0);
    this.scene.add(inside);
    // warm work light on the counter (the treat must read clearly at night)
    const spot = new THREE.SpotLight('#ffe6c8', 26, 9, 0.62, 0.75, 1.4);
    spot.position.set(0, 2.75, 1.9);
    spot.target.position.set(0, 0.1, 0.05);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.bias = -0.0005; spot.shadow.normalBias = 0.02;
    this.scene.add(spot, spot.target);
    // lantern glow
    [-2.15, 2.15].forEach((x) => {
      const l = new THREE.PointLight('#ff9b78', 4.5, 4.5, 1.6);
      l.position.set(x, 1.95, 1.15);
      this.scene.add(l);
    });
  }

  buildGround() {
    const tex = canvasTexture(1024, 1024, (g, w, h) => {
      g.fillStyle = '#f1e6d6'; g.fillRect(0, 0, w, h);
      const r = rng(5);
      for (let i = 0; i < 4000; i++) {
        g.fillStyle = `rgba(150,120,95,${r() * 0.06})`;
        g.fillRect(r() * w, r() * h, 2, 2);
      }
    }, { repeat: [6, 6] });
    const ground = mesh(new THREE.CircleGeometry(60, 64), std('#4a3a52', { map: tex, roughness: 1 }), { cast: false });
    ground.rotation.x = -Math.PI / 2; ground.position.y = GROUND_Y;
    this.scene.add(ground);
    // grass ring
  }

  // ── shop building ───────────────────────────────────────────
  buildShop() {
    const wood = woodTexture();
    const darkWood = std('#8a5a3c', { map: wood, roughness: 0.7 });
    const midWood = std('#c48a5a', { map: wood, roughness: 0.65 });
    const lightWood = std('#e7bf8f', { map: wood, roughness: 0.6 });
    const plaster = std('#fff3e6', { map: plasterTexture(), roughness: 0.95 });
    const planks = canvasTexture(512, 512, (g, w, h) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
      const r = rng(31);
      const n = 8, bw = w / n;
      for (let i = 0; i < n; i++) {
        const shade = 0.88 + r() * 0.12;
        const c = Math.round(255 * shade);
        g.fillStyle = `rgb(${c},${Math.round(c * 0.97)},${Math.round(c * 0.94)})`;
        g.fillRect(i * bw, 0, bw, h);
        for (let k = 0; k < 14; k++) {
          const x = i * bw + r() * bw;
          g.strokeStyle = `rgba(90,50,20,${0.05 + r() * 0.08})`; g.lineWidth = 1 + r() * 2;
          g.beginPath(); g.moveTo(x, 0);
          for (let y = 0; y <= h; y += 32) g.lineTo(x + Math.sin(y * 0.015 + k) * 3, y);
          g.stroke();
        }
        g.fillStyle = 'rgba(60,30,10,0.55)'; g.fillRect(i * bw, 0, 3, h);
        g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(i * bw + 3, 0, 2, h);
      }
    }, { repeat: [1, 1] });
    const woodWall = std('#b37a4c', { map: planks, roughness: 0.8 });
    this.mat = { darkWood, midWood, lightWood, plaster };
    const S = this.scene;

    // stone base + deck
    const base = mesh(roundedBoxGeometry(6.4, 0.3, 3.9, 0.06), std('#cfc4b6', { roughness: 0.95 }));
    base.position.set(0, GROUND_Y + 0.13, -0.55); S.add(base);
    const deck = mesh(new THREE.BoxGeometry(5.3, 0.04, 3.0), lightWood);
    deck.position.set(0, -0.98, -0.75); S.add(deck);

    // counter
    const counter = mesh(roundedBoxGeometry(4.55, 1.0, 0.92, 0.04), midWood);
    counter.position.set(0, -0.5, 0.02); S.add(counter);
    // vertical slats on counter front
    for (let i = 0; i < 15; i++) {
      const slat = mesh(new THREE.BoxGeometry(0.05, 0.86, 0.03), darkWood, { cast: false });
      slat.position.set(-2.1 + i * 0.3, -0.52, 0.49); S.add(slat);
    }
    const top = mesh(roundedBoxGeometry(4.8, 0.09, 1.16, 0.035), lightWood);
    top.position.set(0, 0.015, 0.05); S.add(top);
    // little cloth runner on counter (green, logo color)
    const runner = mesh(new THREE.BoxGeometry(4.2, 0.012, 0.28), std('#4f8a46', { roughness: 0.9 }), { cast: false });
    runner.position.set(0, 0.066, 0.42); S.add(runner);
    const runnerEdge = mesh(new THREE.BoxGeometry(4.2, 0.18, 0.012), std('#4f8a46', { roughness: 0.9 }), { cast: false });
    runnerEdge.position.set(0, -0.02, 0.56); S.add(runnerEdge);
    // runner pattern dots
    for (let i = 0; i < 14; i++) {
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.03, 12), std('#ffffff', { roughness: 0.9 }));
      d.position.set(-1.95 + i * 0.3, -0.02, 0.567); S.add(d);
    }

    // posts
    const postG = new THREE.BoxGeometry(0.2, 3.95, 0.2);
    [[-2.6, 0.62], [2.6, 0.62], [-2.6, -2.25], [2.6, -2.25]].forEach(([x, z]) => {
      const p = mesh(postG, darkWood); p.position.set(x, 0.75, z); S.add(p);
    });
    // walls
    const back = mesh(new THREE.BoxGeometry(5.2, 3.9, 0.12), woodWall);
    back.position.set(0, 0.75, -2.3); S.add(back);
    [-2.62, 2.62].forEach((x) => {
      const w = mesh(new THREE.BoxGeometry(0.12, 3.9, 2.85), woodWall);
      w.position.set(x, 0.75, -0.82); S.add(w);
      const low = mesh(new THREE.BoxGeometry(0.14, 1.2, 2.85), midWood);
      low.position.set(x, -0.4, -0.82); S.add(low);
      // round window (丸窓)
      const ring = mesh(new THREE.TorusGeometry(0.42, 0.05, 10, 40), darkWood);
      ring.rotation.y = Math.PI / 2; ring.position.set(x + Math.sign(x) * 0.07, 1.35, -0.9); S.add(ring);
      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), std('#fff7d9', { emissive: '#ffd9a0', emissiveIntensity: 0.6, roughness: 1 }));
      glass.rotation.y = Math.sign(x) * Math.PI / 2; glass.position.set(x + Math.sign(x) * 0.065, 1.35, -0.9); S.add(glass);
      for (let k = -1; k <= 1; k++) {
        const bar = mesh(new THREE.BoxGeometry(0.02, 0.82, 0.03), darkWood, { cast: false });
        bar.position.set(x + Math.sign(x) * 0.075, 1.35, -0.9 + k * 0.2); S.add(bar);
      }
    });
    const ceil = mesh(new THREE.BoxGeometry(5.3, 0.1, 3.0), lightWood);
    ceil.position.set(0, 2.72, -0.82); S.add(ceil);
    // front beam
    const beam = mesh(new THREE.BoxGeometry(5.6, 0.26, 0.24), darkWood);
    beam.position.set(0, 2.7, 0.64); S.add(beam);
    const beam2 = mesh(new THREE.BoxGeometry(5.6, 0.1, 0.18), midWood);
    beam2.position.set(0, 2.52, 0.66); S.add(beam2);
  }

  buildRoofAndSign() {
    const S = this.scene;
    const roof = new THREE.Group();
    const angle = Math.atan2(1.15, 4.2);
    roof.position.set(0, 3.37, -0.5);
    roof.rotation.x = angle;
    S.add(roof);
    const tileMat = std('#7d8fbe', { roughness: 0.55 });
    const tileMat2 = std('#90a1cc', { roughness: 0.55 });
    const slab = mesh(new THREE.BoxGeometry(6.5, 0.16, 4.45), std('#6b7aa6', { roughness: 0.7 }));
    roof.add(slab);
    const n = 24;
    const tileG = new THREE.CylinderGeometry(0.13, 0.13, 4.45, 14, 1, false, 0, Math.PI);
    for (let i = 0; i < n; i++) {
      const t = mesh(tileG, i % 2 ? tileMat : tileMat2, { cast: false });
      t.rotation.set(0, Math.PI / 2, Math.PI / 2, 'YXZ');
      t.position.set(-3.1 + (i * 6.2) / (n - 1), 0.08, 0);
      roof.add(t);
      const end = mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.06, 16), std('#5d6c98', { roughness: 0.5 }), { cast: false });
      end.rotation.x = Math.PI / 2; end.position.set(t.position.x, 0.1, 2.24);
      roof.add(end);
    }
    const ridge = mesh(new THREE.CylinderGeometry(0.17, 0.17, 6.6, 16), std('#5d6c98', { roughness: 0.5 }));
    ridge.rotation.z = Math.PI / 2; ridge.position.set(0, 0.22, -2.15);
    roof.add(ridge);
    // eave fascia
    const fascia = mesh(new THREE.BoxGeometry(6.6, 0.18, 0.1), this.mat.darkWood);
    fascia.position.set(0, -0.05, 2.25); roof.add(fascia);

    // ── kanban sign with the logo ──
    const sign = new THREE.Group();
    sign.position.set(0, 4.25, 0.55);
    S.add(sign);
    const frame = mesh(roundedBoxGeometry(2.95, 2.55, 0.14, 0.12), this.mat.darkWood);
    sign.add(frame);
    const board = mesh(roundedBoxGeometry(2.72, 2.32, 0.1, 0.1), std('#fff7ec', { roughness: 0.85 }));
    board.position.z = 0.04; sign.add(board);
    if (this.logoImage) {
      const tex = new THREE.Texture(this.logoImage);
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true;
      const ar = this.logoImage.width / this.logoImage.height;
      const h = 2.1, w = Math.min(2.55, h * ar);
      const logo = new THREE.Mesh(new THREE.PlaneGeometry(w, w / ar), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, alphaTest: 0.02 }));
      logo.position.z = 0.1;
      sign.add(logo);
    }
    // little sakura sprigs on sign corners
    const pm = std('#ffb9cc', { roughness: 0.6, side: THREE.DoubleSide });
    const fl = new THREE.ShapeGeometry(petalShape(0.16));
    [[-1.35, 1.12], [1.38, -1.1]].forEach(([x, y], j) => {
      for (let i = 0; i < 5; i++) {
        const p = new THREE.Mesh(fl, pm);
        const a = (i / 5) * Math.PI * 2 + j;
        p.position.set(x + Math.cos(a) * 0.07, y + Math.sin(a) * 0.07, 0.13);
        p.rotation.z = a - Math.PI / 2;
        sign.add(p);
      }
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), std('#ffd45e'));
      c.position.set(x, y, 0.14); sign.add(c);
    });
    // supports
    [-0.95, 0.95].forEach((x) => {
      const leg = mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), this.mat.darkWood);
      leg.position.set(x, -1.45, -0.1); sign.add(leg);
    });
    this.sign = sign;
  }

  buildNoren() {
    // rod
    const rod = mesh(new THREE.CylinderGeometry(0.035, 0.035, 4.1, 12), std('#7a5a3a', { roughness: 0.5 }));
    rod.rotation.z = Math.PI / 2; rod.position.set(0, 2.46, 0.8);
    this.scene.add(rod);
    const chars = ['も', 'ち', 'や'];
    this.noren = [];
    const W = 1.24, H = 1.05;
    chars.forEach((ch, i) => {
      const tex = canvasTexture(512, 440, (g, w, h) => {
        g.fillStyle = '#3f7b39'; g.fillRect(0, 0, w, h);
        // fabric weave
        for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(0,0,0,${0.025 + (y % 6 ? 0 : 0.02)})`; g.fillRect(0, y, w, 1); }
        for (let x = 0; x < w; x += 3) { g.fillStyle = 'rgba(255,255,255,0.018)'; g.fillRect(x, 0, 1, h); }
        // top hem + loops
        g.fillStyle = '#2f5f2b'; g.fillRect(0, 0, w, 42);
        // seigaiha waves at bottom
        g.save(); g.beginPath(); g.rect(0, h - 120, w, 120); g.clip();
        g.fillStyle = '#4b8c44'; g.fillRect(0, h - 120, w, 120);
        g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 3.5;
        for (let row = 0; row < 5; row++) {
          for (let col = -1; col < 10; col++) {
            const cx = col * 64 + (row % 2) * 32, cy = h - 120 + row * 26 + 10;
            for (let k = 3; k >= 1; k--) {
              g.beginPath(); g.arc(cx, cy + 24, k * 10.5, Math.PI, 0); g.fillStyle = '#4b8c44'; g.fill(); g.stroke();
            }
          }
        }
        g.restore();
        g.fillStyle = '#ffffff'; g.fillRect(0, h - 124, w, 5);
        // emblem
        g.beginPath(); g.arc(w / 2, 205, 118, 0, Math.PI * 2); g.fillStyle = '#fffaf2'; g.fill();
        g.lineWidth = 8; g.strokeStyle = '#ffd6e0'; g.stroke();
        g.fillStyle = '#3f7b39';
        g.font = `170px ${FONT_JP}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(ch, w / 2, 212);
        // tiny sakura
        g.fillStyle = '#ffb9cc';
        const fx = i === 1 ? w - 70 : 70;
        for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.beginPath(); g.ellipse(fx + Math.cos(a) * 14, 330 + Math.sin(a) * 14, 12, 8, a, 0, Math.PI * 2); g.fill(); }
      });
      const geo = new THREE.PlaneGeometry(W, H, 14, 18);
      geo.translate(0, -H / 2, 0);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, side: THREE.DoubleSide });
      const m = mesh(geo, mat, { cast: false });
      m.position.set((i - 1) * (W + 0.05), 2.47, 0.84);
      this.scene.add(m);
      m.userData.base = Float32Array.from(geo.attributes.position.array);
      m.userData.phase = i * 1.7;
      this.noren.push(m);
      this.interactive.push({ object: m, onTap: () => { this.gust = 1; this.onProp && this.onProp('noren'); } });
    });
    this.gust = 0;
  }

  buildLanterns() {
    this.lanterns = [];
    const words = ['だんご', 'もち'];
    [-2.15, 2.15].forEach((x, i) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 2.55, 1.02);
      this.scene.add(pivot);
      const string = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6), std('#3a2a22'));
      string.position.y = -0.11; pivot.add(string);
      const tex = canvasTexture(512, 256, (g, w, h) => {
        g.fillStyle = '#ff8fa0'; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(255,255,255,0.12)';
        for (let y = 0; y < h; y += 18) g.fillRect(0, y, w, 3);
        g.fillStyle = '#8a1f33';
        g.font = `${i === 0 ? 46 : 56}px ${FONT_JP}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const word = words[i];
        const step = i === 0 ? 50 : 62;
        [...word].forEach((c, k) => g.fillText(c, w * 0.5, h / 2 + (k - (word.length - 1) / 2) * step));
      });
      const prof = [];
      for (let k = 0; k <= 20; k++) {
        const t = k / 20;
        const rr = 0.12 + Math.sin(Math.PI * t) * 0.17 + (k % 2 ? 0.006 : 0);
        prof.push(new THREE.Vector2(rr, -t * 0.6));
      }
      const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), new THREE.MeshStandardMaterial({
        map: tex, emissive: '#ff8a8c', emissiveMap: tex, emissiveIntensity: 1.5, roughness: 0.7, side: THREE.DoubleSide,
      }));
      body.rotation.y = Math.PI; body.position.y = -0.24;
      body.castShadow = true;
      pivot.add(body);
      const capMat = std('#2f2626', { roughness: 0.5 });
      const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 20), capMat); c1.position.y = -0.24; pivot.add(c1);
      const c2 = c1.clone(); c2.position.y = -0.84; pivot.add(c2);
      const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 10), std('#e2a93b')); tassel.position.y = -0.95; tassel.rotation.x = Math.PI; pivot.add(tassel);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTexture(), color: '#ffb08a', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
      glow.scale.setScalar(1.8); glow.position.y = -0.54; pivot.add(glow);
      pivot.userData = { swing: 0, vel: 0, phase: i * 2.1 };
      this.lanterns.push(pivot);
      this.interactive.push({ object: body, onTap: () => { pivot.userData.vel += 2.4 * (i ? -1 : 1); this.onProp && this.onProp('lantern'); } });
    });

  }

  buildCounterProps() {
    const S = this.scene;
    const Y = 0.06;
    // plate + kaishi paper (treat sits here at origin)
    const plateProf = [[0, 0], [0.62, 0], [0.7, 0.012], [0.82, 0.05], [0.86, 0.065], [0.84, 0.075], [0.72, 0.04], [0.6, 0.025], [0, 0.025]].map(([x, y]) => new THREE.Vector2(x, y));
    const plate = mesh(new THREE.LatheGeometry(plateProf, 64), new THREE.MeshPhysicalMaterial({ color: '#fbfaf7', roughness: 0.22, clearcoat: 0.6 }));
    plate.position.set(0, Y, 0.05); S.add(plate);
    const rim = mesh(new THREE.TorusGeometry(0.835, 0.012, 8, 80), std('#5b7fc6', { roughness: 0.3 }), { cast: false });
    rim.rotation.x = Math.PI / 2; rim.position.set(0, Y + 0.072, 0.05); S.add(rim);
    const paper = mesh(new THREE.BoxGeometry(1.0, 0.006, 1.0), std('#fffdf8', { roughness: 0.95 }), { cast: false });
    paper.rotation.y = 0.42; paper.position.set(0.02, Y + 0.03, 0.06); S.add(paper);
    const paper2 = mesh(new THREE.BoxGeometry(0.98, 0.006, 0.98), std('#ffd6e0', { roughness: 0.95 }), { cast: false });
    paper2.rotation.y = 0.1; paper2.position.set(0.02, Y + 0.026, 0.06); S.add(paper2);
    this.treatAnchor = new THREE.Vector3(0, Y + 0.035, 0.06);

    // glass showcases full of mochi (ショーケース)
    this.buildShowcase(-1.64, Y, 1.36, 0);
    this.buildShowcase(1.64, Y, 1.36, 1);

    // maneki-neko
    const cat = new THREE.Group();
    cat.position.set(-1.95, Y + 0.7, 0.02);
    cat.rotation.y = 0.3;
    cat.scale.setScalar(0.72);
    S.add(cat);
    const white = new THREE.MeshPhysicalMaterial({ color: '#fffdf8', roughness: 0.35, clearcoat: 0.6 });
    const body = mesh(new THREE.SphereGeometry(0.2, 28, 20), white); body.scale.set(1, 1.15, 0.9); body.position.y = 0.22; cat.add(body);
    const head = mesh(new THREE.SphereGeometry(0.19, 28, 20), white); head.scale.set(1.12, 0.95, 0.95); head.position.y = 0.55; cat.add(head);
    const earG = new THREE.ConeGeometry(0.065, 0.11, 14);
    [-1, 1].forEach((s) => {
      const e = mesh(earG, white); e.position.set(s * 0.12, 0.72, 0); e.rotation.z = -s * 0.35; cat.add(e);
      const ei = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 12), std('#ffb3c5')); ei.position.set(s * 0.118, 0.71, 0.028); ei.rotation.z = -s * 0.35; cat.add(ei);
      const eye = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 16, Math.PI), std('#2d1d22'));
      eye.position.set(s * 0.075, 0.56, 0.175); cat.add(eye);
      const bl = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), new THREE.MeshBasicMaterial({ color: '#ff9fb5', transparent: true, opacity: 0.6 }));
      bl.position.set(s * 0.12, 0.52, 0.168); bl.rotation.y = s * 0.45; cat.add(bl);
    });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), std('#ff8fa3')); nose.position.set(0, 0.53, 0.185); cat.add(nose);
    const collar = mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 28), std('#e5484d')); collar.rotation.x = Math.PI / 2; collar.position.y = 0.41; cat.add(collar);
    const bellC = mesh(new THREE.SphereGeometry(0.04, 14, 10), new THREE.MeshStandardMaterial({ color: '#f7c948', metalness: 0.9, roughness: 0.25 })); bellC.position.set(0, 0.37, 0.14); cat.add(bellC);
    const coin = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 24), new THREE.MeshStandardMaterial({ color: '#f7c948', metalness: 0.9, roughness: 0.3 }));
    coin.rotation.x = Math.PI / 2; coin.scale.set(0.75, 1, 1.15); coin.position.set(0.04, 0.22, 0.19); cat.add(coin);
    const paw = new THREE.Group(); paw.position.set(-0.17, 0.42, 0.02); cat.add(paw);
    const arm = mesh(new THREE.CapsuleGeometry(0.045, 0.14, 6, 12), white); arm.position.y = 0.09; paw.add(arm);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), std('#ffb3c5')); pad.position.set(0, 0.17, 0.04); paw.add(pad);
    this.catPaw = paw;
    this.catWave = 0;
    this.interactive.push({ object: head, onTap: () => { this.catWave = 1.6; this.onProp && this.onProp('cat'); } });
    this.interactive.push({ object: body, onTap: () => { this.catWave = 1.6; this.onProp && this.onProp('cat'); } });

    // menu stand
    const stand = new THREE.Group(); stand.position.set(1.95, Y + 0.7, 0.08); stand.rotation.y = -0.3; S.add(stand);
    const tex = canvasTexture(256, 340, (g, w, h) => {
      g.fillStyle = '#3a3330'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#c89b6d'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
      g.fillStyle = '#fff6ea'; g.font = `44px ${FONT_JP}`; g.textAlign = 'center';
      g.fillText('本日の', w / 2, 80); g.fillText('おすすめ', w / 2, 132);
      g.fillStyle = '#ffb3c7'; g.font = `38px ${FONT_JP}`; g.fillText('おみくじ', w / 2, 210);
      g.fillText('もち', w / 2, 256);
      g.fillStyle = '#b9e39e'; g.beginPath(); g.arc(w / 2, 300, 14, 0, Math.PI * 2); g.fill();
    });
    const board = mesh(new THREE.BoxGeometry(0.3, 0.4, 0.02), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    board.position.y = 0.21; board.rotation.x = -0.12; stand.add(board);
  }

  buildShowcase(x, Y, w, seed) {
    const g = new THREE.Group();
    g.position.set(x, Y, 0.02);
    this.scene.add(g);
    const D = 0.82, H = 0.62;
    const frameMat = this.mat.darkWood;
    const base = mesh(roundedBoxGeometry(w, 0.08, D, 0.02), frameMat); base.position.y = 0.04; g.add(base);
    const lid = mesh(roundedBoxGeometry(w + 0.02, 0.05, D + 0.02, 0.015), frameMat); lid.position.y = H + 0.025; g.add(lid);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const p = mesh(new THREE.BoxGeometry(0.035, H - 0.08, 0.035), frameMat);
      p.position.set(sx * (w / 2 - 0.02), H / 2 + 0.04, sz * (D / 2 - 0.02)); g.add(p);
    });
    // lit back panel + floor
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, H - 0.1), new THREE.MeshStandardMaterial({ color: '#fff3e2', emissive: '#ffe2bd', emissiveIntensity: 0.55, roughness: 1 }));
    back.position.set(0, H / 2 + 0.04, -D / 2 + 0.03); g.add(back);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, D - 0.06), new THREE.MeshStandardMaterial({ color: '#fff6ea', emissive: '#ffe9cf', emissiveIntensity: 0.3, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.081; g.add(floor);
    // step riser for the back row
    const riser = mesh(new THREE.BoxGeometry(w - 0.08, 0.16, 0.3), std('#f6e6d0', { roughness: 0.9 }), { cast: false });
    riser.position.set(0, 0.16, -0.2); g.add(riser);
    // strip light under the lid
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.015, 0.04), new THREE.MeshBasicMaterial({ color: '#fff4dc' }));
    strip.position.set(0, H - 0.01, 0.25); g.add(strip);

    const r = rng(seed * 17 + 3);
    const mochiCols = ['#a9cf8c', '#f9c3d2', '#fff6ea', '#c8a5de', '#f8dd86', '#ffacbc', '#9a96a0'];
    const doughs = mochiCols.map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.62, sheen: 1, sheenColor: new THREE.Color('#ffffff') }));
    const paperMat = std('#ffffff', { roughness: 0.95 });
    const tagMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.2 });
    const n = 4;
    const sx = (w - 0.2) / n;
    // front row: mochi on paper
    for (let i = 0; i < n; i++) {
      const px = -w / 2 + 0.1 + sx * (i + 0.5);
      const paper = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.004, 0.2), paperMat);
      paper.position.set(px, 0.085, 0.16); paper.rotation.y = 0.4; g.add(paper);
      const m = mesh(new THREE.SphereGeometry(0.1, 24, 16), doughs[Math.floor(r() * doughs.length)]);
      m.scale.set(1, 0.72, 1); m.position.set(px, 0.15, 0.16); g.add(m);
      if (r() < 0.35) {
        const st = mesh(new THREE.SphereGeometry(0.034, 12, 10), std('#ff4f64', { roughness: 0.35 }));
        st.scale.y = 1.2; st.position.set(px, 0.23, 0.16); g.add(st);
      } else if (r() < 0.5) {
        const fl = new THREE.Mesh(new THREE.CircleGeometry(0.03, 5), std('#ffb3c7'));
        fl.rotation.x = -Math.PI / 2; fl.position.set(px, 0.223, 0.16); g.add(fl);
      }
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.04), tagMat);
      tag.position.set(px, 0.11, 0.33); tag.rotation.x = -0.5; g.add(tag);
    }
    // back row: dango sticks
    const dCols = [['#f9b7c9', '#fff6ea', '#a9cf8c'], ['#f5e3c6', '#f5e3c6', '#f5e3c6'], ['#a9cf8c', '#a9cf8c', '#a9cf8c'], ['#f9c3d2', '#f9c3d2', '#f9c3d2']];
    const skMat = std('#e8cf9c');
    const ballG = new THREE.SphereGeometry(0.052, 16, 12);
    for (let i = 0; i < n; i++) {
      const px = -w / 2 + 0.1 + sx * (i + 0.5);
      const cols = dCols[(i + seed) % dCols.length];
      const grp = new THREE.Group(); grp.position.set(px, 0.3, -0.2); grp.rotation.y = 0.15; g.add(grp);
      const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.36, 6), skMat); sk.rotation.z = Math.PI / 2; grp.add(sk);
      cols.forEach((c, k) => {
        const b = mesh(ballG, new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.6, sheen: 1 }));
        b.position.x = -0.1 + k * 0.095; grp.add(b);
      });
    }
    // glass
    const glassMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false });
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, H - 0.08, D - 0.04), glassMat);
    glass.position.y = H / 2 + 0.04; glass.renderOrder = 5; g.add(glass);
    // diagonal glint on the front glass
    const glint = new THREE.Mesh(new THREE.PlaneGeometry(0.06, H * 0.9), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.18, depthWrite: false }));
    glint.position.set(-w * 0.25, H / 2 + 0.04, D / 2 - 0.01); glint.rotation.z = -0.5; glint.renderOrder = 6; g.add(glint);
    const glint2 = glint.clone(); glint2.scale.x = 0.4; glint2.position.x = -w * 0.25 + 0.09; g.add(glint2);
    this.interactive.push({ object: glass, onTap: () => { this.onProp && this.onProp('case'); } });
  }

  buildInterior() {
    const S = this.scene;
    // shelves
    [0.95, 1.65].forEach((y) => {
      const sh = mesh(new THREE.BoxGeometry(3.6, 0.06, 0.4), this.mat.midWood);
      sh.position.set(0, y, -2.05); S.add(sh);
    });
    const jarGlass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.35, clearcoat: 1, depthWrite: false });
    const fills = ['#ffb3c7', '#b9e39e', '#fff3c4', '#c9b3ef', '#ffd29e', '#a9dcf5'];
    const jr = rng(21);
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 7; i++) {
        if (jr() < 0.2) continue;
        const x = -1.6 + i * 0.53 + (jr() - 0.5) * 0.1, y = row ? 1.68 : 0.98;
        const kind = jr();
        if (kind < 0.55) {
          const h = 0.22 + jr() * 0.14;
          const j = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, h, 20), jarGlass); j.position.set(x, y + h / 2, -2.02); S.add(j);
          const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, h * 0.7, 20), std(fills[Math.floor(jr() * fills.length)], { roughness: 0.6 }));
          fill.position.set(x, y + h * 0.35 + 0.01, -2.02); S.add(fill);
          const lid = mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.04, 20), this.mat.darkWood); lid.position.set(x, y + h + 0.02, -2.02); S.add(lid);
        } else if (kind < 0.8) {
          const b = mesh(roundedBoxGeometry(0.32, 0.18, 0.24, 0.02), std(fills[Math.floor(jr() * fills.length)], { roughness: 0.8 }));
          b.position.set(x, y + 0.12, -2.02); S.add(b);
          const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.185, 0.245), std('#ffffff')); band.position.copy(b.position); S.add(band);
        } else {
          const pot = mesh(new THREE.SphereGeometry(0.12, 20, 14), std('#7aa6c2', { roughness: 0.3 }));
          pot.scale.y = 0.85; pot.position.set(x, y + 0.12, -2.02); S.add(pot);
          const sp = mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.12, 8), std('#7aa6c2')); sp.rotation.z = -0.9; sp.position.set(x + 0.13, y + 0.15, -2.02); S.add(sp);
        }
      }
    }
    // hanging menu plaques (vertical writing)
    const items = ['抹茶大福', '桜もち', '苺大福', '三色だんご', 'みたらし'];
    items.forEach((txt, i) => {
      const tex = canvasTexture(128, 320, (g, w, h) => {
        g.fillStyle = '#f4dcb6'; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(120,70,30,0.12)';
        for (let k = 0; k < 10; k++) g.fillRect(0, k * 33 + 8, w, 2);
        g.fillStyle = '#3a2620'; g.font = `${txt.length > 4 ? 40 : 48}px ${FONT_JP}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const step = txt.length > 4 ? 46 : 56;
        [...txt].forEach((c, k) => g.fillText(c, w / 2, 40 + k * step + (txt.length > 4 ? 0 : 12)));
        g.fillStyle = '#e5484d'; g.beginPath(); g.arc(w / 2, h - 26, 12, 0, Math.PI * 2); g.fill();
      });
      const p = mesh(new THREE.BoxGeometry(0.3, 0.75, 0.025), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
      p.position.set(-1.3 + i * 0.65, 2.22, -2.2);
      p.rotation.z = (i % 2 ? 1 : -1) * 0.02;
      S.add(p);
    });
  }

  buildVending() {
    const S = this.scene;
    const vm = new THREE.Group();
    vm.position.set(3.85, GROUND_Y, 1.0);
    vm.rotation.y = -0.32;
    S.add(vm);
    const W = 1.2, H = 2.2, D = 0.85;
    const body = mesh(roundedBoxGeometry(W, H, D, 0.1), new THREE.MeshPhysicalMaterial({ color: '#ffb8cb', roughness: 0.35, clearcoat: 0.5 }));
    body.position.y = H / 2; vm.add(body);
    const trim = mesh(roundedBoxGeometry(W + 0.04, 0.12, D + 0.04, 0.05), std('#ffffff', { roughness: 0.4 }));
    trim.position.y = H - 0.02; vm.add(trim);
    // header sign
    const head = canvasTexture(512, 160, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#fff4f7'); gr.addColorStop(1, '#ffe2ea');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e8577a'; g.font = `70px ${FONT_JP}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('もちもち', w / 2 - 30, h / 2 + 4);
      // little mochi
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(w - 70, h / 2 + 10, 46, 38, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#f3c6d2'; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#ff4f64'; g.beginPath(); g.arc(w - 70, h / 2 - 22, 12, 0, 7); g.fill();
    });
    const hp = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.16, 0.3), new THREE.MeshStandardMaterial({ map: head, emissive: '#ffffff', emissiveMap: head, emissiveIntensity: 1.1 }));
    hp.position.set(0, H - 0.25, D / 2 + 0.002); vm.add(hp);
    // window
    const win = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.2, 1.05), new THREE.MeshStandardMaterial({ color: '#fff7f9', emissive: '#fff0f3', emissiveIntensity: 1.2 }));
    win.position.set(0, H - 1.0, D / 2 - 0.12); vm.add(win);
    const colors = ['#a9cf8c', '#f9c3d2', '#fff6ea', '#c8a5de', '#f8dd86', '#ffacbc', '#9a96a0', '#f9c3d2', '#a9cf8c'];
    const miniMat = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.6, sheen: 1, sheenColor: new THREE.Color('#ffffff') });
    for (let r = 0; r < 3; r++) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(W - 0.22, 0.02, 0.22), std('#ffffff', { roughness: 0.5 }));
      shelf.position.set(0, H - 1.42 + r * 0.33, D / 2 - 0.08); vm.add(shelf);
      for (let c = 0; c < 3; c++) {
        const idx = r * 3 + c;
        const mm = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), miniMat(colors[idx]));
        mm.scale.y = 0.75;
        mm.position.set(-0.3 + c * 0.3, H - 1.42 + r * 0.33 + 0.08, D / 2 - 0.06);
        vm.add(mm);
        if (idx % 4 === 0) {
          const st = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), std('#ff4f64'));
          st.position.set(mm.position.x, mm.position.y + 0.075, mm.position.z); vm.add(st);
        }
        const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.04), std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.3 }));
        tag.position.set(mm.position.x, H - 1.42 + r * 0.33 - 0.03, D / 2 - 0.02); vm.add(tag);
      }
    }
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.2, 1.05), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.03, transparent: true, opacity: 0.15, clearcoat: 1, depthWrite: false }));
    glass.position.set(0, H - 1.0, D / 2 + 0.006); vm.add(glass);
    // buttons
    this.vmButtons = [];
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 16), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: i % 2 ? '#7fd3ff' : '#ffd45c', emissiveIntensity: 0.9 }));
      b.rotation.x = Math.PI / 2;
      b.position.set(-0.375 + i * 0.15, H - 1.66, D / 2 + 0.01);
      vm.add(b); this.vmButtons.push(b);
    }
    // coin slot panel + pickup
    const panel = mesh(roundedBoxGeometry(0.24, 0.3, 0.04, 0.02), std('#ffffff', { roughness: 0.4 }), { cast: false });
    panel.position.set(0.36, 0.78, D / 2 + 0.01); vm.add(panel);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.02), std('#444')); slot.position.set(0.36, 0.84, D / 2 + 0.035); vm.add(slot);
    const pick = mesh(roundedBoxGeometry(0.78, 0.24, 0.06, 0.04), std('#e47a97', { roughness: 0.5 }), { cast: false });
    pick.position.set(-0.04, 0.32, D / 2 + 0.01); vm.add(pick);
    const pickIn = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.14), std('#5a2f3c')); pickIn.position.set(-0.04, 0.32, D / 2 + 0.042); vm.add(pickIn);
    // side heart decal
    const side = canvasTexture(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.beginPath(); g.moveTo(128, 210); g.bezierCurveTo(20, 140, 40, 40, 128, 90); g.bezierCurveTo(216, 40, 236, 140, 128, 210); g.fill();
    });
    const sd = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshStandardMaterial({ map: side, transparent: true }));
    sd.position.set(-W / 2 - 0.002, 1.3, 0); sd.rotation.y = -Math.PI / 2; vm.add(sd);
    this.vending = vm;
    this.interactive.push({ object: body, onTap: () => { this.vmFlash = 1; this.onProp && this.onProp('vending'); } });
  }

  buildBench() {
    const S = this.scene;
    const b = new THREE.Group();
    b.position.set(-4.15, GROUND_Y, 1.15);
    b.rotation.y = 0.4;
    S.add(b);
    const seat = mesh(roundedBoxGeometry(1.7, 0.1, 0.62, 0.03), this.mat.midWood);
    seat.position.y = 0.48; b.add(seat);
    [[-0.75, -0.24], [0.75, -0.24], [-0.75, 0.24], [0.75, 0.24]].forEach(([x, z]) => {
      const l = mesh(new THREE.BoxGeometry(0.08, 0.46, 0.08), this.mat.darkWood); l.position.set(x, 0.23, z); b.add(l);
    });
    const cloth = mesh(new THREE.BoxGeometry(1.74, 0.02, 0.66), std('#e5485e', { roughness: 0.95 }));
    cloth.position.y = 0.54; b.add(cloth);
    const drape = mesh(new THREE.BoxGeometry(1.74, 0.2, 0.02), std('#e5485e', { roughness: 0.95 }));
    drape.position.set(0, 0.45, 0.34); b.add(drape);
    // small dango plate on bench
    const pl = mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.03, 24), std('#fbfaf7', { roughness: 0.3 })); pl.position.set(-0.35, 0.57, 0.03); b.add(pl);
    const cols = ['#f9b7c9', '#fff6ea', '#a9cf8c'];
    cols.forEach((c, i) => {
      const d = mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.6, sheen: 1 }));
      d.position.set(-0.47 + i * 0.11, 0.64, 0.03); b.add(d);
    });
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.45, 6), std('#e8cf9c')); sk.rotation.z = Math.PI / 2; sk.position.set(-0.3, 0.64, 0.03); b.add(sk);
    const cup = mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 18), std('#7aa6c2', { roughness: 0.3 })); cup.position.set(0.25, 0.6, 0.05); b.add(cup);
    // parasol
    const pole = mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.9, 10), std('#7a5a3a'));
    pole.position.set(0.55, 1.45, -0.42); b.add(pole);
    const canopy = new THREE.Group(); canopy.position.set(0.55, 2.75, -0.42); b.add(canopy);
    const cone = mesh(new THREE.ConeGeometry(1.45, 0.55, 24, 1, true), std('#ef6077', { roughness: 0.85, side: THREE.DoubleSide }));
    canopy.add(cone);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.22, 24, 1, true), std('#ffffff', { side: THREE.DoubleSide, roughness: 0.9 }));
    inner.position.y = 0.17; canopy.add(inner);
    for (let i = 0; i < 12; i++) {
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.45, 4), std('#c2475c'));
      const a = (i / 12) * Math.PI * 2;
      rib.position.set(Math.cos(a) * 0.72, -0.01, Math.sin(a) * 0.72);
      rib.rotation.set(0, -a, 0); rib.rotateZ(Math.PI / 2 - 0.36);
      canopy.add(rib);
    }
    this.parasol = canopy;
  }

  buildTrees() {
    const S = this.scene;
    const trunkMat = std('#8a5d4a', { roughness: 0.9 });
    const blossom = [std('#ffc2d3', { roughness: 0.85, flatShading: true }), std('#ffd6e2', { roughness: 0.85, flatShading: true }), std('#ffb0c6', { roughness: 0.85, flatShading: true })];
    this.trees = [];
    const make = (x, z, s, seed) => {
      const t = new THREE.Group(); t.position.set(x, GROUND_Y, z); t.scale.setScalar(s); S.add(t);
      const trunk = mesh(new THREE.CylinderGeometry(0.16, 0.28, 2.6, 10), trunkMat); trunk.position.y = 1.3; trunk.rotation.z = 0.08; t.add(trunk);
      const br = mesh(new THREE.CylinderGeometry(0.07, 0.12, 1.3, 8), trunkMat); br.position.set(0.45, 2.4, 0); br.rotation.z = -0.8; t.add(br);
      const br2 = mesh(new THREE.CylinderGeometry(0.07, 0.12, 1.2, 8), trunkMat); br2.position.set(-0.4, 2.5, 0.1); br2.rotation.z = 0.7; t.add(br2);
      const r = rng(seed);
      const crown = new THREE.Group(); t.add(crown);
      for (let i = 0; i < 13; i++) {
        const b = mesh(new THREE.IcosahedronGeometry(0.55 + r() * 0.45, 1), blossom[i % 3]);
        b.position.set((r() - 0.5) * 2.6, 2.9 + r() * 1.3, (r() - 0.5) * 1.6);
        crown.add(b);
      }
      t.userData.crown = crown; t.userData.seed = seed;
      this.trees.push(t);
    };
    make(-5.0, -2.6, 1.15, 3);
    make(5.3, -3.2, 1.0, 8);
    make(-8.5, -6, 1.3, 12);
    make(9.5, -7, 1.2, 15);
  }

  buildPetals() {
    const N = this.lowPower ? 50 : 90;
    const geo = new THREE.ShapeGeometry(petalShape(0.085));
    const mat = new THREE.MeshStandardMaterial({ color: '#ffbfd0', roughness: 0.7, side: THREE.DoubleSide, emissive: '#ff9fb8', emissiveIntensity: 0.15 });
    const im = new THREE.InstancedMesh(geo, mat, N);
    im.frustumCulled = false;
    this.scene.add(im);
    const r = rng(77);
    this.petals = { im, data: [] };
    for (let i = 0; i < N; i++) {
      this.petals.data.push({
        p: new THREE.Vector3((r() - 0.5) * 14, r() * 7 - 1, (r() - 0.5) * 8 + 0.5),
        rot: new THREE.Euler(r() * 6, r() * 6, r() * 6),
        spin: new THREE.Vector3((r() - 0.5) * 2, (r() - 0.5) * 2, (r() - 0.5) * 2),
        fall: 0.25 + r() * 0.35, sway: r() * 6, amp: 0.3 + r() * 0.5,
      });
    }
    this._dummy = new THREE.Object3D();
  }

  // ── camera framing ──────────────────────────────────────────
  // safe = {x,y,w,h} in CSS px: the area the subject should sit in
  frame({ center, w, h, dir, safe, sway = 0, instant = false }) {
    const W = window.innerWidth, Hh = window.innerHeight;
    const s = safe || { x: 0, y: 0, w: W, h: Hh };
    const tanv = Math.tan((this.camera.fov * Math.PI) / 360);
    const aspect = W / Hh;
    const distH = h / 2 / (tanv * (s.h / Hh));
    const distW = w / 2 / (tanv * aspect * (s.w / W));
    const dist = Math.max(distH, distW);
    const d = dir.clone().normalize();
    this.rig.gTarget.copy(center);
    this.rig.gPos.copy(center).addScaledVector(d, dist);
    this.rig.gOff.set(W / 2 - (s.x + s.w / 2), Hh / 2 - (s.y + s.h / 2));
    this.rig.sway = sway;
    this.rig.dist = dist;
    if (instant) {
      this.rig.pos.copy(this.rig.gPos); this.rig.target.copy(this.rig.gTarget); this.rig.off.copy(this.rig.gOff);
    }
  }

  resize() {
    const W = window.innerWidth, H = window.innerHeight;
    this.renderer.setSize(W, H, false);
    this.camera.aspect = W / H;
    this.camera.updateProjectionMatrix();
  }

  pick(raycaster) {
    const objs = this.interactive.map((i) => i.object);
    const hit = raycaster.intersectObjects(objs, false)[0];
    if (!hit) return null;
    return this.interactive.find((i) => i.object === hit.object) || null;
  }

  update(dt, t) {
    // camera rig
    const rig = this.rig;
    const k = damp(rig.speed, dt);
    rig.pos.lerp(rig.gPos, k);
    rig.target.lerp(rig.gTarget, k);
    rig.off.lerp(rig.gOff, k);
    const cam = this.camera;
    cam.position.copy(rig.pos);
    if (rig.sway) {
      cam.position.x += Math.sin(t * 0.18) * rig.sway;
      cam.position.y += Math.sin(t * 0.23) * rig.sway * 0.25;
    }
    cam.lookAt(rig.target);
    const W = window.innerWidth, H = window.innerHeight;
    cam.setViewOffset(W, H, rig.off.x, rig.off.y, W, H);

    // noren cloth
    this.gust = Math.max(0, this.gust - dt * 0.6);
    const g = 0.5 + Math.sin(t * 0.7) * 0.25 + Math.sin(t * 1.9) * 0.1 + this.gust * 1.6;
    for (const m of this.noren) {
      const pos = m.geometry.attributes.position, base = m.userData.base, ph = m.userData.phase;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1];
        const d = Math.min(1, -y / 1.05);
        const f = Math.pow(d, 1.4);
        const wave = Math.sin(t * 2.1 + x * 2.6 + ph - d * 2.2) * 0.045 + Math.sin(t * 3.3 + x * 5 + ph) * 0.012;
        pos.setXYZ(i, x + Math.sin(t * 1.3 + ph + d) * 0.015 * f, y + f * g * 0.02, base[i * 3 + 2] + (wave + g * 0.09) * f);
      }
      pos.needsUpdate = true;
      m.geometry.computeVertexNormals();
    }

    // lanterns pendulum
    for (const l of this.lanterns) {
      const u = l.userData;
      u.vel += (-u.swing * 9 - u.vel * 1.2) * dt + Math.sin(t * 0.9 + u.phase) * 0.15 * dt;
      u.swing += u.vel * dt;
      l.rotation.z = u.swing * 0.5 + Math.sin(t * 1.1 + u.phase) * 0.03;
      l.rotation.x = Math.sin(t * 0.8 + u.phase) * 0.03;
    }
    // chime
    if (this.chime) {
    const c = this.chime.userData;
    c.vel += (-c.ang * 14 - c.vel * 1.5) * dt;
    c.ang += c.vel * dt;
    this.chime.rotation.z = c.ang * 0.4 + Math.sin(t * 1.7) * 0.06;
    this.chime.rotation.x = Math.sin(t * 1.3) * 0.08;
    }

    // maneki-neko paw
    this.catWave = Math.max(0, this.catWave - dt);
    const waveSpeed = this.catWave > 0 ? 14 : 3.2;
    this.catPaw.rotation.z = -0.25 + Math.sin(t * waveSpeed) * (this.catWave > 0 ? 0.5 : 0.28);

    // vending buttons twinkle
    this.vmFlash = Math.max(0, (this.vmFlash || 0) - dt * 0.8);
    (this.vmButtons || []).forEach((b, i) => {
      b.material.emissiveIntensity = 0.5 + 0.5 * Math.max(0, Math.sin(t * 3 + i * 0.9)) + this.vmFlash * 1.5 * Math.max(0, Math.sin(t * 20 + i));
    });

    // clouds
    for (const cl of this.clouds) {
      cl.position.x += cl.userData.speed * dt;
      if (cl.position.x > 40) cl.position.x = -40;
    }
    // trees sway
    for (const tr of this.trees) tr.userData.crown.rotation.z = Math.sin(t * 0.6 + tr.userData.seed) * 0.015;
    if (this.parasol) this.parasol.rotation.y += dt * 0.05;

    // petals
    const d = this._dummy;
    const P = this.petals;
    if (P) {
    P.data.forEach((pt, i) => {
      pt.p.y -= pt.fall * dt;
      pt.p.x += (Math.sin(t * 0.8 + pt.sway) * pt.amp + 0.25 + this.gust * 0.8) * dt;
      pt.p.z += Math.cos(t * 0.6 + pt.sway) * 0.15 * dt;
      if (pt.p.y < GROUND_Y + 0.02) { pt.p.y = 6 + Math.random() * 2; pt.p.x = -7 + Math.random() * 10; }
      if (pt.p.x > 8) pt.p.x = -8;
      pt.rot.x += pt.spin.x * dt; pt.rot.y += pt.spin.y * dt; pt.rot.z += pt.spin.z * dt;
      d.position.copy(pt.p); d.rotation.copy(pt.rot); d.updateMatrix();
      P.im.setMatrixAt(i, d.matrix);
    });
    P.im.instanceMatrix.needsUpdate = true;
    }
  }

  snapshot(size = 520) {
    this.render();
    const src = this.renderer.domElement;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const s = Math.min(src.width, src.height) * 0.86;
    c.getContext('2d').drawImage(src, (src.width - s) / 2, (src.height - s) / 2 - s * 0.04, s, s, 0, 0, size, size);
    return c;
  }

  render() { this.renderer.render(this.scene, this.camera); }
}
