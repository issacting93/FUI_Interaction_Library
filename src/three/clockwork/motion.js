// The movement. Choosing a record runs one cycle: unlock, turn the wheel, lock, load. An escapement ticks underneath all the time.
import { TAU } from './kit.js';
import { N, TRAIN, JAW } from './wheel.js';
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  ss = (x) => {
    x = cl(x);
    return x * x * (3 - 2 * x);
  };
const STEP = TAU / N;
class Spring {
  constructor(k, c, x = 0) {
    this.k = k;
    this.c = c;
    this.x = x;
    this.v = 0;
  }
  to(g, dt) {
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
    phase: 'dwell',
    clock: 0,
    place: 0,
    want: null,
    turns: 0,
    steam: 0,
    load: 1,
    shown: 0,
  };
  const ring = new Spring(58, 14.4),
    hand = new Spring(30, 9.5),
    esc = new Spring(1500, 46),
    iris = new Spring(64, 12.5, 0),
    plug = new Spring(260, 19, 0),
    claws = new Spring(150, 14, 0),
    shake = new Spring(900, 16),
    yaw = new Spring(40, 10),
    pitch = new Spring(40, 10);
  const jaws = Array.from({ length: N }, () => new Spring(230, 16)),
    D = { S, ring, iris, plug };
  let tooth = 0,
    aim = [0, 0],
    swapped = true;
  const mod = (i) => ((i % N) + N) % N,
    go = (p) => {
      S.phase = p;
      S.clock = 0;
    };
  // take the short way round
  D.pick = (i) => {
    const base = S.want ?? S.place;
    let d = mod(i - base);
    if (d > N / 2) d -= N;
    if (d) S.want = base + d;
  };
  D.current = () => mod(S.want ?? S.place);
  D.top = () => mod(S.place);
  D.look = (x, y) => {
    aim = [x, y];
  };
  D.settle = () => {
    if (S.want !== null) {
      S.place = S.want;
      S.want = null;
    }
    ring.x = S.place * STEP;
    ring.v = 0;
    iris.x = 1;
    plug.x = 1;
    S.phase = 'dwell';
    S.load = 1;
    D.onswap(D.top());
  };
  D.onswap = () => {};
  D.step = (dt) => {
    S.t += dt;
    S.clock += dt;
    if (S.phase === 'dwell' && S.want !== null) {
      go('unlock');
      on('click');
      S.steam = 1;
      swapped = false;
    } else if (S.phase === 'unlock' && S.clock > 0.45) {
      S.turns += Math.sign(S.want - S.place);
      S.place = S.want;
      S.want = null;
      go('turn');
    } else if (S.phase === 'turn') {
      if (S.want !== null) {
        S.place = S.want;
        S.want = null;
      }
      if (!swapped && iris.x < 0.03) {
        swapped = true;
      }
      if (S.clock > 0.4 && swapped && Math.abs(ring.x - S.place * STEP) < 0.004 && Math.abs(ring.v) < 0.05) {
        D.onswap(D.top());
        go('lock');
      }
    } else if (S.phase === 'lock' && S.clock > 0.36) {
      go('load');
      shake.v += 1;
      on('thud');
      S.steam = 0.7;
    } else if (S.phase === 'load' && S.clock > 0.55) go('dwell');
    const busy = S.phase === 'unlock' || S.phase === 'turn',
      shut = busy || S.phase === 'lock' || (S.phase === 'load' && S.clock < 0.18);
    S.load = S.phase === 'dwell' ? 1 : S.phase === 'load' ? cl(S.clock / 0.55) : 0;
    ring.to(S.place * STEP, dt);
    hand.to((S.turns * TAU) / 3, dt);
    const tk = Math.floor(ring.x / (STEP / 6));
    if (tk !== tooth) {
      tooth = tk;
      on('tick');
    }
    const top = mod(Math.round(ring.x / STEP));
    for (let i = 0; i < N; i++)
      jaws[i].to(i === top && (S.phase === 'lock' || S.phase === 'load' || S.phase === 'dwell') ? 1 : 0, dt);
    iris.to(shut ? -0.02 : 1, dt);
    plug.to(busy ? 0 : 1, dt);
    claws.to(busy || S.phase === 'lock' ? 1 : 0, dt);
    shake.to(0, dt);

    if (!still || busy || S.phase !== 'dwell') {
      const b = S.beat;
      S.beat += dt * 2.4;
      if (Math.floor(S.beat) !== Math.floor(b)) {
        S.ticks++;
        on('beat');
      }
    }
    esc.to(S.ticks, dt);
    yaw.to(aim[0], dt);
    pitch.to(aim[1], dt);
  };
  // ---- gears: every angle below follows from the wheel's, tooth for tooth (clockwise positive here) ----
  const wR = TAU / TRAIN.ring,
    wP = TAU / TRAIN.planet,
    wS = TAU / TRAIN.sun;
  const planetU = (c) => (c + ring.x) / wR - 0.81 - 0.5; // where a planet's tooth stands at its contact with the ring
  const sun = () => {
    const c = TAU / 14,
      turn = c - wP * (planetU(c) + 0.31),
      u = 0.5 - ((c + Math.PI - turn) / wP - 0.31);
    return c - wS * (u + 0.31);
  };
  D.lit = () => cl(iris.x);
  D.shake = () => shake.x;
  D.tilt = () => [pitch.x, yaw.x];
  D.jaw = (i) => jaws[i].x;
  D.pulse = () => S.load;
  D.pose = (id, c, i, o) => {
    o.x = o.y = o.z = o.r = o.px = o.py = o.rot = o.ry = o.rx = 0;
    o.s = 1;
    switch (id) {
      case 'ring':
        o.rot = ring.x;
        break;
      case 'seat':
        o.rot = ring.x;
        break;
      case 'pod':
        o.rot = ring.x;
        o.r = c.a - ring.x;
        o.z = 0.1 * jaws[i].x;
        break;
      case 'jawR':
      case 'jawL': {
        const s = id === 'jawR' ? 1 : -1;
        o.rot = ring.x;
        o.px = JAW[0] * s;
        o.py = JAW[1];
        o.r = -s * jaws[i].x * 0.34;
        break;
      }
      case 'planet':
        o.r = wP * (planetU(c.a) + 0.31);
        break;
      case 'sun':
        o.rot = -sun();
        break;
      case 'hand':
        o.rot = hand.x - Math.sin(S.beat * Math.PI) * (still ? 0 : 0.006);
        o.z = 0.03 * claws.x;
        break;
      case 'blade':
        o.r = (-(1 - cl(iris.x, -0.02, 1.05)) * Math.PI) / 3;
        o.ry = 0.075;
        break;
      case 'claw':
        o.rx = claws.x * 0.42;
        break;
      case 'gimbal':
        o.rot = 0;
        break;
      case 'plunger':
        o.y = -0.22 + 0.22 * plug.x;
        break;
      case 'slow':
        o.r = (i % 2 ? 1 : -1) * ((esc.x * TAU) / 60 + ring.x * 2);
        break;
    }
    return o;
  };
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
