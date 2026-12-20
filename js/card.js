import { FONT_TH, FONT_JP, wrapText, rng } from './util.js';

// ─────────────────────────────────────────────────────────────
//  ภาพบันทึกดวง: วาดใบโอมิคุจิ "ฉบับยาว" ให้เหมือนที่เห็นบนหน้าจอ
//  - ทุกตัวเลขในไฟล์นี้เป็นหน่วย "px แบบ CSS" ของการ์ดบนหน้าจอ (กว้าง 480)
//    แล้วขยาย SCALE เท่าตอนวาด → ภาพคมและสัดส่วนตรงกับหน้าจอ
//  - ความสูงภาพไม่ตายตัว ปรับตามความยาวของข้อความ (วาด 2 รอบ: วัดก่อน แล้วค่อยวาดจริง)
// ─────────────────────────────────────────────────────────────

const SCALE = 2;                     // 540 × 2 = 1080 px กว้าง
const PAGE_W = 540;
const MARGIN = 30;
const PAPER_W = PAGE_W - MARGIN * 2; // 480 เท่ากับ .fortune-wrap บนจอ

const INK = '#4a3436';
const INK_SOFT = '#8a6a6e';
const RED = '#d9434f';
const PINK_DEEP = '#e8577a';
const MATCHA = '#3f7b39';
const PAPER = '#fffaf1';

export function renderShareCard({ fortune, logo = null, icon = null, treatName = '', flavorName = '' }) {
  const opts = { f: fortune, logo, icon, treatName, flavorName };
  // รอบที่ 1: วัดความสูงทั้งหมด
  const probe = document.createElement('canvas');
  probe.width = 8; probe.height = 8;
  const { H, paperBottom } = layout(probe.getContext('2d'), { ...opts, H: 0, paperBottom: 0 });
  // รอบที่ 2: วาดจริงบนผืนผ้าใบที่สูงพอดี
  const c = document.createElement('canvas');
  c.width = PAGE_W * SCALE;
  c.height = Math.ceil(H * SCALE);
  layout(c.getContext('2d'), { ...opts, H, paperBottom });
  return c;
}

