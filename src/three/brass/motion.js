// The movement. Like the memory gimbal it is intermittent: unlock, index one place, lock, expose, dwell.
// Between indexes an escapement keeps the centre wheels ticking. Every small part hangs off one of those two clocks.
import { TAU, STEPS, CHAIN, WHEEL, JAW } from './rotor.js';
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  ss = (x) => {
    x = cl(x);
    return x * x * (3 - 2 * x);
  };
const STEP = TAU / STEPS;
class Spring {
  constructor(k, c, x = 0) {
    this.k = k;
    this.c = c;
    this.x = x;
    this.v = 0;
    this.g = x;
  }
  to(g, dt) {
    this.g = g;
    this.v += (this.k * (g - this.x) - this.c * this.v) * dt;
    this.x += this.v * dt;
    return this.x;
  }
}
export function movement({ still = false, on = () => {} } = {}) {
  const S = {
    t: 0,
    beat: 0,
    ticks: 0,
    place: 0,
    phase: 'dwell',
    clock: 0,
    run: !still,
    want: 0,
    held: new Set(),
    wander: 1,
  };
  const ring = new Spring(62, 13.2),
    esc = new Spring(1500, 46),
    iris = new Spring(70, 11, 1),
    focus = new Spring(60, 10),
    shake = new Spring(900, 16),
    yaw = new Spring(46, 9),
    pitch = new Spring(46, 9),
    eye = new Spring(40, 8.5),
    clips = new Spring(300, 20);
  const list = (n, k, c) => Array.from({ length: n }, () => new Spring(k, c)),
    clamps = list(STEPS, 210, 17),
    straps = list(STEPS, 330, 21),
    keeps = list(STEPS, 240, 16),
    knobs = list(6, 420, 15),
    turns = list(6, 160, 15);
  const D = { S, ring, esc, iris, clamps };
  let look = [0, 0, 0],
    next = 1.2,
    tooth = 0;
  D.advance = () => {
    S.want = Math.min(S.want + 1, 3);
  };
  D.toggle = (i) => {
    S.held.has(i) ? S.held.delete(i) : S.held.add(i);
    on('click');
  };
  const go = (p) => {
    S.phase = p;
    S.clock = 0;
  };
  // a wave runs round the ring from the top: part i answers a little after part i - 1
  const wave = (i, span) => ((i + 0.5) / STEPS) * span;
  D.step = (dt) => {
    S.t += dt;
    S.clock += dt;
    if (S.phase === 'dwell' && (S.want || (S.run && S.clock > 1.9))) {
      if (S.want) S.want--;
      go('unlock');
      on('click');
    } else if (S.phase === 'unlock' && S.clock > 0.75) {
      S.place++;
      go('index');
    } else if (
      S.phase === 'index' &&
      S.clock > 0.35 &&
      Math.abs(ring.x - S.place * STEP) < 0.004 &&
      Math.abs(ring.v) < 0.04
    )
      go('lock');
    else if (S.phase === 'lock' && S.clock > 0.62) {
      go('dwell');
      shake.v += 0.9;
      focus.v += S.place % 2 ? 7 : -7;
      for (const k of knobs) k.v += 2.0;
      on('thud');
    }
    const open = S.phase === 'unlock' || S.phase === 'index',
      since = S.clock,
      out = (i, span, lag = 0) =>
        S.phase === 'unlock'
          ? since > wave(i, span) + lag
          : S.phase === 'index'
            ? true
            : S.phase === 'lock'
              ? since < wave(i, span) - lag + 0.06
              : false;
    ring.to(S.place * STEP, dt);
    const tk = Math.floor(ring.x / (TAU / 150));
    if (tk !== tooth) {
      tooth = tk;
      on('tick');
    }
    for (let i = 0; i < STEPS; i++) {
      const h = S.held.has(i);
      straps[i].to(h || out(i, 0.42) ? 1 : 0, dt);
      clamps[i].to(h || out(i, 0.42, 0.12) ? 1 : 0, dt);
      keeps[i].to(h || out(STEPS - 1 - i, 0.42, 0.06) ? 1 : 0, dt);
    }
    clips.to(open ? 1 : 0, dt);
    iris.to(S.phase === 'dwell' ? 1 : S.phase === 'lock' ? 0.15 : 0, dt);
    focus.to(0, dt);
    shake.to(0, dt);
    // escapement: the balance swings, and each pass through the middle lets one tooth go
    if (!still || S.want || S.phase !== 'dwell') {
      const b = S.beat;
      S.beat += dt * 2.6;
      if (Math.floor(S.beat) !== Math.floor(b)) {
        S.ticks++;
        knobs[S.ticks % 6].v += 2.6;
        turns[S.ticks % 6].g += TAU / 8;
        on('beat');
      }
    }
    esc.to(S.ticks, dt);
    for (const k of knobs) k.to(0, dt);
    for (const k of turns) k.to(k.g, dt);
    next -= dt;
    if (next < 0 && !still) {
      next = 1.3 + Math.random() * 2.4;
      look = [(Math.random() - 0.5) * 0.22, (Math.random() - 0.5) * 0.18, (Math.random() - 0.5) * 0.5];
    }
    yaw.to(look[0], dt);
    pitch.to(look[1], dt);
    eye.to(look[2], dt);
  };
  const wT = TAU / WHEEL.teeth,
    wP = TAU / WHEEL.pinion,
    wC = TAU / CHAIN.teeth,
    pitchC = CHAIN.r * Math.sin(Math.PI / CHAIN.n);
  // angles of the turning parts, counter-clockwise positive
  const wheel = () => (-esc.x * wT) / 2 - ring.x * 0.8;
  const train = () => ring.x * (CHAIN.r / pitchC) * 0.5 - (esc.x * wC) / 4;
  D.lit = () => cl(iris.x);
  D.sweep = () => ring.x;
  D.shake = () => shake.x;
  D.tilt = (l) => (l >= 10 ? [pitch.x, yaw.x] : l >= 8.5 ? [pitch.x * 0.45, yaw.x * 0.45] : [0, 0]);
  // where a moving part sits relative to rest: o = { x, y, z local shift; r turn; px, py pivot of r; rot an extra turn about the rotor's axis; ry lean }
  D.pose = (id, c, i, o, p) => {
    o.x = o.y = o.z = o.r = o.px = o.py = o.rot = o.ry = 0;
    switch (id) {
      case 'clampBase':
        o.y = clamps[i].x * 0.07;
        break;
      case 'jawR':
      case 'jawL': {
        const s = id === 'jawR' ? 1 : -1;
        o.y = clamps[i].x * 0.07;
        o.z = clamps[i].x * 0.03;
        o.r = -s * clamps[i].x * 0.24;
        o.px = JAW[0] * s;
        o.py = JAW[1];
        break;
      }
      case 'strap':
        o.y = straps[i].x * 0.24;
        o.z = straps[i].x * 0.07;
        break;
      case 'keeper':
        o.z = keeps[i].x * 0.11;
        o.y = keeps[i].x * 0.05;
        break;
      case 'latch':
        o.z = keeps[i].x * 0.11;
        o.y = keeps[i].x * 0.05 + ss(keeps[i].x * 1.4) * 0.13;
        break;
      case 'key': {
        const w = S.t * 1.7 - c.i * 0.45 - c.k * 0.55,
          q = Math.max(0, Math.sin(w));
        o.z = still ? 0 : -0.045 * q ** 6 - 0.03 * clamps[c.i].x;
        break;
      }
      case 'chainA':
        o.r = train();
        break;
      case 'chainB':
        o.r = 1.12 * wC - train();
        break;
      case 'bed':
        o.rot = -ring.x;
        break;
      case 'clip':
        o.rot = -ring.x;
        o.y = clips.x * 0.075;
        o.z = clips.x * 0.03;
        break;
      case 'track':
        o.rot = ring.x * 0.5;
        break;
      case 'sleeper':
        o.rot = ring.x * 0.5;
        o.z = still ? 0 : 0.028 * Math.max(0, Math.sin(c.a * 3 - S.t * 2.2)) ** 3;
        break;
      case 'great':
        o.rot = ring.x + (esc.x * TAU) / 46 / 4;
        break;
      case 'ringwheel':
        o.rot = -ring.x * 1.5 - (esc.x * TAU) / 54 / 2;
        break;
      case 'wheel':
        o.rot = wheel();
        break;
      case 'pinion': {
        const u = (c.a + wheel()) / wT - 0.31;
        o.r = wP * (0.81 - u) - c.a - Math.PI - c.rot;
        break;
      }
      case 'runner':
        o.y =
          (c.k - 1) * 0.045 * focus.x * 1.6 +
          0.05 * Math.sin(c.i * Math.PI + S.t * 0.9) * S.wander * (still ? 0 : 1) * (c.k === 1 ? 1 : 0.35) +
          clips.x * (c.k - 1) * 0.05;
        break;
      case 'knob':
        o.z = knobs[i].x * 0.45 - clips.x * 0.04;
        o.r = -turns[i].x;
        break;
      case 'grip':
        o.y = 0.06 * cl(focus.x, -1, 1) + clips.x * 0.07;
        break;
      case 'small':
        o.r = p.rate * (esc.x * 0.35 + ring.x * 2);
        break;
      case 'balance':
        o.r = Math.sin(S.beat * Math.PI) * 1.35;
        break;
      case 'hairspring':
        o.r = Math.sin(S.beat * Math.PI) * 0.55;
        break;
      case 'leaf':
        o.r = cl(iris.x, -0.05, 1.12) * 1.45;
        o.ry = 0.07;
        break;
      case 'dome':
        o.z = (iris.x - 1) * 0.07;
        break;
      case 'hand':
        o.r = (-esc.x * TAU) / 60;
        o.z = (iris.x - 1) * 0.05;
        break;
    }
    return o;
  };
  D.eye = () => eye.x;
  return D;
}

