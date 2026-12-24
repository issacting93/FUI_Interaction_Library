/* The data ladder as a component. It knows only its levels, where it stands on the log scale, and what the pointer is on. */
import { createLadder, spot, SLOPE } from './ladder.js';
import { day, Film } from '../view.js';

const levels = (el) =>
  el
    .get('levels')
    .map((l) => (typeof l === 'number' ? { n: l } : l))
    .filter((l) => l.n >= 2 && l.n <= 1e5)
    .sort((a, b) => a.n - b.n);
export const key = (el) =>
  levels(el)
    .map((l) => l.n)
    .join();
export async function build({ THREE, renderer }, _, el) {
  const L = levels(el);
  if (L.length < 2) throw new Error('levels needs at least two counts between 2 and 100,000');
  const scene = new THREE.Scene(),
    set = day(renderer(), scene),
    cam = new THREE.PerspectiveCamera(24, 1, 0.1, 90),
    lad = createLadder(scene, L);
  set.floor.position.y = lad.floorY;
  return { THREE, scene, set, cam, lad };
}
export function live(m, V, el) {
  const { cl, orbit, filmOf } = el._kit,
    { THREE, scene, set, cam, lad } = m,
    L = levels(el),
    AT = lad.at,
    last = L.length - 1,
    v = new THREE.Vector3(),
    at = new THREE.Vector3(0, 0.02, 0),
    ray = new THREE.Raycaster(),
    plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
    nd = new THREE.Vector2();
  /** Level 1, 2, 2.5 ... as a place on the log scale. */
  const place = (n) => {
    const q = cl(n - 1, 0, last),
      i = Math.min(last - 1, Math.floor(q));
    return AT[i] + (AT[i + 1] - AT[i]) * (q - i);
  };
  let p = place(el.get('level')),
    to = p,
    sp = 0,
    wait = 0.8,
    was = -1,
    asked = false,
    hot = -1,
    seen = [0, 0, 0];
  /** Find the mark under the pointer from the way the marks are laid out, not by testing all hundred thousand. */
  function hit() {
    const i = lad.nearest(p);
    let k = -1;
    if (V.ptr && V.over && !V.drag && !V.still && Math.abs(AT[i] - p) < 0.012) {
      nd.set(V.ptr.x, V.ptr.y);
      ray.setFromCamera(nd, cam);
      const n = L[i].n,
        r = Math.sqrt(n),
        s = lad.root.scale.x;
      plane.constant = -(lad.root.position.y - SLOPE * r * s + 0.5 * s);
      if (ray.ray.intersectPlane(plane, v)) {
        lad.root.worldToLocal(v);
        const d = Math.hypot(v.x, v.z);
        if (d <= r * 1.08) {
          let bd = 1e9;
          const a = n < 40 ? 0 : Math.max(0, Math.floor((d - 2) ** 2 * (d > 2))),
            b = n < 40 ? n : Math.min(n, Math.ceil((d + 2) ** 2));
          for (let j = a; j < b; j++) {
            const q = spot(n, j),
              e = (q[0] - v.x) ** 2 + (q[1] - v.z) ** 2;
            if (e < bd) {
              bd = e;
              k = j;
              seen = [i, q[0], q[1]];
            }
          }
        }
      }
    }
    if (k < 0) lad.point(-1);
    else lad.point(...seen, k);
    if (k !== hot) {
      hot = k;
      el.emit('fui-point', k < 0 ? { index: -1 } : { level: i + 1, index: k, item: L[i] });
    }
  }
  const go = (n) => {
    el.level = cl(n, 1, last + 1);
  };
  return {
    limits: { pit: [-0.45, 0.89], zoom: [0.2, 1.5] },
    press() {
      asked = true;
      const n = Math.round(el.get('level'));
      go(n > last ? 1 : n + 1);
    },
    tap() {
      this.press();
    },
    count: () => lad.count(p),
    set(name) {
      if (name === 'level') to = place(el.get('level'));
    },
    step(dt) {
      if (el.get('tour') && !V.still && p === to && (wait -= dt) <= 0) {
        wait = 1.5;
        const n = Math.round(el.get('level'));
        go(n > last ? 1 : n + 1);
      }
      if (V.still) p = to;
      else {
        const gap = to - p,
          w = cl(Math.abs(gap) * 3.2, 0.012, 0.3) * Math.sign(gap);
        sp += (w - sp) * (1 - Math.exp(-dt * 7));
        const s = sp * dt;
        if (Math.abs(gap) <= Math.abs(s) + 0.0006) {
          p = to;
          sp = 0;
        } else p = cl(p + s);
      }
      const i = lad.nearest(p),
        on = Math.abs(AT[i] - p) < 0.004 ? i : -1;
      if (on !== was) {
        was = on;
        if (on >= 0) el.emit('fui-step', { index: on, record: L[on] }, asked);
        asked = false;
      }
    },
    draw() {
      const i = lad.nearest(p),
        on = Math.abs(AT[i] - p) < 0.004,
        asp = V.W / V.H;
      lad.set({ progress: p, state: on ? 'locked' : p === to ? 'standby' : 'reading', intensity: on ? 0.55 : 1 });
      lad.tick(V.time, V.still);
      const d = 12.6 * Math.max(1, 1.12 / asp) * V.zoom;
      orbit(cam, V, at, 0.5 + V.yaw + p * 0.9, cl(0.5 + V.pit, 0.04, 1.45), d);
      lad.root.updateMatrixWorld();
      hit();
      set.back.visible = !V.clear;
      set.back.material.uniforms.asp.value = asp;
      filmOf(V, Film).render(scene, cam, { focus: d - 1.1, aper: 0.22, ao: 1, time: V.time, warm: 0, clear: V.clear });
    },
  };
}