function layout(g, o) {
  const { f, logo, icon, treatName, flavorName, H, paperBottom } = o;
  const draw = H > 0;
  g.save();
  g.scale(SCALE, SCALE);
  g.textBaseline = 'middle';
  g.textAlign = 'left';

  if (draw) background(g, H, f.number);

  let y = MARGIN;
  if (logo) {
    const lw = 150, lh = lw * (logo.height / logo.width);
    g.drawImage(logo, (PAGE_W - lw) / 2, y, lw, lh);
    y += lh + 14;
  }

  // ───── กระดาษ + กรอบแดง ─────
  const px = MARGIN, py = y, pw = PAPER_W;
  if (draw) paper(g, px, py, pw, paperBottom - py, f.number);

  const fx = px + 22, fy = py + 26, fw = pw - 44;       // .omi-frame
  const cx0 = fx + 3 + 16, cw = fw - 6 - 32;            // พื้นที่เนื้อหาในกรอบ (กว้าง 398)
  const mid = cx0 + cw / 2;
  y = fy + 3 + 18;

  // แถวบน: 第N番 / 御神籤 / 二〇二六
  g.fillStyle = RED;
  g.font = `15px ${FONT_JP}`;
  spaced(g, `第${f.number}番`, cx0, y + 16, 1.2, 'left');
  spaced(g, '二〇二六', cx0 + cw, y + 16, 1.2, 'right');
  g.font = `22px ${FONT_JP}`;
  spaced(g, '御神籤', mid, y + 16, 6.6, 'center');
  y += 32;

  // ตัวอักษรระดับดวงใหญ่ + ตราประทับ 福
  const rankTop = y + 4;
  g.fillStyle = RED;
  g.font = `120px ${FONT_JP}`;
  spaced(g, f.rank.kanji, mid, rankTop + 63, 7.2, 'center');
  runs(g, [
    { t: `${f.rank.read} · `, font: `22px ${FONT_TH}`, color: INK },
    { t: f.rank.mean, font: `22px ${FONT_TH}`, color: PINK_DEEP },
  ], mid, rankTop + 126 + 2 + 16);
  hanko(g, cx0 + cw - 2 - 29, rankTop + 6 + 29);
  y = rankTop + 126 + 2 + 32 + 2;

  // ดวงปี 2026 ที่ผ่านมาของ ... / เกิด ...
  y += 6;
  runs(g, [
    { t: 'ดวงปี 2026 ที่ผ่านมาของ ', font: `15px ${FONT_TH}`, color: INK_SOFT },
    { t: f.name, font: `bold 15px ${FONT_TH}`, color: INK_SOFT },
  ], mid, y + 11.25);
  runs(g, [
    { t: `เกิด ${f.birth.day} ${f.birth.monthTh} · เดือน `, font: `15px ${FONT_TH}`, color: INK_SOFT },
    { t: f.birth.jp[0], font: `15px ${FONT_JP}`, color: MATCHA },
    { t: ` (${f.birth.jp[1]})`, font: `15px ${FONT_TH}`, color: INK_SOFT },
  ], mid, y + 22.5 + 11.25);
  y += 45;

  // เส้นคั่นรูปดอกซากุระ
  y += 14;
  divider(g, cx0, cw, y + 9);
  y += 18 + 14;

  // กลอน
  g.fillStyle = '#7b5257';
  g.font = `17px ${FONT_TH}`;
  g.textAlign = 'center';
  g.fillText(`“${f.poem[0]}`, mid, y + 14.45);
  g.fillText(`${f.poem[1]}”`, mid, y + 14.45 + 28.9);
  y += 57.8;

  // คำสรุปสั้น (สีเขียว)
  y += 10;
  g.fillStyle = MATCHA;
  g.font = `17px ${FONT_TH}`;
  let tag = wrapText(g, f.rank.tagline, cw);
  if (tag.length === 2 && tag[1].length < 10) {
    const alt = wrapText(g, f.rank.tagline, cw * 0.78);
    if (alt.length === 2) tag = alt;
  }
  tag.forEach((ln, i) => g.fillText(ln, mid, y + 12.75 + i * 25.5));
  y += tag.length * 25.5;
  g.textAlign = 'left';

  // 総合 ภาพรวมปี 2026
  y += 16;
  {
    g.font = `13px ${FONT_JP}`;
    const bw = textWidth(g, '総合', 1.3) + 16;
    roundRect(g, cx0, y + 1, bw, 23, 6); g.fillStyle = RED; g.fill();
    g.fillStyle = '#fff';
    spaced(g, '総合', cx0 + 8, y + 12.5, 1.3, 'left');
    g.font = `17px ${FONT_TH}`; g.fillStyle = PINK_DEEP;
    g.fillText('ภาพรวมปี 2026', cx0 + bw + 8, y + 12.5);
    y += 25 + 6;
    g.font = `15.5px ${FONT_TH}`; g.fillStyle = INK;
    const ov = wrapText(g, f.overall, cw);
    ov.forEach((ln, i) => g.fillText(ln, cx0, y + 13.175 + i * 26.35));
    y += ov.length * 26.35;
  }

  // ช่วงดวงพุ่ง / ช่วงต้องใช้พลังใจ
  y += 14;
  {
    const w = (cw - 8) / 2, tw = w - 4 - 24;
    const chips = [
      { label: 'ช่วงที่ดวงพุ่งที่สุด', value: f.peak.from === f.peak.to ? f.peak.from : `${f.peak.from} – ${f.peak.to}`, bg: '#fff0f4', bd: '#ffd2de' },
      { label: 'ช่วงที่ต้องใช้พลังใจ', value: f.low.month, bg: '#f1f6ec', bd: '#d8e9cd' },
    ].map((c) => {
      g.font = `13.5px ${FONT_TH}`; c.l = wrapText(g, c.label, tw);
      g.font = `bold 17px ${FONT_TH}`; c.v = wrapText(g, c.value, tw);
      c.h = 4 + 20 + c.l.length * 18.2 + 2 + c.v.length * 23;
      return c;
    });
    const h = Math.max(...chips.map((c) => c.h));
    chips.forEach((c, i) => {
      const x = cx0 + i * (w + 8);
      box(g, x, y, w, h, 14, c.bg, c.bd, 2);
      let ty = y + 2 + 10;
      g.font = `13.5px ${FONT_TH}`; g.fillStyle = INK_SOFT;
      c.l.forEach((ln) => { g.fillText(ln, x + 14, ty + 9.1); ty += 18.2; });
      ty += 2;
      g.font = `bold 17px ${FONT_TH}`; g.fillStyle = INK;
      c.v.forEach((ln) => { g.fillText(ln, x + 14, ty + 11.5); ty += 23; });
    });
    y += h;
  }

  // 7 หมวด: ความปรารถนา ความรัก การงาน ...
  y += 16;
  dashed(g, cx0, cx0 + cw, y);
  y += 1.5;
  f.cats.forEach((c) => {
    const tx = cx0 + 2 + 34 + 10, tw = cw - 4 - 34 - 10;
    g.font = `15.5px ${FONT_TH}`;
    const v = wrapText(g, c.text, tw);
    const contentH = 20 + 1 + v.length * 24.8;
    const rowH = 22 + Math.max(46, contentH);
    // ป้ายแนวตั้ง
    const lx = cx0 + 2, ly = y + 11;
    roundRect(g, lx, ly, 28, 46, 6); g.fillStyle = c.good ? RED : '#c98b6b'; g.fill();
    g.fillStyle = '#fff'; g.font = `14px ${FONT_JP}`; g.textAlign = 'center';
    Array.from(c.jp).forEach((ch, i, arr) => g.fillText(ch, lx + 14, ly + 23 + (i - (arr.length - 1) / 2) * 15.4));
    g.textAlign = 'left';
    // ข้อความ
    g.font = `14px ${FONT_TH}`; g.fillStyle = INK_SOFT;
    g.fillText(c.th, tx, y + 11 + 10);
    g.font = `15.5px ${FONT_TH}`; g.fillStyle = INK;
    v.forEach((ln, i) => g.fillText(ln, tx, y + 11 + 21 + 12.4 + i * 24.8));
    y += rowH;
    dashed(g, cx0, cx0 + cw, y);
    y += 1.5;
  });

  // กล่องพลังจากขนม
  y += 16;
  {
    const iw = 62, tx = cx0 + 12 + iw + 12, tw = cw - 24 - iw - 12;
    g.font = `16px ${FONT_TH}`;
    const hl = wrapText(g, `${treatName}รส${flavorName} · พลัง“${f.flavor.trait}”`, tw);
    g.font = `14.5px ${FONT_TH}`;
    const pl = wrapText(g, f.flavor.msg, tw);
    const textH = hl.length * 23 + 2 + pl.length * 23.2;
    const h = 24 + Math.max(iw, textH);
    const grad = g.createLinearGradient(cx0, y, cx0 + cw, y + h);
    grad.addColorStop(0, '#e9f5df'); grad.addColorStop(1, '#fff2f5');
    roundRect(g, cx0, y, cw, h, 18); g.fillStyle = grad; g.fill();
    if (icon) g.drawImage(icon, cx0 + 12, y + h / 2 - iw / 2, iw, iw);
    let ty = y + h / 2 - textH / 2;
    g.font = `16px ${FONT_TH}`; g.fillStyle = MATCHA;
    hl.forEach((ln) => { g.fillText(ln, tx, ty + 11.5); ty += 23; });
    ty += 2;
    g.font = `14.5px ${FONT_TH}`; g.fillStyle = INK;
    pl.forEach((ln) => { g.fillText(ln, tx, ty + 11.6); ty += 23.2; });
    y += h;
  }

  // ของนำโชค 5 ช่อง
  y += 14;
  {
    const w = (cw - 8) / 2;
    const rows = [
      [
        { label: 'สีนำโชค', kind: 'color' },
        { label: 'เลขนำโชค', kind: 'text', text: String(f.lucky.number) },
      ],
      [
        { label: 'ทิศมงคล', kind: 'dir', small: f.lucky.dir[1] },
        { label: 'วันมงคล', kind: 'text', text: f.lucky.day },
      ],
      [{ label: 'ของนำโชค', kind: 'text', text: f.lucky.item, wide: true }],
    ];
    rows.forEach((row, ri) => {
      const h = Math.max(...row.map((c) => 4 + 20 + 17 + 3 + 21 + (c.small ? 17 : 0)));
      row.forEach((c, ci) => {
        const x = cx0 + ci * (w + 8), cwid = c.wide ? cw : w;
        box(g, x, y, cwid, h, 14, '#ffffff', '#f6e1e6', 2);
        g.font = `13px ${FONT_TH}`; g.fillStyle = INK_SOFT;
        g.fillText(c.label, x + 14, y + 12 + 8.5);
        const by = y + 12 + 17 + 3 + 10.5;
        if (c.kind === 'color') {
          g.beginPath(); g.arc(x + 14 + 8, by, 8, 0, Math.PI * 2);
          g.fillStyle = f.lucky.color[1]; g.fill();
          g.lineWidth = 1.5; g.strokeStyle = 'rgba(0,0,0,.12)'; g.stroke();
          g.font = `bold 16px ${FONT_TH}`; g.fillStyle = INK;
          g.fillText(f.lucky.color[0], x + 14 + 16 + 6, by);
        } else if (c.kind === 'dir') {
          runs(g, [
            { t: f.lucky.dir[0], font: `bold 16px ${FONT_JP}`, color: INK },
            { t: ` ${f.lucky.dir[2]}`, font: `bold 16px ${FONT_TH}`, color: INK },
          ], x + 14, by, 'left');
          g.font = `12px ${FONT_TH}`; g.fillStyle = '#b9969c';
          g.fillText(c.small, x + 14, by + 10.5 + 1 + 8);
        } else {
          g.font = `bold 16px ${FONT_TH}`; g.fillStyle = INK;
          g.fillText(c.text, x + 14, by);
        }
      });
      y += h + (ri < rows.length - 1 ? 8 : 0);
    });
  }

  // 来年へ — คำแนะนำสำหรับปี 2027
  y += 16;
  {
    const tw = cw - 4 - 28;
    g.font = `15.5px ${FONT_TH}`;
    const ad = wrapText(g, f.rank.advice, tw);
    const h = 4 + 28 + ad.length * 25.6;
    g.lineWidth = 2; g.strokeStyle = RED;
    roundRect(g, cx0 + 1, y + 1, cw - 2, h - 2, 14); g.stroke();
    g.fillStyle = INK;
    ad.forEach((ln, i) => g.fillText(ln, cx0 + 2 + 14, y + 2 + 14 + 12.8 + i * 25.6));
    // ป้ายชื่อที่พาดทับขอบบน
    g.font = `14px ${FONT_JP}`;
    const lw = textWidth(g, '来年へ', 1.4) + 16;
    g.fillStyle = PAPER; g.fillRect(cx0 + 14, y - 12, lw, 24);
    g.fillStyle = RED;
    spaced(g, '来年へ', cx0 + 14 + 8, y, 1.4, 'left');
    y += h;
  }

  // ท้ายใบ
  y += 14;
  g.font = `12.5px ${FONT_TH}`; g.fillStyle = '#b9969c'; g.textAlign = 'center';
  g.fillText('มาจิโมจิ', mid, y + 9);
  g.textAlign = 'left';
  y += 18;

  // ปิดกรอบแดง (เส้นนอก 3px + เส้นในบาง 1px ห่างเข้ามา 9px)
  const frameBottom = y + 18 + 3;
  g.lineWidth = 3; g.strokeStyle = RED;
  roundRect(g, fx + 1.5, fy + 1.5, fw - 3, frameBottom - fy - 3, 6); g.stroke();
  g.lineWidth = 1;
  roundRect(g, fx + 9.5, fy + 9.5, fw - 19, frameBottom - fy - 19, 3); g.stroke();
  const paperEnd = frameBottom + 22;

  // ชื่อร้านใต้ใบดวง
  g.textAlign = 'center';
  g.fillStyle = '#c0607a';
  g.font = `15px ${FONT_TH}`;
  g.fillText('มาจิโมจิ · ร้านโมจินำโชค', PAGE_W / 2, paperEnd + 30);
  g.restore();
  return { H: paperEnd + 30 + 24 + MARGIN - 20, paperBottom: paperEnd };
}

