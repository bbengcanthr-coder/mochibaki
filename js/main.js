import * as THREE from 'three';
import { Shop } from './scene.js';
import { Treat, MOCHI_FLAVORS, DANGO_FLAVORS, TOPPINGS } from './treats.js';
import { Sound } from './audio.js';
import { makeFortune, MONTHS_TH } from './fortune.js';
import { renderShareCard } from './card.js?v=20261220a';
import { mochiSVG, dangoSVG, TOPPING_SVG, UI } from './icons.js';

// ─────────────────────────────────────────────────────────────
//  helpers
// ─────────────────────────────────────────────────────────────
const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function loadImage(src) {
  return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}

const canvas = $('#stage');
const sound = new Sound();
let shop, treat;

const STEPS = [
  { th: 'ขนม', jp: 'お菓子' },
  { th: 'รสชาติ', jp: '味' },
  { th: 'ท็อปปิ้ง', jp: '飾り' },
];
const LAST = STEPS.length - 1;

const state = {
  phase: 'loading',
  step: 0,
  profile: store.get('mm-profile', null),
  cfg: { type: 'mochi', flavor: 'matcha', eyes: 'none', mouth: 'none', blush: 'none' },
  topping: 'sakura',
  fortune: null,
  snapshot: null,
};

// ─────────────────────────────────────────────────────────────
//  screens
// ─────────────────────────────────────────────────────────────
function show(id, on = true) { $(id).classList.toggle('show', on); }
let toastTimer, coachTimer;
function toast(msg, ms = 1500) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
function coach(msg, ms = 3800) {
  const c = $('#coach'); c.textContent = msg; c.classList.add('show');
  clearTimeout(coachTimer); coachTimer = setTimeout(() => c.classList.remove('show'), ms);
}
function hideCoach() { clearTimeout(coachTimer); $('#coach').classList.remove('show'); }

// ─────────────────────────────────────────────────────────────
//  camera framing
// ─────────────────────────────────────────────────────────────
function safeRect() {
  const W = innerWidth, H = innerHeight;
  const hudH = 64;
  if (state.phase === 'title' || state.phase === 'profile') {
    const card = $('.title-card');
    const top = card ? card.offsetParent ? card.getBoundingClientRect().top : H * 0.6 : H * 0.6;
    const landscapePhone = H < 520 && W > H;
    if (landscapePhone) { const r = card.getBoundingClientRect(); return { x: 0, y: 0, w: r.left - 10, h: H }; }
    if (W >= 900 && W > H) { const ch = card ? card.offsetHeight : 160; return { x: 0, y: 0, w: W, h: H - ch - 30 }; }
    return { x: 0, y: 0, w: W, h: Math.max(H * 0.45, top - 6) };
  }
  if (state.phase === 'play') {
    const p = $('#panel');
    const pw = p.offsetWidth, pl = p.offsetLeft, pt = p.offsetTop;
    if (pw >= W * 0.85) return { x: 0, y: hudH, w: W, h: Math.max(120, pt - hudH + 10) };
    return { x: 0, y: 40, w: pl, h: H - 40 };
  }
  return { x: 0, y: 0, w: W, h: H };
}

function applyFraming(instant = false) {
  if (!shop) return;
  const W = innerWidth, H = innerHeight;
  const a = shop.treatAnchor;
  const d = treat.dims || { w: 1.35, h: 0.85, cy: 0.33, cx: 0 };
  if (state.phase === 'title' || state.phase === 'profile' || state.phase === 'loading') {
    shop.rig.speed = 1.6;
    shop.frame({
      center: new THREE.Vector3(0, W / H < 0.85 ? 1.55 : 1.12, 0.6), w: W / H < 0.85 ? 3.7 : 5.0, h: 3.1,
      dir: new THREE.Vector3(0, 0.08, 1), safe: safeRect(), sway: 0.06, instant,
    });
  } else if (state.phase === 'play') {
    shop.rig.speed = 2.6;
    const k = state.step === LAST ? 1.08 : 1.22;
    shop.frame({
      center: new THREE.Vector3(a.x + d.cx, a.y + d.cy, a.z), w: d.w * k * 1.15, h: d.h * k * 2.0,
      dir: new THREE.Vector3(0, 0.42, 1), safe: safeRect(), sway: 0, instant,
    });
  } else if (state.phase === 'reveal' || state.phase === 'fortune') {
    shop.rig.speed = 2.0;
    shop.frame({
      center: new THREE.Vector3(a.x + d.cx * 0.5, a.y + 0.6, a.z), w: d.w * 1.15, h: 2.2,
      dir: new THREE.Vector3(0, 0.2, 1), safe: { x: 0, y: 0, w: W, h: H }, sway: 0, instant,
    });
  }
}

