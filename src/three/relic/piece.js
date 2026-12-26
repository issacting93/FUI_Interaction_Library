/* The Seraph reliquary as a component: seven seals, six wings, two wheels of eyes, and what happens as each seal breaks. */
import { createRelic } from './relic.js';
import { day, Film } from '../view.js';
import { suit } from '../finish.js';

export async function build({ THREE, renderer, fonts }, { fine, progress }) {
  await fonts('80px UnifrakturMaguntia', '17px "EB Garamond"');
  const scene = new THREE.Scene(),
    set = day(renderer(), scene),
    cam = new THREE.PerspectiveCamera(24, 1, 0.1, 90),
    relic = await createRelic(scene, { step: fine > 1 ? 0.03 : 0.022, progress });
  set.floor.position.y = -3.75;
  suit(scene);
  return { THREE, scene, set, cam, relic };
}
export function live(m, V, el) {
  const { cl, lerp, ss, orbit, filmOf } = el._kit,
    { THREE, scene, set, cam, relic } = m,
    TAU = Math.PI * 2,
    zeros = (n) => Array(n).fill(0);
  const n0 = Math.round(el.get('seals')),
    goal = Array.from({ length: 7 }, (_, i) => +(i < n0)),
    open = [...goal],
    wait = zeros(7),
    ruffle = zeros(6),
    near = zeros(19),
    held = zeros(12).map((_, i) => 0.1 + 0.32 * Math.abs(Math.sin(i * 2.4 + 1)));
  const spin = [0, 0],
    gaze = new THREE.Vector3(0, 0, 9),
    q = new THREE.Vector3(),
    v = new THREE.Vector3(),
    at = new THREE.Vector3(),
    ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  let strain = 0,
    wander = 1,
    eyeOn = -1,
    wave = -9,
    waveAt = 0,
    dark = 0,
    dist = 0,
    S = null;
  const count = () => goal.reduce((a, b) => a + b, 0),
    eyePos = (i) => (i < 12 ? relic.eye(relic.outer, i, q) : relic.eye(relic.inner, i - 12, q)),
    pj = (p) => {
      v.copy(p).project(cam);
      return [(v.x * V.w) / 2, (v.y * V.h) / 2];
    };
  function seals(n) {
    n = cl(Math.round(n), 0, 7);
    if (n === count()) return;
    const up = n > count();
    let k = 0;
    for (let j = 0; j < 7; j++) {
      const i = up ? j : 6 - j,
        g = +(i < n);
      if (goal[i] !== g) {
        goal[i] = g;
        wait[i] = V.still ? 0 : k++ * 0.32;
      }
    }
    wave = V.time;
    waveAt = Math.random() * 12;
    el.emit('fui-change', { seals: n });
  }
  const blink = (i, t) => {
      const p = 3.7 + ((i * 1.37) % 2.9),
        f = (t + i * 2.13) % p;
      return f < 0.2 && !V.still ? Math.sin((f / 0.2) * Math.PI) : 0;
    },
    press = () => {
      el.seals = count() === 7 ? 0 : count() + 1;
    };
  return {
    limits: { yaw: [-1.4, 1.4], pit: [-0.45, 0.8], zoom: [0.5, 1.5] },
    press,
    set(name) {
      if (name === 'seals') seals(el.get('seals'));
    },
    tap() {
      if (eyeOn >= 0) {
        wave = V.time;
        waveAt = eyeOn < 12 ? eyeOn : ((eyeOn - 12) * 12) / 7;
      } else press();
    },
    step(dt) {
      const time = V.time,
        still = V.still;
      for (let i = 0; i < 7; i++) {
        if (wait[i] > 0) {
          wait[i] -= dt;
          continue;
        }
        const d = goal[i] - open[i],
          s = (dt * (still ? 9 : 1)) / (goal[i] ? (i === 6 ? 2.6 : 1.9) : 1.2);
        open[i] += Math.sign(d) * Math.min(Math.abs(d), s);
      }
      const n = open.slice(0, 6).reduce((a, b) => a + b, 0) / 6,
        seven = open[6],
        asp = (V.W || 1) / (V.H || 1),
        px = V.ptr ? [(V.ptr.x * V.w) / 2, (V.ptr.y * V.h) / 2] : null;
      dark = ss(0.05, 0.75, seven);
      // camera: close on the sealed casket, falling back as it opens
      const want = lerp(17.6, 16.9, ss(0, 0.65, n)) * lerp(1, 0.95, ss(0.3, 1, seven)) * Math.max(1, 1.02 / asp);
      dist = dist ? dist + (want - dist) * (1 - Math.exp(-dt * (still ? 60 : 3.2))) : want;
      at.set(0, -0.08 * n, 0);
      orbit(
        cam,
        { W: asp, H: 1 },
        at,
        lerp(0.5, 0.16, n) * (1 - seven) + V.yaw + (still ? 0 : 0.04 * Math.sin(time * 0.2)),
        lerp(0.16, 0.05, n) + V.pit,
        dist * V.zoom,
      );
      const on =
          V.over &&
          px &&
          Math.hypot(...px) < (1.25 * V.h) / (2 * dist * V.zoom * Math.tan((12 * Math.PI) / 180)) &&
          eyeOn < 0,
        idle = !px || time - V.seen > 9 || still;
      wander += ((idle && seven <= 0.3 ? 1 : 0) - wander) * Math.min(1, dt * 2);
      if (seven > 0.3 || idle) q.copy(cam.position);
      else {
        ndc.set(V.ptr.x, V.ptr.y);
        ray.setFromCamera(ndc, cam);
        ray.ray.at(dist * 0.62, q);
      }
      gaze.lerp(q, 1 - Math.exp(-dt * 9));
      // which eye is under the pointer, and how long it has been held
      eyeOn = -1;
      if (V.over && px && !V.drag) {
        let best = Math.min(34, V.w * 0.05);
        for (let i = 0; i < 19; i++) {
          const [x, y] = pj(eyePos(i)),
            d = Math.hypot(x - px[0], y - px[1]);
          if (d < best) {
            best = d;
            eyeOn = i;
          }
        }
      }
      for (let i = 0; i < 19; i++) near[i] += ((i === eyeOn) - near[i]) * Math.min(1, dt * 9);
      for (let i = 0; i < 12; i++)
        held[i] = cl(held[i] + (i === eyeOn ? 0.16 : -0.004 * (held[i] > 0.08)) * dt * (1 - seven), 0.04, 1);
      strain += ((on && count() < 6 ? 1 : 0) - strain) * Math.min(1, dt * 6);
      let hot = -1;
      if (on) {
        const a = (Math.atan2(px[1], px[0]) * 180) / Math.PI;
        let b = 60;
        relic.wings.forEach((w, i) => {
          const d = Math.abs(((((a - w.phi) % 360) + 540) % 360) - 180);
          if (d < b) {
            b = d;
            hot = i;
          }
        });
      }
      for (let i = 0; i < 6; i++) ruffle[i] += ((i === hot && open[i] > 0.9 ? 1 : 0) - ruffle[i]) * Math.min(1, dt * 7);
      // the wheels slow while they are watched and stop at the seventh seal
      const go = (idle ? 1 : 0.35) * (1 - ss(0, 0.5, seven)) * (still ? 0 : 1);
      spin[0] += dt * 0.11 * go;
      spin[1] -= dt * 0.19 * go;
      const up = ss(0, 0.8, n),
        calm = 1 - ss(0, 0.8, seven),
        rock = Math.sin(spin[1] * 0.8 + 1.1);
      const ripple = (i, k) => {
          const x = (i / k) * 12,
            d = Math.abs(((((x - waveAt) % 12) + 18) % 12) - 6),
            f = time - wave - d * 0.085;
          return f > 0 && f < 0.34 ? Math.sin((f / 0.34) * Math.PI) : 0;
        },
        wide = ss(0.55, 0.9, seven),
        hush = ss(0, 0.3, seven) * (1 - ss(0.45, 0.62, seven)),
        seven7 = (f) => Array.from({ length: 7 }, (_, i) => f(i));
      S = {
        time,
        dt,
        open,
        ruffle,
        strain: still ? 0 : strain,
        next: count(),
        spin,
        gaze,
        wander,
        rate: 7,
        tilt: [
          lerp(0.22, 0.14, up) * rock * calm,
          (lerp(-0.52, 0.5, up) + 0.1 * Math.sin(spin[0] * 2)) * calm,
          lerp(0.12, 0.05, up) * rock * calm,
          (lerp(1.5, 0.1, up) + 0.05 * rock) * calm,
        ],
        lids: {
          outer: held.map(
            (h, i) =>
              cl((0.2 + 0.75 * h + 0.35 * near[i]) * (1 - wide) + wide) *
              (1 - Math.max(blink(i, time) * (1 - wide), ripple(i, 12), hush)),
          ),
          inner: seven7(
            (i) =>
              cl(ss(0.2, 0.7, open[i]) + 0.1 + 0.12 * near[i + 12]) *
              (1 - Math.max(blink(i + 5, time) * (1 - wide), ripple(i, 7), hush * (i < 6))),
          ),
        },
        pupil: {
          outer: held.map((_, i) => cl(0.62 - 0.6 * near[i] - 0.3 * wide + 0.06 * Math.sin(time * 1.3 + i))),
          inner: seven7((i) => cl(0.6 - 0.55 * near[i + 12] - 0.3 * wide)),
        },
        lit: {
          outer: held.map((_, i) => 0.15 + near[i] + 0.6 * dark),
          inner: seven7((i) => 0.2 + near[i + 12] + 0.6 * dark),
        },
      };
      relic.set(S);
    },
    draw() {
      if (!S) this.step(0.016);
      relic.set({ ...S, dt: 0 });
      const asp = V.W / V.H,
        n = open.slice(0, 6).reduce((a, b) => a + b, 0) / 6;
      cam.aspect = asp;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      set.back.visible = !V.clear;
      set.back.material.uniforms.asp.value = asp;
      set.back.material.uniforms.dark.value = dark;
      set.key.intensity = lerp(2.5, 0.1, dark);
      set.rim.intensity = lerp(1.1, 0.5, dark);
      set.floor.material.opacity = 0.3 * (1 - dark);
      for (const k of relic.materials) k.envMapIntensity = lerp(1, 0.13, dark);
      v.copy(relic.coal.getWorldPosition(q)).project(cam);
      filmOf(V, Film).render(scene, cam, {
        focus: dist * V.zoom - 0.5,
        aper: 0.55,
        ao: 1,
        time: V.time,
        ray: V.clear ? 0 : 0.1 + 0.15 * n + 0.27 * ss(0.3, 1, open[6]),
        at: { x: v.x * 0.5 + 0.5, y: v.y * 0.5 + 0.5 },
        clear: V.clear,
      });
    },
  };
}