// ─────────────────────────────────────────────────────────────
//  ชิ้นส่วนย่อย
// ─────────────────────────────────────────────────────────────
function background(g, H, seed) {
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#ffdce6'); bg.addColorStop(0.5, '#fff0f3'); bg.addColorStop(1, '#ffeedd');
  g.fillStyle = bg; g.fillRect(0, 0, PAGE_W, H);
  // ลายคลื่นเซไกฮะ ด้านบน (ค่อยๆ จางลงตามแนวตั้ง ไม่มีรอยต่อ)
  g.save();
  g.strokeStyle = '#ffffff'; g.lineWidth = 2;
  for (let row = 0; row < 18; row++) {
    const cy = row * 15 - 10;
    const fadeOut = Math.max(0, Math.min(1, 1 - (cy - 70) / 170));
    if (fadeOut <= 0) continue;
    g.globalAlpha = 0.35 * fadeOut;
    for (let col = -1; col < 14; col++) {
      const cx = col * 45 + (row % 2) * 22.5;
      for (let k = 3; k >= 1; k--) { g.beginPath(); g.arc(cx, cy + 20, k * 7, Math.PI, 0); g.stroke(); }
    }
  }
  g.restore();
  // กลีบซากุระโปรยๆ
  const r = rng(seed * 31 + 7);
  const n = Math.round(H / 60);
  for (let i = 0; i < n; i++) petal(g, r() * PAGE_W, r() * H, 7 + r() * 8, r() * Math.PI * 2, `rgba(255,${150 + r() * 40 | 0},${180 + r() * 30 | 0},${0.35 + r() * 0.4})`);
}