// ─────────────────────────────────────────────────────────────
//  panel UI
// ─────────────────────────────────────────────────────────────
function flavorList() { return state.cfg.type === 'mochi' ? MOCHI_FLAVORS : DANGO_FLAVORS; }
function currentColor() {
  const f = flavorList().find((x) => x.id === state.cfg.flavor) || flavorList()[0];
  return f.color || f.balls[1];
}

function buildPanel() {
  $('#steps').innerHTML = STEPS.map((s, i) => `<button class="step-chip" data-step="${i}"><span class="n">${i + 1}</span>${s.th}</button>`).join('');
  $('#steps').addEventListener('click', (e) => {
    const b = e.target.closest('.step-chip'); if (!b) return;
    sound.tap(); goStep(+b.dataset.step);
  });
  $('#panelBody').innerHTML = `
    <section class="pane" data-pane="0">
      <h3>เลือกขนม <span class="jp">お菓子</span></h3>
      <div class="grid treat-grid" id="treatGrid">
        <button class="opt big" data-type="mochi">${mochiSVG('#a9cf8c', { size: 84 })}<span class="name">โมจิ</span></button>
        <button class="opt big" data-type="dango">${dangoSVG(undefined, { size: 84 })}<span class="name">ดังโงะ</span></button>
      </div>
    </section>
    <section class="pane" data-pane="1">
      <h3>เลือกรส <span class="jp">味</span></h3>
      <div class="grid flavor-grid" id="flavorGrid"></div>
    </section>
    <section class="pane" data-pane="2">
      <h3>ท็อปปิ้ง <span class="jp">トッピング</span></h3>
      <div class="grid top-grid" id="topGrid"></div>
      <div class="tools">
        <button class="tool" id="btnUndo">${UI.undo}ย้อน <span class="count" id="topCount">0</span></button>
        <button class="tool" id="btnClear">${UI.trash}ล้าง</button>
        <button class="tool" id="btnRandTop">${UI.dice}สุ่ม</button>
      </div>
    </section>`;

  $('#treatGrid').addEventListener('click', (e) => {
    const b = e.target.closest('.opt'); if (!b) return;
    const type = b.dataset.type;
    if (type !== state.cfg.type) {
      state.cfg.type = type;
      state.cfg.flavor = (type === 'mochi' ? MOCHI_FLAVORS : DANGO_FLAVORS)[0].id;
      treat.build(state.cfg);
      renderFlavor(); updateCount();
      applyFraming();
    }
    sound.select(); treat.poke(0.14);
    syncSelections();
  });
  $('#btnUndo').addEventListener('click', () => { if (treat.undo()) { sound.tap(); updateCount(); } });
  $('#btnClear').addEventListener('click', () => { if (treat.stickers.length) { treat.clearToppings(); sound.squish(); updateCount(); } });
  $('#btnRandTop').addEventListener('click', () => {
    for (let i = 0; i < 5; i++) {
      const hit = treat.randomHit();
      if (!hit) continue;
      const kind = TOPPINGS[Math.floor(Math.random() * TOPPINGS.length)].id;
      setTimeout(() => { treat.placeTopping(kind, hit); sound.pop(); updateCount(); }, i * 110);
    }
  });

  renderFlavor(); renderToppings();
}

