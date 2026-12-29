// Driftwood: All sound is made here, there are no audio files.
'use strict';

// ===== sound =====
let audio = null,
  noiseBuffer;
const getAudio = () => {
  if (!save.snd) return null;
  if (!audio) {
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      noiseBuffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const d = noiseBuffer.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      setTimeout(warmStrikes, 200);
    } catch (e) {
      return null;
    }
  }
  if (audio.state != 'running') audio.resume().catch(() => {});
  return audio;
};
function noise(f, q, g, t, type = 'bandpass', dl = 0, f2) {
  const a = getAudio();
  if (!a) return;
  const s = a.createBufferSource(),
    b = a.createBiquadFilter(),
    v = a.createGain(),
    n = a.currentTime + dl;
  s.buffer = noiseBuffer;
  b.type = type;
  b.frequency.setValueAtTime(f, n);
  if (f2) b.frequency.exponentialRampToValueAtTime(f2, n + t);
  b.Q.value = q;
  v.gain.setValueAtTime(g, n);
  v.gain.exponentialRampToValueAtTime(0.0005, n + t);
  s.connect(b).connect(v).connect(echoOut(a));
  s.start(n, Math.random() * 0.5);
  s.stop(n + t + 0.02);
}
function tone(f, g, t, type = 'sine', dl = 0, f2) {
  const a = getAudio();
  if (!a) return;
  const o = a.createOscillator(),
    v = a.createGain(),
    n = a.currentTime + dl;
  o.type = type;
  o.frequency.setValueAtTime(f, n);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + t);
  v.gain.setValueAtTime(0.0001, n);
  v.gain.linearRampToValueAtTime(g, n + 0.004);
  v.gain.exponentialRampToValueAtTime(0.0005, n + t);
  o.connect(v).connect(echoOut(a));
  o.start(n);
  o.stop(n + t + 0.02);
}
// ===== club on ball =====
// Each strike is drawn once as a waveform: a very short push (the ball squashing), a few soft notes from the club head that die
// almost at once, a low thump, and for irons the turf. m: [pitch, loudness, seconds to fade]
const STRIKE = {
  driver: {
    push: 0.00026,
    m: [
      [410, 0.4, 0.034],
      [790, 0.62, 0.032],
      [1420, 0.62, 0.028],
      [2340, 0.38, 0.021],
      [3500, 0.16, 0.013],
    ],
    low: [150, 92, 0.3, 0.045],
    turf: 0,
    air: 0.14,
  },
  wood: {
    push: 0.00032,
    m: [
      [370, 0.42, 0.032],
      [700, 0.6, 0.029],
      [1220, 0.48, 0.023],
      [2020, 0.22, 0.016],
    ],
    low: [138, 84, 0.3, 0.045],
    turf: 0.05,
    air: 0.1,
  },
  iron: {
    push: 0.00028,
    m: [
      [340, 0.32, 0.024],
      [930, 0.6, 0.02],
      [1720, 0.52, 0.015],
      [2780, 0.26, 0.009],
    ],
    low: [135, 80, 0.32, 0.038],
    turf: 0.13,
    air: 0.08,
  },
  wedge: {
    push: 0.00042,
    m: [
      [300, 0.34, 0.024],
      [740, 0.52, 0.019],
      [1360, 0.34, 0.013],
    ],
    low: [124, 74, 0.3, 0.036],
    turf: 0.22,
    air: 0.05,
  },
};
function strikeWave(o, sr, rnd = Math.random) {
  const n = (sr * 0.42) | 0,
    y = new Float32Array(n),
    P = Math.max(4, sr * o.push),
    m = o.m.map(([f, v, t]) => [6.2832 * f * (1 + (rnd() - 0.5) * 0.025), v * (0.9 + rnd() * 0.2), t]);
  let ph = 0,
    t1 = 0,
    t2 = 0,
    a1 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr,
      on = 1 - Math.exp(-t / (o.push * 0.9)),
      r = rnd() * 2 - 1;
    // the push itself, one smooth bump
    let v = i < P * 2 ? 0.85 * Math.sin((3.1416 * i) / P) * (1 - i / (P * 2)) : 0;
    for (const [w, g, d] of m) v += g * on * Math.exp(-t / d) * Math.sin(w * t);
    const [f0, f1, g, d] = o.low;
    ph += (6.2832 * (f1 + (f0 - f1) * Math.exp(-t / 0.03))) / sr;
    v += g * (1 - Math.exp(-t / 0.002)) * Math.exp(-t / d) * Math.sin(ph);
    // turf brushed after the ball has gone: soft, low, and it swells in rather than snapping
    t1 += (r - t1) * 0.09;
    t2 += (t1 - t2) * 0.09;
    v += o.turf * 9 * t2 * (1 - Math.exp(-t / 0.012)) * Math.exp(-t / 0.06);
    a1 += (r - a1) * 0.2;
    v += o.air * a1 * Math.exp(-t / 0.02);
    y[i] = v;
  }
  // a little open air: the sound coming back off the ground and the trees, duller and much quieter
  const z = new Float32Array(n);
  for (const [d, g] of [
    [0.019, 0.13],
    [0.037, 0.09],
    [0.071, 0.06],
  ]) {
    const k = (d * (0.94 + rnd() * 0.12) * sr) | 0;
    let l = 0;
    for (let i = k; i < n; i++) z[i] += (l += (y[i - k] - l) * 0.16) * g;
  }
  let top = 0;
  for (let i = 0; i < n; i++) {
    y[i] = Math.tanh((y[i] + z[i]) * 0.9) * Math.min(1, (n - i) / (sr * 0.06));
    top = Math.max(top, Math.abs(y[i]));
  }
  for (let i = 0; i < n; i++) y[i] /= top;
  return y;
}
const strikes = {};
// draw them ahead of time, one at a time, so the first hit never waits for its sound
function warmStrikes() {
  const a = audio;
  if (!a || !save.snd) return;
  for (const k in STRIKE) {
    const L = (strikes[k] ||= []);
    if (L.length >= 3) continue;
    const y = strikeWave(STRIKE[k], a.sampleRate),
      b = a.createBuffer(1, y.length, a.sampleRate);
    b.copyToChannel(y, 0);
    L.push(b);
    return void setTimeout(warmStrikes, 60);
  }
}
function strike(k, p, q) {
  const a = getAudio();
  if (!a) return;
  const o = STRIKE[k] || STRIKE.wedge,
    L = (strikes[k] ||= []);
  // three of each, so two shots in a row are never quite the same
  if (L.length < 3) {
    const y = strikeWave(o, a.sampleRate),
      b = a.createBuffer(1, y.length, a.sampleRate);
    b.copyToChannel(y, 0);
    L.push(b);
  }
  const s = a.createBufferSource(),
    f = a.createBiquadFilter(),
    v = a.createGain(),
    pure = clamp((q - 0.9) / 0.08, 0, 1);
  s.buffer = L[(Math.random() * L.length) | 0];
  // off the middle it is duller and lower; easy swings are softer all round
  s.playbackRate.value = (0.9 + 0.1 * pure) * (0.985 + Math.random() * 0.03);
  f.type = 'lowpass';
  f.frequency.value = (1700 + 6500 * pure) * (0.55 + 0.45 * p);
  f.Q.value = 0.4;
  v.gain.value = (0.14 + 0.6 * p) * (0.8 + 0.2 * pure);
  s.connect(f).connect(v).connect(echoOut(a));
  s.start();
}
const SND = {
  // the slot machine
  ratchet(q) {
    tone(260 + q * 240, 0.14, 0.03, 'square', 0, 180);
    noise(2400, 3, 0.22, 0.02);
  },
  clunk() {
    tone(120, 0.6, 0.16, 'sine', 0, 48);
    noise(900, 0.8, 0.6, 0.07, 'lowpass');
    tone(740, 0.12, 0.08, 'triangle', 0.02, 420);
  },
  slam(i) {
    tone(150 - i * 16, 0.75, 0.2, 'sine', 0, 44);
    noise(1500, 0.7, 0.7, 0.05);
    tone(1180 + i * 160, 0.16, 0.24, 'triangle');
  },
  rise(t, r) {
    tone(170, 0.1 + r * 0.02, t, 'sawtooth', 0, 520 + r * 120);
    for (let i = 0; i < 26; i++)
      noise(1700 + i * 60, 2.5, 0.1 + i * 0.006, 0.03, 'bandpass', t * (1 - Math.pow(1 - i / 26, 1.7)));
  },
  pop() {
    noise(900, 0.7, 0.35, 0.12, 'bandpass', 0, 2600);
    tone(1400 + Math.random() * 900, 0.1, 0.16, 'triangle');
  },
  jackpot(r) {
    [0, 0.09, 0.18, 0.27, 0.36, 0.48, 0.6, 0.72].slice(0, 2 + r * 2).forEach((d, i) => {
      tone(523 * [1, 1.25, 1.5, 2, 2.5, 3, 4, 5][i], 0.17, 0.42, 'triangle', d);
      tone(261 * [1, 1.25, 1.5, 2, 2.5, 3, 4, 5][i], 0.1, 0.42, 'square', d);
    });
    for (let i = 0; i < r * 7; i++) tone(1900 + Math.random() * 1500, 0.07, 0.07, 'triangle', 0.3 + i * 0.055);
  },
  forge(max) {
    tone(96, 0.9, 0.34, 'sine', 0, 36);
    noise(2600, 0.6, 0.85, 0.05, 'highpass');
    [1250, 2140, 3390, 4620].forEach((f, i) => tone(f, 0.2 - i * 0.035, 0.9 - i * 0.13, 'triangle'));
    if (max) [0.25, 0.35, 0.45, 0.6].forEach((d, i) => tone(523 * [1, 1.25, 1.5, 2][i], 0.2, 0.5, 'triangle', d));
  },
  spin() {
    noise(1800, 3, 0.22, 0.2, 'bandpass', 0, 3400);
    tone(1300, 0.06, 0.12, 'sine', 0, 2100);
  },
  grab() {
    noise(2600, 1.2, 0.35, 0.09, 'bandpass', 0, 1200);
  },
  notch(q) {
    tone(520 + q * 700, 0.05, 0.025, 'triangle');
  },
  no() {
    tone(190, 0.12, 0.12, 'triangle', 0, 120);
  },
  hit(k, p, q = 1) {
    if (k == 'putter') {
      noise(3200, 1.6, 0.1 + 0.1 * p, 0.012);
      tone(1480, 0.1 + 0.16 * p, 0.045, 'triangle');
      tone(690, 0.08 + 0.14 * p, 0.06);
      tone(230, 0.1 * p, 0.05, 'sine', 0, 140);
      return;
    }
    strike(k, p, q);
  },
  whoosh(p) {
    noise(500, 1.2, 0.16 * p, 0.24, 'bandpass', 0, 1700);
  },
  rock(p) {
    noise(3600, 1.1, 0.75 * p, 0.018, 'highpass');
    noise(1500, 2.2, 0.6 * p, 0.07);
    tone(1750, 0.13 * p, 0.05, 'triangle', 0, 820);
    tone(165, 0.32 * p, 0.09, 'sine', 0, 90);
  },
  land(l, p) {
    if (l == 'deck') {
      tone(236, 0.42 * p, 0.1, 'triangle', 0, 168);
      tone(610, 0.13 * p, 0.05, 'triangle');
      noise(1100, 1.6, 0.25 * p, 0.05);
      return;
    }
    l == 'bunker'
      ? noise(900, 0.5, 0.4 * p, 0.16, 'lowpass')
      : l == 'green'
        ? tone(150, 0.35 * p, 0.09, 'sine', 0, 80)
        : noise(420, 0.6, 0.45 * p, 0.1, 'lowpass');
  },
  // a ball into still water: a round plop, the bubble after it, a few drops
  splash() {
    tone(210, 0.3, 0.09, 'sine', 0, 95);
    noise(700, 0.5, 0.2, 0.14, 'lowpass', 0, 260);
    tone(340, 0.2, 0.09, 'sine', 0.05, 820);
    tone(520, 0.08, 0.06, 'sine', 0.15, 1050);
    for (let i = 0; i < 4; i++)
      tone(900 + Math.random() * 900, 0.018, 0.035, 'sine', 0.24 + i * 0.07 + Math.random() * 0.05, 1500 + Math.random() * 900);
  },
  tree() {
    noise(1300, 0.8, 0.5, 0.16);
    noise(3200, 1, 0.3, 0.35, 'bandpass', 0.08);
  },
  // one knock of the ball inside the cup. A dying putt is a low, soft tock; a firm one cracks off the back of the liner
  knock(g, f, n = 0) {
    const p = 1 + (Math.random() - 0.5) * 0.12;
    if (!n && f > 0.55) {
      tone(1050 * p, g * 0.5 * f, 0.03, 'triangle', 0, 700);
      noise(2300, 1.4, g * 0.6 * f, 0.02);
    }
    tone((300 + 300 * f + n * 12) * p, g * (0.65 + 0.5 * f), 0.05 + 0.05 * (1 - f), 'triangle', 0, 210 + 130 * f);
    tone((132 + 50 * f) * p, g * 0.5, 0.06, 'sine', 0, 90);
    noise(700 + 1100 * f, 1.8, g * (0.2 + 0.35 * f), 0.025);
  },
  // the whole drop at once, for replays
  cup(v = 1.4) {
    const f = clamp(v / 2.8, 0, 1);
    (f > 0.55 ? [0, 0.05, 0.11, 0.16, 0.22] : [0, 0.11, 0.19]).forEach((d, i) =>
      setTimeout(() => this.knock(0.34 / (1 + i * 0.7), f, i), d * 1000),
    );
  },
  // catching the edge and spinning out
  lip(f) {
    tone(820, 0.1 + 0.1 * f, 0.04, 'triangle', 0, 560);
    tone(500, 0.08, 0.05, 'triangle', 0.045, 360);
    noise(1600, 1.6, 0.08 * f, 0.03);
  },
  // the flagstick: a tap for a ball that trickles into it, a clang and a rattle for one that flies in
  pole(v) {
    const f = clamp(v / 18, 0.12, 1);
    noise(2400, 1, 0.3 * f, 0.012);
    tone(760, 0.2 + 0.14 * f, 0.05 + 0.1 * f, 'triangle', 0, 700);
    tone(1490, 0.05 + 0.17 * f, 0.06 + 0.3 * f, 'triangle');
    if (f > 0.35) tone(2540, 0.1 * f, 0.22 * f, 'triangle');
    for (let i = 1; i < 1 + 5 * f; i++) tone(620 + (i % 2) * 90, (0.1 * f) / i, 0.028, 'triangle', 0.05 + i * 0.062);
  },
  coin() {
    [0, 0.08, 0.16].forEach((d, i) => tone(880 * [1, 1.26, 1.5][i], 0.14, 0.22, 'triangle', d));
  },
  t0: 0,
  tick() {
    const n = performance.now();
    if (n - this.t0 < 450) return;
    this.t0 = n;
    tone(330, 0.16, 0.055, 'sine', 0, 190);
    noise(1500, 1.1, 0.1, 0.028);
  },
  reel() {
    tone(720, 0.045, 0.03, 'triangle');
    noise(2600, 2, 0.05, 0.012);
  },
  boom() {
    tone(70, 0.4, 0.5, 'sine', 0, 30);
    noise(500, 0.5, 0.35, 0.6, 'lowpass', 0, 120);
    noise(3800, 0.8, 0.1, 0.7, 'bandpass', 0.12, 1500);
  },
  win(r) {
    [0, 0.1, 0.2, 0.3, 0.42].slice(0, 3 + r).forEach((d, i) => tone(523 * [1, 1.25, 1.5, 2, 2.5][i], 0.18, 0.35, 'triangle', d));
  },
  bird(hn = 0) {
    const r = Math.random(),
      g = 0.01 + Math.random() * 0.014;
    // the home course: one small bird somewhere off in the oaks, then quiet again
    if (hn == 5) {
      const q = 0.004 + Math.random() * 0.005,
        f = 2500 + Math.random() * 700;
      if (r < 0.4)
        [0, 0.2, 0.36]
          .slice(0, 2 + (r < 0.15))
          .forEach((d, i) => tone(f * [1.18, 0.98, 0.96][i], q, 0.15, 'sine', d, f * [1.14, 0.95, 0.93][i]));
      else if (r < 0.75)
        for (let i = 0; i < 4; i++)
          tone(f * (1.25 - i * 0.05), q * (0.6 + i * 0.13), 0.07, 'sine', i * 0.11, f * (1.4 - i * 0.05));
      else
        [0, 0.62, 1.05].forEach((d, i) =>
          tone([430, 400, 395][i], q * 1.7, [0.42, 0.32, 0.36][i], 'sine', d, [505, 388, 380][i]),
        );
      return;
    }
    if (hn == 1) {
      if (r < 0.6) {
        birdCall(3100, g * 0.9, 0.85, 1900, 'sawtooth');
      } else for (let i = 0; i < 3; i++) noise(900, 5, g * 2.6, 0.16, 'bandpass', i * 0.26, 620);
      return;
    }
    if (hn == 2 && r < 0.62) {
      birdCall(pick([2350, 2780, 3140, 3520]), g * 1.5, 1.5, 0, 'sine', 19);
      return;
    }
    if (hn == 2 && r < 0.75) {
      for (let i = 0; i < 13; i++) noise(1250, 4, g * 3 * (1 - i * 0.05), 0.03, 'bandpass', i * 0.055);
      return;
    }
    if (hn == 0 && r < 0.35) {
      for (let i = 0; i < 9; i++)
        tone(3300 + 700 * Math.sin(i * 1.9) + Math.random() * 300, g * 0.8, 0.07, 'sine', i * 0.085, 2900 + Math.random() * 900);
      return;
    }
    if (hn == 3) {
      if (r < 0.35) birdCall(2500, g * 0.8, 1.1, 1500, 'sawtooth');
      else if (r < 0.7) for (let i = 0; i < 4; i++) tone(1500, g * 0.8, 0.16, 'sine', i * 0.24, 1050);
      return;
    }
    if (hn == 4) {
      for (let i = 0; i < 22; i++) tone(4300, g * 0.35, 0.022, 'triangle', i * 0.045 + ((i / 7) | 0) * 0.25);
      return;
    }
    const f = 2600 + Math.random() * 1500,
      n = (2 + Math.random() * 4) | 0;
    for (let i = 0; i < n; i++) tone(f * (1 + 0.12 * (i % 2)), g, 0.09, 'sine', i * 0.13, f * (0.8 + Math.random() * 0.4));
  },
};