function paper(g, x, y, w, h, seed) {
  g.save();
  g.shadowColor = 'rgba(150,60,80,0.38)'; g.shadowBlur = 30; g.shadowOffsetY = 14;
  roundRect(g, x, y, w, h, 10); g.fillStyle = PAPER; g.fill();
  g.restore();
  g.save();
  roundRect(g, x, y, w, h, 10); g.clip();
  // แสงสะท้อนมุมซ้ายบน
  const far = Math.hypot(w * 0.8, h * 0.9);
  const hl = g.createRadialGradient(x + w * 0.2, y + h * 0.1, 0, x + w * 0.2, y + h * 0.1, far * 0.4);
  hl.addColorStop(0, 'rgba(255,255,255,0.9)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hl; g.fillRect(x, y, w, h);
  // เส้นใยกระดาษ
  const r = rng(seed * 17 + 3);
  g.lineWidth = 0.6;
  for (let i = 0; i < Math.round(h * 0.7); i++) {
    g.strokeStyle = `rgba(190,160,120,${r() * 0.14})`;
    const fx = x + r() * w, fy = y + r() * h, a = r() * Math.PI;
    g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + Math.cos(a) * 9, fy + Math.sin(a) * 9); g.stroke();
  }
  g.restore();
  g.lineWidth = 1; g.strokeStyle = 'rgba(200,160,130,0.25)';
  roundRect(g, x + 0.5, y + 0.5, w - 1, h - 1, 10); g.stroke();
}