function renderFlavor() {
  const list = flavorList();
  $('#flavorGrid').innerHTML = list.map((f) => {
    const icon = state.cfg.type === 'mochi'
      ? mochiSVG(f.color, { size: 56 })
      : dangoSVG(f.balls, { size: 56, glaze: f.glaze, cap: f.cap });
    return `<button class="opt" data-flavor="${f.id}">${icon}<span>${f.th}</span><span class="jp">${f.jp}</span></button>`;
  }).join('');
  $('#flavorGrid').onclick = (e) => {
    const b = e.target.closest('.opt'); if (!b) return;
    if (state.cfg.flavor !== b.dataset.flavor) {
      state.cfg.flavor = b.dataset.flavor;
      treat.build(state.cfg);
    }
    treat.poke(0.12); sound.select(); syncSelections();
  };
  syncSelections();
}

function renderToppings() {
  $('#topGrid').innerHTML = TOPPINGS.map((t) => `<button class="opt top" data-top="${t.id}">${TOPPING_SVG[t.id]}<span>${t.th}</span></button>`).join('');
  $('#topGrid').onclick = (e) => {
    const b = e.target.closest('.opt'); if (!b) return;
    state.topping = b.dataset.top; sound.tap(); syncSelections();
  };
  syncSelections();
}

function syncSelections() {
  const set = (sel, attr, val) => document.querySelectorAll(sel).forEach((b) => b.classList.toggle('on', b.dataset[attr] === val));
  set('#treatGrid .opt', 'type', state.cfg.type);
  set('#flavorGrid .opt', 'flavor', state.cfg.flavor);
  set('#topGrid .opt', 'top', state.topping);
}
function updateCount() { const c = $('#topCount'); if (c) c.textContent = treat.stickers.length; }

function goStep(i) {
  state.step = Math.max(0, Math.min(LAST, i));
  document.querySelectorAll('.pane').forEach((p) => p.classList.toggle('on', +p.dataset.pane === state.step));
  document.querySelectorAll('.step-chip').forEach((c) => {
    const n = +c.dataset.step;
    c.classList.toggle('on', n === state.step);
    c.classList.toggle('done', n < state.step);
  });
  $('#panelBody').scrollTop = 0;
  const back = $('#btnBack'), next = $('#btnNext');
  back.innerHTML = state.step === 0 ? `${UI.user}<span>${esc(state.profile?.name || 'ฉัน')}</span>` : `${UI.back}<span>ย้อน</span>`;
  if (state.step === LAST) {
    next.innerHTML = `${UI.scroll}<span>เปิดดวง</span>`;
    next.classList.add('final');
    coach('แตะขนมเพื่อแปะ', 2600);
  } else {
    next.innerHTML = `<span>ถัดไป</span>${UI.arrow}`;
    next.classList.remove('final');
    hideCoach();
  }
  canvas.style.cursor = '';
  applyFraming();
}

// ─────────────────────────────────────────────────────────────
//  flow
// ─────────────────────────────────────────────────────────────
function setPhase(p) {
  state.phase = p;
  document.body.dataset.phase = p;
  show('#title', p === 'title');
  show('#profile', p === 'profile');
  $('#panel').classList.toggle('show', p === 'play');
  show('#hud', p !== 'loading');
  $('#hud').classList.toggle('hide-logo', p !== 'play');
  show('#fortune', p === 'fortune');
  if (p !== 'play') hideCoach();
  requestAnimationFrame(() => applyFraming());
}

function openProfile() {
  const p = state.profile || {};
  $('#inName').value = p.name || '';
  $('#inDay').value = p.day || '';
  $('#inMonth').value = p.month || '';
  $('#formError').textContent = '';
  setPhase('profile');
  setTimeout(() => { if (!matchMedia('(pointer: coarse)').matches) $('#inName').focus(); }, 450);
}