// a long call that swells and fades, with an optional trill
function birdCall(f, g, t, f2, type = 'sine', tr = 0) {
  const a = getAudio();
  if (!a) return;
  const o = a.createOscillator(),
    v = a.createGain(),
    b = a.createBiquadFilter(),
    n = a.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(f, n);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + t);
  b.type = 'lowpass';
  b.frequency.value = 4200;
  v.gain.setValueAtTime(0.0001, n);
  v.gain.linearRampToValueAtTime(g, n + t * 0.3);
  v.gain.linearRampToValueAtTime(0.0001, n + t);
  if (tr) {
    const l = a.createOscillator(),
      q = a.createGain();
    l.frequency.value = tr;
    q.gain.value = 26;
    l.connect(q).connect(o.frequency);
    l.start(n);
    l.stop(n + t);
  }
  o.connect(b).connect(v).connect(echoOut(a));
  o.start(n);
  o.stop(n + t + 0.02);
}
// wind in the trees and the river, always there and always moving
const AMBIENCE = {
  w: null,
  n: 0,
  mk(type, f, q) {
    const s = audio.createBufferSource(),
      b = audio.createBiquadFilter(),
      g = audio.createGain();
    s.buffer = noiseBuffer;
    s.loop = true;
    s.loopStart = Math.random() * 0.3;
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    g.gain.value = 0;
    s.connect(b).connect(g).connect(mixer(audio));
    s.start();
    return { g, b };
  },
  set(on) {
    if (!audio || !save.snd) {
      if (this.w) for (const k of ['w', 'h', 'r']) this[k].g.gain.value = 0;
      return;
    }
    if (!this.w) {
      this.w = this.mk('lowpass', 300, 0.4);
      this.h = this.mk('bandpass', 900, 2.2);
      this.r = this.mk('bandpass', 1050, 0.5);
    }
    if (on && this.n++ % 8) return;
    const t = audio.currentTime,
      ws = on && hole ? hole.ws : 0,
      g = 0.5 + 0.3 * Math.sin(clock * 0.43) + 0.2 * Math.sin(clock * 1.1 + 2),
      go = W.def && W.def.swirl,
      sea = W.def && W.def.sea,
      // lakes and ponds make no sound of their own, and the home course is nearly still
      calm = W.def && W.def.real ? 0.16 : 1,
      still = W.def && (W.def.real || /lake|pond|marsh|oasis/i.test(W.def.wet || W.def.name));
    this.w.g.gain.setTargetAtTime(on ? (0.035 + ws * 0.0065) * (0.5 + g) * (go ? 1.5 : 1) * calm : 0, t, 0.4);
    this.w.b.frequency.setTargetAtTime(230 + ws * 12 + g * 170, t, 0.4);
    this.h.g.gain.setTargetAtTime(on ? ws * 0.0011 * g * g * (go ? 2 : 1) * (calm < 1 ? 0 : 1) : 0, t, 0.4);
    this.h.b.frequency.setTargetAtTime(620 + g * 520, t, 0.5);
    let v = 0;
    if (on && still) v = 0;
    else if (on && !go) {
      const c = camera.position,
        B = W.B;
      if (c.x > B.x0 && c.x < B.x1 && c.z > B.z0 && c.z < B.z1)
        v = clamp(1 - W.sd(c.x, c.z).r / (sea ? 140 : 75), 0, 1) ** 2 * (sea ? 0.13 * (0.6 + 0.4 * Math.sin(clock * 0.7)) : 0.04);
    } else if (on) v = 0.03;
    this.r.g.gain.setTargetAtTime(v, t, 0.5);
  },
};
// air rushing past the club head: one looping noise whose pitch and volume ride on head speed
const WHOOSH = {
  g: null,
  f: null,
  set(v, on) {
    if (!audio || !save.snd) {
      if (this.g) this.g.gain.value = 0;
      return;
    }
    if (!this.g) {
      const s = audio.createBufferSource();
      s.buffer = noiseBuffer;
      s.loop = true;
      this.f = audio.createBiquadFilter();
      this.f.type = 'bandpass';
      this.f.Q.value = 0.7;
      this.g = audio.createGain();
      this.g.gain.value = 0;
      s.connect(this.f).connect(this.g).connect(mixer(audio));
      s.start();
    }
    const q = Math.min(1, v / 11),
      t = audio.currentTime;
    this.g.gain.setTargetAtTime(on ? Math.pow(q, 2) * 0.13 : 0, t, 0.018);
    this.f.frequency.setTargetAtTime(200 + q * q * 700, t, 0.018);
  },
};
// the waterfall gets louder the closer the camera is
const fallPos = new THREE.Vector3(),
  WATERFALL = {
    g: null,
    set() {
      const f = W.def && W.def.fall,
        v =
          f && save.snd && audio
            ? clamp(1.25 - camera.position.distanceTo(fallPos.set(f.x, W.WL + 8, -(f.d1 + 8))) / 210, 0, 1) ** 2 * 0.32
            : 0;
      if (!this.g) {
        if (!v) return;
        const s = audio.createBufferSource(),
          b = audio.createBiquadFilter();
        s.buffer = noiseBuffer;
        s.loop = true;
        b.type = 'lowpass';
        b.frequency.value = 820;
        this.g = audio.createGain();
        this.g.gain.value = 0;
        s.connect(b).connect(this.g).connect(mixer(audio));
        s.start();
      }
      this.g.gain.setTargetAtTime(v, audio.currentTime, 0.25);
    },
    off() {
      if (this.g) this.g.gain.setTargetAtTime(0, audio.currentTime, 0.1);
    },
  };
