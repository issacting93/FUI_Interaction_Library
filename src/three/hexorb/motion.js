// The movement. Choosing a record runs one cycle: unlock, turn the wheel, lock, load. The loose pieces float the whole time.
import { TAU } from './kit.js';
import { N } from './wheel.js';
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
  D.lit = () => cl(iris.x);
  D.shake = () => shake.x;
  D.tilt = () => [pitch.x, yaw.x];
  D.jaw = (i) => jaws[i].x;
  D.pulse = () => S.load;
  const drift = (k, a) => (still ? 0 : a * Math.sin(S.t * 0.7 + k * 1.7)); // the slow float of loose pieces
  D.pose = (id, c, i, o) => {
    o.x = o.y = o.z = o.r = o.px = o.py = o.rot = o.ry = o.rx = 0;
    o.s = 1;
    switch (id) {
      case 'ring':
      case 'back':
        o.rot = ring.x;
        break;
      case 'outer':
        o.rot = -ring.x * 0.5;
        break;
      case 'pod':
        o.rot = ring.x;
        o.r = c.a - ring.x;
        o.z = 0.09 * jaws[i].x;
        break;
      case 'needle': {
        const k = cl(iris.x, 0, 1.06),
          late = (i % 2) * 0.12;
        o.y = Math.max(0, k * (1 + late) - late) * (i % 2 ? 1.24 : 1.02);
        break;
      } // drawn back, long and short points take turns
      case 'tracery':
        o.z = -0.012 * claws.x;
        break;
      case 'hand':
        o.rot = hand.x;
        o.z = 0.1 * claws.x + drift(0, 0.02);
        break;
      case 'wing':
        o.x = 0.13 * claws.x * Math.sin(c.a) * (c.rot ? -1 : 1);
        o.y = 0.13 * claws.x * Math.abs(Math.cos(c.a));
        o.r = c.s * 0.1 * claws.x;
        o.z = drift(1 + i, 0.05);
        o.rot = drift(3 + i, 0.006) * c.s;
        break;
      case 'wing2':
        o.x = 0.24 * claws.x * Math.sin(c.a) * (c.rot ? -1 : 1);
        o.y = 0.24 * claws.x * Math.abs(Math.cos(c.a));
        o.r = -c.s * 0.16 * claws.x;
        o.z = drift(2 + i, 0.07);
        o.rot = drift(5 + i, 0.009) * c.s;
        break;
      case 'spire':
        o.y = 0.16 * claws.x + drift(4 + i, 0.012);
        break;
      case 'chevron':
        o.y = 0.3 - 0.3 * plug.x;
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
