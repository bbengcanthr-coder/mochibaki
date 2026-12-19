// ─────────────────────────────────────────────────────────────
//  Machi Mochi · Sound
//  เพลงและเสียงประกอบทั้งหมดสังเคราะห์สดด้วย Web Audio
//  (โคโตะ = Karplus-Strong pluck, กล่องดนตรี = bell, ไทโกะเบาๆ)
// ─────────────────────────────────────────────────────────────

const NOTE_INDEX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function freq(name) {
  const m = /^([A-G])(#?)(\d)$/.exec(name);
  if (!m) return 0;
  const midi = (parseInt(m[3], 10) + 1) * 12 + NOTE_INDEX[m[1]] + (m[2] ? 1 : 0);
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// เมโลดี้สเกล "โย" (G A B D E) — ฟีลญี่ปุ่นสดใส  · 8 ช่องต่อห้อง (โน้ตเขบ็ตหนึ่งชั้น)
const MELODY = [
  // A
  'D5 . B4 D5 E5 - D5 .', 'B4 . A4 B4 G4 - - .', 'A4 . G4 A4 B4 - D5 -', 'A4 - - . E4 G4 A4 .',
  'D5 . B4 D5 E5 - G5 -', 'E5 . D5 E5 B4 - - .', 'A4 B4 D5 . E5 D5 B4 A4', 'G4 - - - . . D5 .',
  // B
  'E5 G5 E5 D5 . E5 - .', 'D5 B4 D5 . G4 - - .', 'A4 B4 D5 E5 D5 B4 A4 .', 'A4 - - . D5 . E5 .',
  'G5 - E5 . D5 E5 G5 .', 'D5 - B4 . A4 B4 D5 .', 'E5 D5 B4 A4 G4 A4 B4 D5', 'G4 - - - . B4 D5 .',
];
const CHORDS = ['G', 'Em', 'C', 'D', 'G', 'Em', 'C', 'G', 'C', 'G', 'Am', 'D', 'C', 'G', 'Am', 'G'];
const CHORD_NOTES = {
  G: ['G3', 'B3', 'D4'], Em: ['E3', 'G3', 'B3'], C: ['C3', 'E3', 'G3'],
  D: ['D3', 'F#3', 'A3'], Am: ['A2', 'C3', 'E3'],
};
const BASS = { G: ['G2', 'D3'], Em: ['E2', 'B2'], C: ['C3', 'G2'], D: ['D3', 'A2'], Am: ['A2', 'E3'] };

function parseMelody() {
  const events = [];
  MELODY.forEach((bar, b) => {
    const toks = bar.trim().split(/\s+/);
    toks.forEach((t, i) => {
      if (t === '.' || t === '-') return;
      let len = 1;
      for (let j = i + 1; j < toks.length && toks[j] === '-'; j++) len++;
      events.push({ step: b * 8 + i, note: t, len });
    });
  });
  return events;
}

const safeStore = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = safeStore.get('mm-muted') === '1';
    this.ksCache = new Map();
    this.melody = parseMelody();
    this.bpm = 94;
    this.step = 0;
    this.loop = 0;
    this.nextTime = 0;
    this.timer = null;
  }

  get ready() { return !!this.ctx; }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());

    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.2;
    this.master.connect(comp).connect(ctx.destination);

    this.music = ctx.createGain(); this.music.gain.value = 0.5;
    this.sfx = ctx.createGain(); this.sfx.gain.value = 0.75;
    this.music.connect(this.master);
    this.sfx.connect(this.master);

    // reverb แบบห้องไม้เล็กๆ
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.makeImpulse(2.6);
    const wet = ctx.createGain(); wet.gain.value = 0.32;
    this.reverb.connect(wet).connect(this.master);
    this.musicSend = ctx.createGain(); this.musicSend.gain.value = 0.55;
    this.music.connect(this.musicSend).connect(this.reverb);
    this.sfxSend = ctx.createGain(); this.sfxSend.gain.value = 0.35;
    this.sfx.connect(this.sfxSend).connect(this.reverb);

    // white noise buffer
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend(); else this.ctx.resume();
    });

    this.startMusic();
  }

  setMuted(m) {
    this.muted = m;
    safeStore.set('mm-muted', m ? '1' : '0');
    if (this.ctx) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(m ? 0 : 0.9, t, 0.08);
    }
  }

  makeImpulse(sec) {
    const ctx = this.ctx, sr = ctx.sampleRate, len = Math.floor(sr * sec);
    const buf = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const n = Math.random() * 2 - 1;
        lp += (n - lp) * 0.35; // นุ่มลง
        d[i] = lp * Math.pow(1 - i / len, 2.6) * (i < sr * 0.012 ? i / (sr * 0.012) : 1);
      }
    }
    return buf;
  }

  // ── instruments ───────────────────────────────────────────
  ksBuffer(f, bright = 0.45) {
    const key = `${f.toFixed(2)}|${bright}`;
    if (this.ksCache.has(key)) return this.ksCache.get(key);
    const ctx = this.ctx, sr = ctx.sampleRate;
    const dur = f < 200 ? 2.2 : 1.7;
    const N = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, N, sr);
    const d = buf.getChannelData(0);
    const p = Math.max(2, Math.round(sr / f));
    const line = new Float32Array(p);
    let last = 0;
    for (let i = 0; i < p; i++) { const r = Math.random() * 2 - 1; last += (r - last) * bright; line[i] = last; }
    let idx = 0, peak = 0;
    const decay = f < 200 ? 0.9975 : 0.9962;
    for (let i = 0; i < N; i++) {
      const a = line[idx], b = line[(idx + 1) % p];
      d[i] = a;
      line[idx] = decay * 0.5 * (a + b);
      idx = (idx + 1) % p;
      if (Math.abs(a) > peak) peak = Math.abs(a);
    }
    const fade = Math.floor(sr * 0.25);
    for (let i = 0; i < N; i++) {
      d[i] /= peak || 1;
      if (i > N - fade) d[i] *= (N - i) / fade;
    }
    this.ksCache.set(key, buf);
    return buf;
  }

  koto(t, note, vol = 0.3, pan = 0, dest = this.music) {
    const f = typeof note === 'number' ? note : freq(note);
    const src = this.ctx.createBufferSource();
    src.buffer = this.ksBuffer(f);
    const g = this.ctx.createGain(); g.gain.value = vol;
    const tone = this.ctx.createBiquadFilter(); tone.type = 'peaking'; tone.frequency.value = 2400; tone.gain.value = 3;
    const pn = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    src.connect(tone).connect(g);
    if (pn) { pn.pan.value = pan; g.connect(pn).connect(dest); } else g.connect(dest);
    src.start(t);
  }

  bell(t, note, vol = 0.18, dur = 1.4, dest = this.music) {
    const ctx = this.ctx;
    const f = typeof note === 'number' ? note : freq(note);
    const partials = [[1, 1, dur], [2.0, 0.28, dur * 0.5], [4.07, 0.12, dur * 0.25], [5.2, 0.05, dur * 0.15]];
    for (const [ratio, amp, d] of partials) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * amp, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(dest);
      o.start(t); o.stop(t + d + 0.05);
    }
  }

  pad(t, notes, dur, vol = 0.035) {
    const ctx = this.ctx;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.45);
    g.gain.setValueAtTime(vol, t + dur - 0.35);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.2);
    lp.connect(g).connect(this.music);
    for (const n of notes) {
      for (const det of [-6, 6]) {
        const o = ctx.createOscillator(); o.type = 'triangle';
        o.frequency.value = freq(n) * 2; o.detune.value = det;
        o.connect(lp); o.start(t); o.stop(t + dur + 0.3);
      }
    }
  }

  wood(t, vol = 0.1, pitch = 1) {
    const ctx = this.ctx;
    for (const [f, a] of [[1150 * pitch, 1], [1720 * pitch, 0.5]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol * a, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(g).connect(this.music); o.start(t); o.stop(t + 0.1);
    }
  }

  taiko(t, vol = 0.22, dest = this.music) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(58, t + 0.18);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(g).connect(dest); o.start(t); o.stop(t + 0.5);
    this.noise(t, 0.03, vol * 0.25, 'bandpass', 700, dest);
  }

  noise(t, dur, vol, type = 'highpass', f = 6000, dest = this.music, q = 0.7) {
    const ctx = this.ctx;
    const s = ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.value = f; flt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(flt).connect(g).connect(dest);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  // ── sequencer ─────────────────────────────────────────────
  startMusic() {
    if (this.timer) return;
    this.nextTime = this.ctx.currentTime + 0.15;
    this.step = 0;
    this.timer = setInterval(() => this.schedule(), 25);
  }

  schedule() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const stepDur = 60 / this.bpm / 2;
    while (this.nextTime < ctx.currentTime + 0.12) {
      this.playStep(this.step, this.nextTime, stepDur);
      this.nextTime += stepDur * (this.step % 2 === 0 ? 1.04 : 0.96); // swing เล็กน้อย
      this.step++;
      if (this.step >= 128) { this.step = 0; this.loop++; }
    }
  }

  playStep(step, t, sd) {
    const bar = Math.floor(step / 8), s = step % 8;
    const chord = CHORDS[bar];
    const sectionB = bar >= 8;
    const alt = this.loop % 2 === 1;

    // melody
    for (const ev of this.melody) {
      if (ev.step !== step) continue;
      const useBell = sectionB !== alt;
      if (useBell) {
        this.bell(t, ev.note, 0.16, 0.9 + ev.len * sd);
        if (alt) this.koto(t, freq(ev.note) / 2, 0.12, -0.2);
      } else {
        this.koto(t, ev.note, 0.34, 0.15);
        if (ev.len >= 3) this.koto(t + sd * 0.5, ev.note, 0.1, 0.15); // tremolo แบบโคโตะ
      }
    }
    // bass + arpeggio
    const b = BASS[chord];
    if (s === 0) this.koto(t, b[0], 0.3, -0.25);
    if (s === 4) this.koto(t, b[1], 0.2, -0.25);
    const cn = CHORD_NOTES[chord];
    if (s === 2 || s === 5 || s === 7) this.koto(t, freq(cn[(s + bar) % 3]) * 2, 0.07, -0.4);
    // pad
    if (s === 0) this.pad(t, cn, sd * 8);
    // percussion
    if (s === 0) this.taiko(t, bar % 4 === 0 ? 0.2 : 0.12);
    if (s === 5 && bar % 2 === 1) this.taiko(t, 0.08);
    if (s === 2 || s === 6) this.wood(t, 0.05, s === 6 ? 0.82 : 1);
    this.noise(t, 0.035, s % 2 ? 0.02 : 0.01, 'highpass', 7000);
    // กระดิ่งลมทุก 4 ห้อง
    if (s === 3 && bar % 4 === 3) {
      ['B5', 'D6', 'E6'].forEach((n, i) => this.bell(t + i * 0.09, n, 0.035, 1.6));
    }
  }

  // ── sound effects ─────────────────────────────────────────
  _t() { return this.ctx ? this.ctx.currentTime + 0.005 : 0; }

  tap() {
    if (!this.ctx) return; const t = this._t();
    const o = this.ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(880, t + 0.06);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(this.sfx); o.start(t); o.stop(t + 0.15);
  }

  select() {
    if (!this.ctx) return; const t = this._t();
    this.bell(t, 'E6', 0.12, 0.5, this.sfx);
    this.bell(t + 0.07, 'B6', 0.09, 0.6, this.sfx);
  }

  pop() {
    if (!this.ctx) return; const t = this._t();
    const o = this.ctx.createOscillator(); o.type = 'sine';
    const f0 = 320 + Math.random() * 120;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 3.2, t + 0.07);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    o.connect(g).connect(this.sfx); o.start(t); o.stop(t + 0.16);
    this.noise(t, 0.03, 0.05, 'bandpass', 3000, this.sfx);
  }

  squish() {
    if (!this.ctx) return; const t = this._t();
    const o = this.ctx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(260, t);
    o.frequency.exponentialRampToValueAtTime(120, t + 0.12);
    o.frequency.exponentialRampToValueAtTime(330, t + 0.26);
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(lp).connect(g).connect(this.sfx); o.start(t); o.stop(t + 0.35);
  }

  whoosh(up = true) {
    if (!this.ctx) return; const t = this._t();
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(up ? 400 : 2400, t);
    f.frequency.exponentialRampToValueAtTime(up ? 2600 : 380, t + 0.45);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    s.connect(f).connect(g).connect(this.sfx); s.start(t); s.stop(t + 0.55);
  }

  paper() {
    if (!this.ctx) return; const t = this._t();
    for (let i = 0; i < 6; i++) this.noise(t + i * 0.045 + Math.random() * 0.02, 0.05, 0.07, 'bandpass', 2500 + Math.random() * 2500, this.sfx, 1.2);
  }

  shake() {
    if (!this.ctx) return; const t = this._t();
    for (let i = 0; i < 8; i++) this.wood(t + i * 0.09, 0.05, 0.6 + (i % 2) * 0.2);
  }

  stamp() {
    if (!this.ctx) return; const t = this._t();
    this.taiko(t, 0.5, this.sfx);
  }

  fanfare(big = true) {
    if (!this.ctx) return; const t = this._t();
    const arp = ['G4', 'B4', 'D5', 'E5', 'G5', 'B5', 'D6'];
    arp.forEach((n, i) => this.koto(t + i * 0.06, n, 0.3, (i / arp.length) - 0.5, this.sfx));
    if (big) ['G5', 'B5', 'D6', 'G6'].forEach((n, i) => this.bell(t + 0.45 + i * 0.03, n, 0.1, 2.2, this.sfx));
    this.taiko(t + 0.42, 0.35, this.sfx);
  }

  meow() {
    if (!this.ctx) return; const t = this._t();
    const o = this.ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(700, t); o.frequency.linearRampToValueAtTime(980, t + 0.12);
    o.frequency.linearRampToValueAtTime(620, t + 0.35);
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 3;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(bp).connect(g).connect(this.sfx); o.start(t); o.stop(t + 0.45);
  }

  chime() {
    if (!this.ctx) return; const t = this._t();
    ['E6', 'G6', 'B6', 'D7'].forEach((n, i) => this.bell(t + i * 0.11 + Math.random() * 0.03, n, 0.06, 2.0, this.sfx));
  }
}