function hanko(g, cx, cy) {
  g.save();
  g.translate(cx, cy); g.rotate(-10 * Math.PI / 180);
  roundRect(g, -29, -29, 58, 58, 10); g.fillStyle = 'rgba(217,67,79,0.92)'; g.fill();
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.35)';
  roundRect(g, -27.5, -27.5, 55, 55, 8.5); g.stroke();
  g.fillStyle = '#fff6ee'; g.font = `36px ${FONT_JP}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('福', 0, 2);
  g.restore();
  g.textAlign = 'left'; g.textBaseline = 'middle';
}

function divider(g, x, w, cy) {
  const mid = x + w / 2, half = 9, gap = 10;
  g.strokeStyle = '#ffb3c7'; g.lineWidth = 2; g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x + 1, cy); g.lineTo(mid - half - gap, cy);
  g.moveTo(mid + half + gap, cy); g.lineTo(x + w - 1, cy);
  g.stroke();
  g.lineCap = 'butt';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.save(); g.translate(mid, cy); g.rotate(a);
    g.beginPath(); g.ellipse(0, -5.5, 3.6, 5.5, 0, 0, Math.PI * 2);
    g.fillStyle = '#ffb3c7'; g.fill(); g.restore();
  }
  g.beginPath(); g.arc(mid, cy, 2.4, 0, Math.PI * 2); g.fillStyle = '#ffd45e'; g.fill();
}

function dashed(g, x1, x2, y) {
  g.save();
  g.strokeStyle = '#ecc8cf'; g.lineWidth = 1.5; g.setLineDash([5, 4]);
  g.beginPath(); g.moveTo(x1, y + 0.75); g.lineTo(x2, y + 0.75); g.stroke();
  g.restore();
}

function box(g, x, y, w, h, r, fill, stroke, lw) {
  roundRect(g, x, y, w, h, r); g.fillStyle = fill; g.fill();
  g.lineWidth = lw; g.strokeStyle = stroke;
  roundRect(g, x + lw / 2, y + lw / 2, w - lw, h - lw, Math.max(0, r - lw / 2)); g.stroke();
}

// ข้อความที่มี letter-spacing (วาดทีละตัวอักษร ใช้กับตัวคันจิ/อักษรญี่ปุ่น)
function textWidth(g, text, spacing = 0) {
  const chars = Array.from(text);
  return chars.reduce((s, ch) => s + g.measureText(ch).width, 0) + spacing * (chars.length - 1);
}
function spaced(g, text, x, y, spacing, align = 'left') {
  const chars = Array.from(text);
  const widths = chars.map((ch) => g.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const prev = g.textAlign; g.textAlign = 'left';
  chars.forEach((ch, i) => { g.fillText(ch, cx, y); cx += widths[i] + spacing; });
  g.textAlign = prev;
}

// ข้อความหลายสไตล์ในบรรทัดเดียว จัดกึ่งกลาง (หรือชิดซ้ายถ้าส่ง 'left')
function runs(g, parts, x, y, align = 'center') {
  const prevAlign = g.textAlign;
  let total = 0;
  parts.forEach((p) => { g.font = p.font; p.w = g.measureText(p.t).width; total += p.w; });
  let cx = align === 'center' ? x - total / 2 : x;
  g.textAlign = 'left';
  parts.forEach((p) => { g.font = p.font; g.fillStyle = p.color; g.fillText(p.t, cx, y); cx += p.w; });
  g.textAlign = prevAlign;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function petal(g, x, y, s, a, color) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = color;
  g.beginPath(); g.moveTo(0, -s);
  g.bezierCurveTo(s * 0.85, -s * 0.5, s * 0.75, s * 0.65, s * 0.2, s);
  g.lineTo(0, s * 0.75); g.lineTo(-s * 0.2, s);
  g.bezierCurveTo(-s * 0.75, s * 0.65, -s * 0.85, -s * 0.5, 0, -s);
  g.fill(); g.restore();
}