function initProfileForm() {
  $('#inDay').innerHTML = '<option value="" disabled selected>–</option>' + Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
  $('#inMonth').innerHTML = '<option value="" disabled selected>–</option>' + MONTHS_TH.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
  $('#profileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#inName').value.trim();
    const day = +$('#inDay').value, month = +$('#inMonth').value;
    let err = '';
    if (!name) err = 'ใส่ชื่อก่อนนะ';
    else if (!day || !month) err = 'เลือกวันเกิดด้วยนะ';
    else {
      const maxDay = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
      if (day > maxDay) err = `เดือน${MONTHS_TH[month - 1]}มีแค่ ${maxDay} วันนะ`;
    }
    if (err) {
      $('#formError').textContent = err;
      const f = $('#profileForm'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
      sound.squish();
      return;
    }
    state.profile = { name, day, month };
    store.set('mm-profile', state.profile);
    sound.select();
    enterPlay();
  });
}

function enterPlay() {
  setPhase('play');
  goStep(0);
  treat.poke(0.15);
}

async function doReveal() {
  if (state.phase !== 'play') return;
  setPhase('reveal');
  sound.whoosh(false);
  const rt = $('#revealText');
  rt.innerHTML = 'แกะขนม…<small>おみくじ</small>';
  rt.classList.add('show');
  await wait(650);
  await treat.reveal(sound);
  rt.innerHTML = 'ได้โอมิคุจิแล้ว!<small>大当たり</small>';
  state.snapshot = shop.snapshot();
  state.fortune = makeFortune({ ...state.profile, type: state.cfg.type, flavor: state.cfg.flavor });
  renderFortune(state.fortune);
  await wait(900);
  rt.classList.remove('show');
  setPhase('fortune');
  $('#omikuji').scrollTop = 0;
  sound.paper();
  setTimeout(() => sound.stamp(), 1080);
  setTimeout(() => sound.fanfare(true), 1150);
  setTimeout(() => sound.stamp(), 1520);
}

