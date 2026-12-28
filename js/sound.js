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
    const a = q > 0.965 ? 1 : 0.45,
      ring = (L, g) => {
        for (const [f, v, t] of L) tone(f * (1 + (Math.random() - 0.5) * 0.01), v * p * a * g, t, 'triangle');
      };
    if (k == 'putter') {
      noise(3200, 1.6, 0.1 + 0.1 * p, 0.012);
      tone(1480, 0.1 + 0.16 * p, 0.045, 'triangle');
      tone(690, 0.08 + 0.14 * p, 0.06);
      tone(230, 0.1 * p, 0.05, 'sine', 0, 140);
      return;
    }
    if (a < 1) {
      noise(720, 1.4, 0.5 * p, 0.07);
      tone(300, 0.16 * p, 0.07, 'triangle', 0, 210);
    }
    if (k == 'driver') {
      noise(3000, 0.5, 1.05 * p, 0.012, 'highpass');
      noise(1700, 0.8, 0.9 * p, 0.034);
      tone(105, 0.95 * p, 0.16, 'sine', 0, 42);
      ring(
        [
          [1320, 0.2, 0.1],
          [2790, 0.17, 0.17],
          [4360, 0.11, 0.24],
          [6050, 0.05, 0.12],
        ],
        1,
      );
      noise(5200, 2.5, 0.12 * p, 0.2, 'bandpass', 0.012);
    } else if (k == 'wood') {
      noise(2500, 0.5, 0.8 * p, 0.013, 'highpass');
      noise(1150, 0.8, 0.8 * p, 0.04);
      tone(98, 0.85 * p, 0.17, 'sine', 0, 42);
      ring(
        [
          [910, 0.2, 0.09],
          [1980, 0.15, 0.12],
          [3150, 0.08, 0.15],
        ],
        1,
      );
      noise(520, 0.7, 0.35 * p, 0.13, 'lowpass', 0.012);
    } else if (k == 'iron') {
      noise(4300, 0.6, 0.95 * p, 0.008, 'highpass');
      noise(2300, 1.1, 0.6 * p, 0.022);
      tone(2620, 0.13 * p * a, 0.038, 'triangle');
      tone(5150, 0.09 * p * a, 0.03, 'triangle');
      tone(128, 0.9 * p, 0.12, 'sine', 0, 48);
      noise(620, 0.6, 0.75 * p, 0.15, 'lowpass', 0.01, 220);
      noise(2600, 0.7, 0.14 * p, 0.2, 'bandpass', 0.05);
    } else {
      noise(3000, 0.7, 0.45 * p + 0.08, 0.01, 'highpass');
      noise(1350, 1, 0.5 * p + 0.08, 0.026);
      tone(108, 0.75 * p + 0.06, 0.13, 'sine', 0, 46);
      tone(1850, 0.07 * p * a, 0.03, 'triangle');
      noise(430, 0.6, 0.75 * p + 0.06, 0.21, 'lowpass', 0.012, 160);
      noise(3700, 0.8, 0.13 * p + 0.02, 0.26, 'bandpass', 0.03, 1800);
    }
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
  splash() {
    noise(900, 0.6, 0.6, 0.7, 'lowpass', 0, 250);
    noise(2600, 0.8, 0.25, 0.45, 'bandpass', 0.06);
  },
  tree() {
    noise(1300, 0.8, 0.5, 0.16);
    noise(3200, 1, 0.3, 0.35, 'bandpass', 0.08);
  },
  cup() {
    [0, 0.07, 0.15].forEach((d, i) => tone(520 - i * 70, 0.3 - i * 0.07, 0.09, 'triangle', d));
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
    if (this.n++ % 8) return;
    const t = audio.currentTime,
      ws = on && hole ? hole.ws : 0,
      g = 0.5 + 0.3 * Math.sin(clock * 0.43) + 0.2 * Math.sin(clock * 1.1 + 2),
      go = W.def && W.def.swirl,
      sea = W.def && W.def.sea;
    this.w.g.gain.setTargetAtTime(on ? (0.035 + ws * 0.0065) * (0.5 + g) * (go ? 1.5 : 1) : 0, t, 0.4);
    this.w.b.frequency.setTargetAtTime(230 + ws * 12 + g * 170, t, 0.4);
    this.h.g.gain.setTargetAtTime(on ? ws * 0.0011 * g * g * (go ? 2 : 1) : 0, t, 0.4);
    this.h.b.frequency.setTargetAtTime(620 + g * 520, t, 0.5);
    let v = 0;
    if (on && !go) {
      const c = camera.position,
        B = W.B;
      if (c.x > B.x0 && c.x < B.x1 && c.z > B.z0 && c.z < B.z1)
        v =
          clamp(1 - W.sd(c.x, c.z).r / (sea ? 140 : 75), 0, 1) ** 2 * (sea ? 0.13 * (0.6 + 0.4 * Math.sin(clock * 0.7)) : 0.075);
    } else if (on) v = 0.05;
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
      this.f.Q.value = 1.4;
      this.g = audio.createGain();
      this.g.gain.value = 0;
      s.connect(this.f).connect(this.g).connect(mixer(audio));
      s.start();
    }
    const q = Math.min(1, v / 11),
      t = audio.currentTime;
    this.g.gain.setTargetAtTime(on ? Math.pow(q, 1.7) * 0.34 : 0, t, 0.018);
    this.f.frequency.setTargetAtTime(260 + q * q * 1900, t, 0.018);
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
