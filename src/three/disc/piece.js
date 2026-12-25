/* The plated disc as a component. T says how far it has unlocked; the sun gear's angle drives the rest of the train. */
import { buildDisc, LAYER, OUT, IN, LID, RING, SUN, TRAIN, CASTLE } from './disc.js';
import { day, Film } from '../view.js';
import { suit } from '../finish.js';

export async function build({ THREE, renderer, fonts }, { fine, progress }) {
  await fonts('600 104px "Chakra Petch"');
  const scene = new THREE.Scene(),
    set = day(renderer(), scene),
    cam = new THREE.PerspectiveCamera(24, 1, 0.1, 90),
    disc = await buildDisc(scene, { step: fine > 1 ? 0.017 : 0.0125, progress });
  set.floor.position.y = disc.floorY;
  suit(scene);
  return { THREE, scene, set, cam, disc };
}
const END = 10,
  RISE = { planet: 5.2, sun: 5.0, sight: 5.5 };
// the pawls sit on the diagonals, so the rim has to stop with a gap there: once every tooth of the castle
const STEP = ((360 / CASTLE) * RING) / SUN,
  SEAT = ((TRAIN.ring - 180 / CASTLE) * RING) / SUN,
  seated = (a) => SEAT + Math.ceil((a - SEAT) / STEP - 1e-4) * STEP;
// camera keys: time, yaw, pitch, distance, target x, y, z, how open the lens is
const KEYS = [
  [0, 0, 0, 23.5, 0, -0.45, 0, 0],
  [1.9, 0, 0, 22.5, 0, -0.35, 0, 0.05],
  [3.0, -0.26, 0.12, 9.2, 0, 0, 0.2, 0.6],
  [4.4, -0.6, 0.24, 9, 0.4, 0.7, 0.2, 0.9],
  [6.4, -0.8, 0.22, 12, 0.1, 0.3, 0.3, 0.6],
  [END, -0.5, 0.2, 23.5, 0, -0.5, 0.1, 0.22],
];

export function live(m, V, el) {
  const { cl, lerp, ss, keyed, orbit, filmOf, player } = el._kit,
    { THREE, scene, set, cam, disc } = m,
    P = player(el, V, END),
    at = new THREE.Vector3(),
    spot = new THREE.Vector3(),
    TAU = Math.PI * 2;
  const back = (x) => {
      x = cl(x);
      const c = 1.1;
      return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
    },
    io = (x) => {
      x = cl(x);
      return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
    };
  const open = P.T > 1;
  let sun = seated(0),
    v = open ? 14 : 0,
    pawl = open ? 0 : 1,
    lw = 0,
    look = null;
  const aim = [0, 0],
    front = (k) => lerp(LAYER[k].z[0], LAYER[k].z[1], ss(0, 1, (P.T - 4.9) / 2.2));
  function state(T) {
    const S = { T, time: V.time, sun, pawl, rise: {}, nudge: [], aim };
    for (const k in RISE) S.rise[k] = back((T - RISE[k]) / 1.7);
    S.on = ss(2.4, 3.2, T);
    S.lid = Array.from({ length: LID }, (_, i) => io((T - 2.5 - i * 0.09) / 0.85));
    S.inner = Array.from({ length: IN }, (_, i) => back((T - 3.5 - i * 0.07) / 1.1));
    S.outer = Array.from({ length: OUT }, (_, i) => back((T - 4.4 - i * 0.11) / 1.25));
    S.live = ss(6.6, 8.2, T);
    // an outer plate stirs as it is carried over a planet
    const r = TRAIN.ring + TRAIN.turn(sun).ring;
    for (let i = 0; i < OUT; i++) {
      const w = r + (i * 360) / OUT,
        d = Math.min(...TRAIN.at.map((q) => Math.abs(((((w - q.a) % 360) + 540) % 360) - 180)));
      S.nudge.push(S.live * Math.max(0, 1 - d / 16) ** 2);
    }
    return S;
  }
  /** The gears turn while the pawls are out. To lock, the rim runs on to the next gap and only then do the pawls drop. */
  function drive(dt) {
    if (P.T > 1 && !el.get('lock')) {
      pawl = V.still ? 0 : Math.max(0, pawl - dt * 2.2);
      v += ((pawl < 0.1 && !V.still ? 14 * el.get('speed') : 0) - v) * (1 - Math.exp(-dt * 2.5));
      sun += v * dt;
      return;
    }
    const to = seated(sun),
      left = to - sun;
    if (left < 0.02 || V.still) {
      sun = to;
      v = 0;
      pawl = V.still ? 1 : Math.min(1, pawl + dt * 3.5);
    } else {
      v = Math.max(5, Math.min(Math.max(v, 20), left * 5));
      sun = Math.min(to, sun + v * dt);
    }
  }
  return {
    limits: { pit: [-1.1, 1.2] },
    set: P.set,
    press: P.toggle,
    tap: P.toggle,
    play: P.play,
    step(dt) {
      drive(dt);
      P.step(dt);
      const on = V.ptr && !V.still && V.time - V.seen < 6 ? ss(5.5, 7, P.T) : 0;
      aim[0] += (cl(on * (V.ptr?.x || 0), -1, 1) * 0.17 - aim[0]) * (1 - Math.exp(-dt * 5));
      aim[1] += (cl(-on * (V.ptr?.y || 0), -1, 1) * 0.15 - aim[1]) * (1 - Math.exp(-dt * 5));
      const f = el.get('closeup'),
        is = f !== 'none';
      if (is) look = f;
      lw = V.still ? +is : cl(lw + (is ? 1 : -1) * dt * 0.9);
      if (!is && !lw) look = null;
      if (look) {
        const a = look === 'pawl' ? TAU / 8 : 0,
          r = LAYER[look].r;
        spot.lerp(at.set(Math.sin(a) * r, Math.cos(a) * r, front(look)), lw < 0.03 || V.still ? 1 : 0.12);
      }
    },
    draw() {
      const T = P.T,
        S = state(T),
        asp = V.W / V.H,
        k = keyed(KEYS, T),
        fit = Math.max(1, 1.02 / asp),
        w = lw * lw * (3 - 2 * lw);
      disc.pose(S);
      disc.root.updateMatrixWorld(true);
      at.set(k[4], k[5], k[6]).lerp(spot, look ? w : 0);
      const d = lerp(k[3] * lerp(1, fit, ss(8, 18, k[3])), 7 * Math.max(1, 1 / asp), w) * V.zoom;
      orbit(cam, V, at, lerp(k[1], -0.28, w) + V.yaw, cl(lerp(k[2], 0.36, w) + V.pit, -1.1, 1.3), d);
      if (cam.position.y < disc.floorY + 0.4) {
        cam.position.y = disc.floorY + 0.4;
        cam.lookAt(at);
        cam.updateMatrixWorld();
      }
      set.back.visible = !V.clear;
      set.back.material.uniforms.asp.value = asp;
      filmOf(V, Film).render(scene, cam, {
        focus: d - lerp(0.5, 0.05, w),
        aper: lerp(k[7], 1, w) * 0.8,
        ao: 1,
        time: V.time,
        warm: V.clear ? 0 : S.live,
        clear: V.clear,
      });
    },
  };
}
