/* The spine unlock as a component. One number runs it: a flat drawing locks together, becomes a body, and its shells open. */
import { buildSpine, N, INK } from './spine.js';
import { day, Film } from '../view.js';
import { suit } from '../finish.js';
import { tokens } from '../../core/theme.js';

export async function build({ THREE, renderer }, { fine, progress }) {
  const scene = new THREE.Scene(),
    set = day(renderer(), scene),
    cam = new THREE.PerspectiveCamera(24, 1, 0.1, 90);
  const sp = await buildSpine(scene, { step: 0.0155 * (fine > 1 ? 1.4 : 1), progress });
  suit(scene);
  return { THREE, scene, set, cam, sp };
}
const END = 11.4,
  LOCK = [0.5, 1.06, 1.62, 2.18];
// camera keys: time, yaw, pitch, distance, target y, target z, how open the lens is
const KEYS = [
  [0, 0, 0, 23, -0.32, 0, 0],
  [3, 0, 0, 23, -0.32, 0, 0],
  [4.4, -0.42, 0.05, 19, -0.2, -0.1, 0.1],
  [5.7, -0.86, 0.16, 11, 0, -0.2, 0.4],
  [6.7, -1.02, 0.22, 5.9, 0.05, -0.05, 1],
  [8.1, -0.62, 0.2, 5.6, 0.05, 0.1, 1],
  [9.5, -0.36, 0.1, 11, 0, -0.1, 0.5],
  [END, -0.62, 0.1, 21.5, -0.2, -0.3, 0.16],
];

export function live(m, V, el) {
  const { cl, lerp, ss, keyed, orbit, filmOf, player } = el._kit,
    { THREE, scene, set, cam, sp } = m,
    P = player(el, V, END),
    at = new THREE.Vector3(),
    seg = new THREE.Vector3(),
    ink = new THREE.Color();
  const back = (x) => {
      x = cl(x);
      const c = 1.25;
      return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
    },
    io = (x) => {
      x = cl(x);
      return x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2;
    };
  let look = -1,
    lw = 0;
  function state(T) {
    const S = {
      T,
      time: V.time,
      pitch: [],
      open: [],
      depth: [],
      rev: [],
      lit: [],
      lock: [],
      px: 0.0085 * Math.max(1, (0.62 * V.H) / V.W) * Math.max(1, 640 / V.h),
    };
    for (let g = 0; g < N - 1; g++) {
      const st = g < 3 ? 3 - g : g - 2;
      S.pitch.push(lerp(0.2, 1, io((T - LOCK[st] + 0.1) / 0.46)) + 0.03 * ss(3.6, 5, T));
    }
    for (let i = 0; i < N; i++) {
      const q = Math.abs(i - 3);
      S.lock.push(ss(LOCK[q], LOCK[q] + 0.12, T));
      S.rev.push(1.2 * ss(3.1 + q * 0.13, 4.9 + q * 0.13, T));
      S.depth.push(ss(3.15 + q * 0.12, 4.9 + q * 0.12, T));
      S.open.push(back((T - 6.75 - q * 0.3) / 1.35));
      S.lit.push(ss(4.6 + q * 0.1, 5 + q * 0.1, T) * 0.5 + 0.5 * ss(6.6 + q * 0.3, 6.8 + q * 0.3, T));
    }
    S.soft = ss(4.5, 6.4, T);
    S.rig = ss(4.5, 6.5, T);
    S.bend = ss(4, 7.2, T);
    S.live = ss(7.6, 9.4, T);
    S.sway = V.still ? 0 : ss(9.5, END, T);
    return S;
  }
  return {
    limits: { pit: [-1.2, 1.3] },
    set: P.set,
    press: P.toggle,
    tap: P.toggle,
    play: P.play,
    step(dt) {
      P.step(dt);
      if (P.T < 3) {
        V.wy *= 0.9;
        V.wp *= 0.9;
      }
      const f = Math.round(el.get('closeup')) - 1;
      if (f >= 0) look = f;
      lw = V.still ? +(f >= 0) : cl(lw + (f >= 0 ? 1 : -1) * dt * 0.9);
      if (f < 0 && !lw) look = -1;
      if (look >= 0) {
        const p = sp.seg[look].g.position;
        seg.lerp(at.set(p.x, p.y, p.z + 0.1), lw < 0.03 || V.still ? 1 : 0.12);
      }
    },
    draw() {
      const T = P.T,
        S = state(T),
        asp = V.W / V.H,
        k = keyed(KEYS, T),
        fit = Math.max(1, 0.62 / asp),
        w = lw * lw * (3 - 2 * lw),
        c = tokens(el, { ink: 'ink' }).ink;
      INK.value.copy(
        V.clear
          ? ink.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace)
          : ink.setRGB(0.0065, 0.006, 0.0055),
      );
      sp.pose(S);
      set.floor.position.y = sp.root.floorY;
      set.floor.material.opacity = 0.3 * ss(4.8, 6.6, T);
      set.back.visible = !V.clear;
      set.back.material.uniforms.asp.value = asp;
      set.back.material.uniforms.k.value = 0.35 + 0.65 * ss(3, 5.5, T);
      at.set(0, k[4], k[5]).lerp(seg, look < 0 ? 0 : w);
      const d = lerp(k[3] * lerp(1, fit, ss(5, 12, k[3])), 6 * Math.max(1, 1 / asp), w) * V.zoom;
      orbit(cam, V, at, k[1] + V.yaw, cl(k[2] + V.pit, -1.2, 1.35), d);
      filmOf(V, Film).render(scene, cam, {
        focus: d - 0.35,
        aper: lerp(k[6], 1, w) * 0.8,
        ao: ss(3.2, 4.4, T),
        time: V.time,
        warm: V.clear ? 0 : S.live,
        clear: V.clear,
      });
    },
  };
}