// ข้อมูลขนมที่เลือก (รส, ชื่อขนม, ไอคอน SVG) ใช้ทั้งในใบดวงบนจอและภาพที่บันทึก
function treatInfo(size = 62) {
  const fl = flavorList().find((x) => x.id === state.cfg.flavor) || flavorList()[0];
  const icon = state.cfg.type === 'mochi'
    ? mochiSVG(fl.color, { size })
    : dangoSVG(fl.balls, { size, glaze: fl.glaze, cap: fl.cap });
  const treatName = state.cfg.type === 'mochi' ? 'โมจิ' : 'ดังโงะ';
  return { fl, icon, treatName };
}
function svgToImage(svg) {
  const src = svg.includes('xmlns=') ? svg : svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(src)}`);
}

function renderFortune(f) {
  const { fl, icon, treatName } = treatInfo(62);
  $('#omikuji').innerHTML = `
    <div class="omi-frame">
      <div class="omi-top"><span>第${f.number}番</span><span class="t">御神籤</span><span>二〇二六</span></div>
      <div class="omi-rank">
        <div class="rank-kanji">${f.rank.kanji}</div>
        <div class="rank-read">${f.rank.read} · <span>${f.rank.mean}</span></div>
        <div class="hanko">福</div>
      </div>
      <p class="omi-for">ดวงปี 2026 ที่ผ่านมาของ <b>${esc(f.name)}</b><br>เกิด ${f.birth.day} ${f.birth.monthTh} · เดือน <span class="jp">${f.birth.jp[0]}</span> (${f.birth.jp[1]})</p>
      <div class="omi-divider"><svg width="18" height="18" viewBox="-12 -12 24 24" aria-hidden="true">${[0,1,2,3,4].map((i)=>`<ellipse transform="rotate(${i*72}) translate(0 -5.5)" rx="3.6" ry="5.5" fill="#ffb3c7"/>`).join("")}<circle r="2.4" fill="#ffd45e"/></svg></div>
      <p class="omi-poem">“${f.poem[0]}<br>${f.poem[1]}”</p>
      <p class="omi-tag">${f.rank.tagline}</p>
      <div class="omi-sec"><h4><span class="jp">総合</span>ภาพรวมปี 2026</h4><p>${f.overall}</p></div>
      <div class="omi-months">
        <div class="mchip">ช่วงที่ดวงพุ่งที่สุด<b>${f.peak.from === f.peak.to ? f.peak.from : `${f.peak.from} – ${f.peak.to}`}</b></div>
        <div class="mchip low">ช่วงที่ต้องใช้พลังใจ<b>${f.low.month}</b></div>
      </div>
      <div class="omi-cats">
        ${f.cats.map((c) => `<div class="cat"><span class="k ${c.good ? 'good' : 'soft'}">${c.jp}</span><div><div class="t">${c.th}</div><div class="v">${c.text}</div></div></div>`).join('')}
      </div>
      <div class="omi-flavor">${icon}<div><div class="h">${treatName}รส${fl.th} · พลัง“${f.flavor.trait}”</div><p>${f.flavor.msg}</p></div></div>
      <div class="omi-lucky">
        <div class="lk">สีนำโชค<b><i class="sw" style="background:${f.lucky.color[1]}"></i>${f.lucky.color[0]}</b></div>
        <div class="lk">เลขนำโชค<b>${f.lucky.number}</b></div>
        <div class="lk">ทิศมงคล<b><span class="jp">${f.lucky.dir[0]}</span> ${f.lucky.dir[2]}</b><small>${f.lucky.dir[1]}</small></div>
        <div class="lk">วันมงคล<b>${f.lucky.day}</b></div>
        <div class="lk wide">ของนำโชค<b>${f.lucky.item}</b></div>
      </div>
      <div class="omi-advice">${f.rank.advice}</div>
      <p class="omi-foot">มาจิโมจิ</p>
    </div>`;
  $('#btnSave').innerHTML = `${UI.download}<span>บันทึก</span>`;
  $('#btnAgain').innerHTML = `${UI.replay}<span>เล่นใหม่</span>`;
}

function playAgain() {
  show('#fortune', false);
  treat.endReveal();
  treat.clearToppings();
  sound.whoosh(false);
  enterPlay();
}

function goHome() {
  if (state.phase === 'reveal') return;
  if (state.phase === 'fortune') { treat.endReveal(); }
  show('#share', false);
  sound.tap();
  setPhase('title');
}

let shareBlob = null, shareURL = null;
async function saveCard() {
  sound.tap();
  // รอให้ฟอนต์พร้อมก่อนวาด ไม่งั้นตัวหนังสือบนภาพอาจเป็นฟอนต์สำรอง
  try {
    await Promise.all([
      document.fonts.load('20px "MN Burger"', 'กขค'),
      document.fonts.load('20px "Yusei Magic"', '大吉福御神籤'),
    ]);
    await document.fonts.ready;
  } catch { /* ฟอนต์โหลดไม่ได้ก็วาดต่อด้วยฟอนต์สำรอง */ }
  const info = treatInfo(124);
  const [logo, icon] = await Promise.all([loadImage('assets/logo.png'), svgToImage(info.icon)]);
  const cnv = renderShareCard({
    fortune: state.fortune, logo, icon,
    treatName: info.treatName, flavorName: info.fl.th,
  });
  const blob = await new Promise((res) => cnv.toBlob(res, 'image/png'));
  shareBlob = blob;
  if (shareURL) URL.revokeObjectURL(shareURL);
  shareURL = URL.createObjectURL(blob);
  $('#shareImg').src = shareURL;
  const dl = $('#btnDownload');
  dl.href = shareURL;
  dl.download = `machimochi-${(state.fortune.name || 'omikuji').replace(/[^\p{L}\p{N}_-]+/gu, '')}-2026.png`;
  dl.innerHTML = `${UI.download}<span>ดาวน์โหลด</span>`;
  const file = new File([blob], 'machimochi-omikuji-2026.png', { type: 'image/png' });
  const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
  const sb = $('#btnShare');
  sb.hidden = !canShare;
  sb.innerHTML = '<span>แชร์</span>';
  sb.onclick = async () => { try { await navigator.share({ files: [file], title: 'ดวงปี 2026 จากมาจิโมจิ' }); } catch { /* cancelled */ } };
  show('#share', true);
}

// ─────────────────────────────────────────────────────────────
//  input on the 3D canvas
// ─────────────────────────────────────────────────────────────
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function castAt(x, y) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, shop.camera);
  return raycaster;
}

let ptr = null;
function initPointer() {
  canvas.addEventListener('pointerdown', (e) => {
    if (!shop) return;
    ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, onTreat: false };
    if (state.phase === 'play') ptr.onTreat = !!treat.hitTest(castAt(e.clientX, e.clientY));
    try { canvas.setPointerCapture(e.pointerId); } catch { /* noop */ }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!shop) return;
    if (ptr && ptr.id === e.pointerId) {
      const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
      if (!ptr.moved && Math.hypot(e.clientX - ptr.sx, e.clientY - ptr.sy) > 7) ptr.moved = true;
      if (ptr.moved && state.phase === 'play') { treat.spin(dx, dy); canvas.style.cursor = 'grabbing'; }
      ptr.x = e.clientX; ptr.y = e.clientY;
    } else if (e.pointerType === 'mouse' && (state.phase === 'play' || state.phase === 'title')) {
      const rc = castAt(e.clientX, e.clientY);
      const overTreat = state.phase === 'play' && treat.hitTest(rc);
      const overProp = !overTreat && shop.pick(rc);
      canvas.style.cursor = overTreat ? (state.step === LAST ? 'copy' : 'pointer') : overProp ? 'pointer' : (state.phase === 'play' ? 'grab' : '');
    }
  });
  const end = (e) => {
    if (!ptr || ptr.id !== e.pointerId) return;
    const tap = !ptr.moved;
    ptr = null;
    if (state.phase === 'play') canvas.style.cursor = '';
    if (tap) handleTap(e.clientX, e.clientY);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', (e) => { if (ptr && ptr.id === e.pointerId) ptr = null; });
  canvas.addEventListener('wheel', (e) => { if (state.phase === 'play') { e.preventDefault(); treat.spin(-e.deltaY * 0.6, 0); } }, { passive: false });
}

function handleTap(x, y) {
  const rc = castAt(x, y);
  if (state.phase === 'play' || state.phase === 'title' || state.phase === 'fortune') {
    const hit = treat.hitTest(rc);
    if (hit && state.phase !== 'fortune') {
      if (state.phase === 'play' && state.step === LAST && state.topping) {
        if (treat.placeTopping(state.topping, hit)) { sound.pop(); updateCount(); hideCoach(); }
        else toast('เต็มแล้ว!');
      } else { treat.poke(0.16); sound.squish(); }
      return;
    }
    if (state.phase === 'fortune') return;
    const prop = shop.pick(rc);
    if (prop) prop.onTap();
  }
}

// ─────────────────────────────────────────────────────────────
//  buttons
// ─────────────────────────────────────────────────────────────
function updateMusicIcon() {
  const on = sound.ready && !sound.muted;
  $('#btnMusic').innerHTML = on ? UI.music : UI.musicOff;
  $('#btnMusic').setAttribute('aria-pressed', String(on));
}
function initButtons() {
  $('#btnHome').innerHTML = UI.home;
  $('#btnShareClose').innerHTML = UI.close;
  updateMusicIcon();
  $('#btnStart').addEventListener('click', () => {
    sound.init(); updateMusicIcon();
    sound.select();
    if (state.profile && state.profile.name) enterPlay(); else openProfile();
  });
  $('#btnMusic').addEventListener('click', () => {
    if (!sound.ready) { sound.init(); sound.setMuted(false); } else sound.setMuted(!sound.muted);
    updateMusicIcon();
    toast(sound.muted ? 'ปิดเพลง' : '♪', 900);
  });
  $('#btnHome').addEventListener('click', goHome);
  $('#btnLogo').addEventListener('click', goHome);
  $('#btnBack').addEventListener('click', () => {
    sound.tap();
    if (state.step === 0) openProfile(); else goStep(state.step - 1);
  });
  $('#btnNext').addEventListener('click', () => {
    if (state.step < LAST) { sound.tap(); goStep(state.step + 1); } else doReveal();
  });
  $('#btnAgain').addEventListener('click', playAgain);
  $('#btnSave').addEventListener('click', saveCard);
  $('#btnShareClose').addEventListener('click', () => { sound.tap(); show('#share', false); });
  $('#share').addEventListener('click', (e) => { if (e.target.id === 'share') show('#share', false); });
  $('#profile').addEventListener('click', (e) => { if (e.target.id === 'profile' && state.profile) { enterPlay(); } });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if ($('#share').classList.contains('show')) show('#share', false);
      else if (state.phase === 'profile' && state.profile) enterPlay();
    }
  });
  // first gesture anywhere starts audio context (if user unmuted before)
  addEventListener('pointerdown', () => { if (!sound.ready && state.phase !== 'loading' && !sound.muted && state.phase !== 'title') { sound.init(); updateMusicIcon(); } }, { once: false });
}

// ─────────────────────────────────────────────────────────────
//  boot
// ─────────────────────────────────────────────────────────────
function setProgress(p) { $('#loadbar').style.width = `${Math.round(p * 100)}%`; }

async function boot() {
  setProgress(0.08);
  const jpSample = 'もちやだんご抹茶大福桜苺三色みたらし本日のおすすめおみくじいらっしゃいませ御神籤第番福吉大中小末二〇六総合願望恋愛仕事金運健康待人失物来年へ東西南北睦如弥生卯皐水無文葉長神霜師走月';
  try {
    await Promise.race([
      Promise.all([document.fonts.load('40px "MN Burger"', 'มาจิโมจิ'), document.fonts.load('40px "Yusei Magic"', jpSample)]),
      wait(4000),
    ]);
  } catch { /* fonts optional */ }
  setProgress(0.35);
  const logo = await loadImage('assets/logo.png');
  setProgress(0.55);
  await wait(30);

  const coarse = matchMedia('(pointer: coarse)').matches;
  const lowPower = coarse && Math.min(screen.width, screen.height) < 520;
  try {
    shop = new Shop(canvas, { logoImage: logo, lowPower });
  } catch (err) {
    console.error(err);
    $('.loader-text').textContent = 'อุปกรณ์นี้ยังไม่รองรับ 3D (WebGL) ลองเปิดด้วย Chrome หรือ Safari รุ่นใหม่นะ';
    return;
  }
  shop.onProp = (kind) => {
    if (kind === 'cat') sound.meow();
    else if (kind === 'chime') sound.chime();
    else if (kind === 'lantern') sound.wood && sound.ready && sound.wood(sound.ctx.currentTime, 0.12, 0.7);
    else if (kind === 'noren') sound.whoosh(true);
    else if (kind === 'vending' || kind === 'case') { sound.select(); setTimeout(() => sound.pop(), 160); }
  };
  setProgress(0.75);
  treat = new Treat(shop.scene, sound);
  treat.setPosition(shop.treatAnchor);
  treat.build(state.cfg);
  shop.resize();
  state.phase = 'title';
  applyFraming(true);
  shop.rig.pos.z += 6; shop.rig.pos.y += 2.5; // fly-in
  try { shop.renderer.compile(shop.scene, shop.camera); } catch { /* noop */ }
  setProgress(1);

  buildPanel();
  initProfileForm();
  initButtons();
  initPointer();

  let last = performance.now();
  const clock0 = last;
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - clock0) / 1000;
    shop.update(dt, t);
    treat.update(dt, t);
    shop.render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  await wait(400);
  show('#loading', false);
  setPhase('title');

  let rt;
  addEventListener('resize', () => {
    shop.resize();
    clearTimeout(rt); rt = setTimeout(() => applyFraming(), 60);
    applyFraming();
  });
  // expose for debugging
  window.__mm = { shop, treat, state, sound, goStep, setPhase, doReveal };
}

boot();
