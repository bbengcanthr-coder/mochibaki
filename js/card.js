import { FONT_TH, FONT_JP, wrapText, rng } from './util.js';

// Shareable 1080×1920 omikuji card (story size)
export function renderShareCard({ fortune: f, snapshot, logo }) {
  const W = 1080, H = 1920;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  // background
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#ffdce6'); bg.addColorStop(0.5, '#fff0f3'); bg.addColorStop(1, '#ffeedd');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // seigaiha band
  g.save();
  g.globalAlpha = 0.35; g.strokeStyle = '#ffffff'; g.lineWidth = 4;
  for (let row = 0; row < 26; row++) {
    for (let col = -1; col < 14; col++) {
      const cx = col * 90 + (row % 2) * 45, cy = row * 30 - 20;
      for (let k = 3; k >= 1; k--) { g.beginPath(); g.arc(cx, cy + 40, k * 14, Math.PI, 0); g.stroke(); }
    }
  }
  g.restore();
  const fade = g.createLinearGradient(0, 300, 0, 800);
  fade.addColorStop(0, 'rgba(255,240,243,0)'); fade.addColorStop(1, 'rgba(255,240,243,1)');
  g.fillStyle = fade; g.fillRect(0, 300, W, 500);
  // petals
  const r = rng(f.number * 31 + 7);
  for (let i = 0; i < 26; i++) petal(g, r() * W, r() * H, 14 + r() * 16, r() * Math.PI * 2, `rgba(255,${150 + r() * 40 | 0},${180 + r() * 30 | 0},${0.35 + r() * 0.4})`);

  // logo
  if (logo) {
    const lw = 360, lh = lw * (logo.height / logo.width);
    g.drawImage(logo, (W - lw) / 2, 36, lw, lh);
  }

  // snapshot bubble
  const cy = 540, rad = 178;
  g.save();
  g.shadowColor = 'rgba(200,90,120,0.28)'; g.shadowBlur = 40; g.shadowOffsetY = 12;
  g.beginPath(); g.arc(W / 2, cy, rad + 14, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill();
  g.restore();
  g.save();
  g.beginPath(); g.arc(W / 2, cy, rad, 0, Math.PI * 2); g.clip();
  if (snapshot) g.drawImage(snapshot, W / 2 - rad, cy - rad, rad * 2, rad * 2);
  else { g.fillStyle = '#ffe3ea'; g.fill(); }
  g.restore();
  g.lineWidth = 6; g.strokeStyle = '#ffc2d3';
  g.beginPath(); g.arc(W / 2, cy, rad + 8, 0, Math.PI * 2); g.stroke();

  // paper
  const px = 84, py = 760, pw = W - 168, ph = 1060;
  g.save();
  g.shadowColor = 'rgba(150,80,90,0.22)'; g.shadowBlur = 50; g.shadowOffsetY = 18;
  roundRect(g, px, py, pw, ph, 28); g.fillStyle = '#fffaf1'; g.fill();
  g.restore();
  // paper fibers
  g.save(); roundRect(g, px, py, pw, ph, 28); g.clip();
  for (let i = 0; i < 500; i++) {
    g.strokeStyle = `rgba(190,160,120,${r() * 0.12})`; g.lineWidth = 1;
    const x = px + r() * pw, y = py + r() * ph, a = r() * Math.PI;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18); g.stroke();
  }
  g.restore();
  g.lineWidth = 5; g.strokeStyle = '#d9434f';
  roundRect(g, px + 22, py + 22, pw - 44, ph - 44, 18); g.stroke();
  g.lineWidth = 1.6; roundRect(g, px + 34, py + 34, pw - 68, ph - 68, 12); g.stroke();

  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  // header
  g.fillStyle = '#d9434f';
  g.font = `40px ${FONT_JP}`;
  g.fillText(`第${f.number}番 ・ おみくじ ・ 2026`, W / 2, py + 108);
  // rank
  g.font = `210px ${FONT_JP}`;
  g.fillText(f.rank.kanji, W / 2, py + 330);
  g.fillStyle = '#4a3436';
  g.font = `54px ${FONT_TH}`;
  g.fillText(`${f.rank.read} · ${f.rank.mean}`, W / 2, py + 420);
  g.fillStyle = '#8a6a6e';
  g.font = `38px ${FONT_TH}`;
  g.fillText(`ดวงปี 2026 ที่ผ่านมาของ ${f.name}`, W / 2, py + 480);

  // divider with flower
  divider(g, W / 2, py + 525, 300);

  // poem
  g.fillStyle = '#7b5257';
  g.font = `40px ${FONT_TH}`;
  g.fillText(`“${f.poem[0]}`, W / 2, py + 600);
  g.fillText(`${f.poem[1]}”`, W / 2, py + 652);

  // tagline
  g.fillStyle = '#3f7b39';
  g.font = `40px ${FONT_TH}`;
  let lines = wrapText(g, f.rank.tagline, pw - 110);
  if (lines.length === 2 && lines[1].length < 8) lines = wrapText(g, f.rank.tagline, (pw - 110) * 0.72);
  lines.slice(0, 2).forEach((ln, i) => g.fillText(ln, W / 2, py + 740 + i * 56));

  // chips
  const chipsY = py + 880;
  const chips = [
    ['เดือนดวงพุ่ง', f.peak.short],
    ['เลขนำโชค', String(f.lucky.number)],
    ['ทิศมงคล', `${f.lucky.dir[0]} ${f.lucky.dir[2]}`],
  ];
  const cw = 230, gap = 24, total = chips.length * cw + (chips.length - 1) * gap;
  chips.forEach(([k, v], i) => {
    const x = W / 2 - total / 2 + i * (cw + gap);
    roundRect(g, x, chipsY - 58, cw, 112, 24); g.fillStyle = '#fff0f4'; g.fill();
    g.lineWidth = 3; g.strokeStyle = '#ffc2d3'; g.stroke();
    g.fillStyle = '#b8667a'; g.font = `28px ${FONT_TH}`; g.fillText(k, x + cw / 2, chipsY - 14);
    g.fillStyle = '#4a3436'; let fs = 40; g.font = `${fs}px ${FONT_TH}`; while (g.measureText(v).width > cw - 24 && fs > 22) { fs -= 2; g.font = `${fs}px ${FONT_TH}`; } g.fillText(v, x + cw / 2, chipsY + 36);
  });
  // lucky color
  g.font = `34px ${FONT_TH}`;
  const colTxt = `สีนำโชค: ${f.lucky.color[0]}`;
  const tw = g.measureText(colTxt).width;
  g.beginPath(); g.arc(W / 2 - tw / 2 - 30, py + 988, 18, 0, Math.PI * 2); g.fillStyle = f.lucky.color[1]; g.fill();
  g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.12)'; g.stroke();
  g.fillStyle = '#4a3436'; g.fillText(colTxt, W / 2 + 10, py + 1000);

  // hanko stamp
  g.save();
  g.translate(px + pw - 120, py + 230); g.rotate(-0.12);
  roundRect(g, -56, -56, 112, 112, 14); g.fillStyle = 'rgba(217,67,79,0.9)'; g.fill();
  g.fillStyle = '#fff6ee'; g.font = `70px ${FONT_JP}`; g.textBaseline = 'middle'; g.fillText('福', 0, 4);
  g.restore();

  // footer
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#c0607a';
  g.font = `34px ${FONT_TH}`;
  g.fillText('มาจิโมจิ · ร้านโมจินำโชค', W / 2, H - 52);
  return c;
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

function divider(g, cx, y, w) {
  g.strokeStyle = '#ffb3c7'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(cx - w / 2, y); g.lineTo(cx - 34, y); g.moveTo(cx + 34, y); g.lineTo(cx + w / 2, y); g.stroke();
  for (let i = 0; i < 5; i++) petal(g, cx + Math.cos((i / 5) * Math.PI * 2 - Math.PI / 2) * 11, y + Math.sin((i / 5) * Math.PI * 2 - Math.PI / 2) * 11, 11, (i / 5) * Math.PI * 2 + Math.PI, '#ffb3c7');
  g.beginPath(); g.arc(cx, y, 5, 0, Math.PI * 2); g.fillStyle = '#ffd45e'; g.fill();
}