// small synthetic sounds, off until asked for
export function voice() {
  let ac,
    nb,
    live = false;
  const click = (f, q, g, dur) => {
    const s = ac.createBufferSource();
    s.buffer = nb;
    const b = ac.createBiquadFilter();
    b.type = 'bandpass';
    b.frequency.value = f * (0.94 + Math.random() * 0.12);
    b.Q.value = q;
    const v = ac.createGain(),
      t = ac.currentTime;
    v.gain.setValueAtTime(g, t);
    v.gain.exponentialRampToValueAtTime(0.0004, t + dur);
    s.connect(b).connect(v).connect(ac.destination);
    s.start(t, Math.random());
    s.stop(t + dur);
  };
  const V = {
    set(on) {
      live = on;
      if (!on) return;
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const d = nb.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      ac.resume();
    },
    play(k) {
      if (!live || !ac) return;
      if (k === 'tick') click(2100, 7, 0.16, 0.025);
      if (k === 'beat') click(4200, 9, 0.12, 0.02);
      if (k === 'click') click(3200, 5, 0.4, 0.04);
      if (k === 'thud') {
        const o = ac.createOscillator(),
          v = ac.createGain(),
          t = ac.currentTime;
        o.frequency.setValueAtTime(150, t);
        o.frequency.exponentialRampToValueAtTime(48, t + 0.13);
        v.gain.setValueAtTime(0.35, t);
        v.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        o.connect(v).connect(ac.destination);
        o.start();
        o.stop(t + 0.21);
        click(2300, 3, 0.5, 0.06);
      }
    },
  };
  return V;
}