let mixBus = null;
function mixer(a) {
  if (!mixBus) {
    const c = a.createDynamicsCompressor(),
      g = a.createGain();
    c.threshold.value = -16;
    c.ratio.value = 5;
    c.attack.value = 0.002;
    c.release.value = 0.12;
    g.gain.value = 1.5;
    g.connect(c).connect(a.destination);
    mixBus = g;
  }
  return mixBus;
}
let echoBus = null;
function echoOut(a) {
  const o = mixer(a);
  if (!(W.n == 15 && ['aim', 'swing', 'fly', 'rest', 'done', 'intro', 'replay'].includes(mode))) return o;
  if (!echoBus) {
    const i = a.createGain(),
      b = a.createBiquadFilter(),
      g = a.createGain();
    b.type = 'lowpass';
    b.frequency.value = 1900;
    i.connect(o);
    for (const [t, v] of [
      [0.31, 0.34],
      [0.47, 0.2],
    ]) {
      const d = a.createDelay(1),
        f = a.createGain();
      d.delayTime.value = t;
      f.gain.value = v;
      i.connect(d);
      d.connect(b);
      d.connect(f);
      f.connect(d);
    }
    g.gain.value = 0.55;
    b.connect(g).connect(o);
    echoBus = i;
  }
  return echoBus;
}
const buzz = ms => {
  try {
    navigator.vibrate?.(ms);
  } catch (e) {}
  try {
    const a = document.activeElement;
    $('hap').click();
    if (a && a != document.activeElement && a != document.body) a.focus({ preventScroll: true });
  } catch (e) {}
};
