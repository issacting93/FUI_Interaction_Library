/* The bone gimbal eye as a component: it looks about, blinks, answers the pointer and locks on. */
import { build as model, N, M, pullAngle, FLOOR } from './eye.js';
import { day, Film } from '../view.js';
import { suit } from '../finish.js';
import { hash, rng } from '../../core/seed.js';

export async function build({ THREE, renderer }, { fine, progress }) {
  const scene = new THREE.Scene(),
    set = day(renderer(), scene),
    cam = new THREE.PerspectiveCamera(24, 1, 0.3, 90);
  Object.assign(set.key.shadow.camera, { left: -6.2, right: 6.2, top: 6.4, bottom: -7.4 });
  set.key.shadow.camera.updateProjectionMatrix();
  set.floor.position.y = FLOOR;
  const rig = await model(scene, { fine, progress });
  suit(scene);
  return { THREE, scene, set, cam, rig };
}

// how much of the machine is in the picture: its radius, and the height of its middle
const VIEWS = { whole: [5.0, -0.72], head: [4.25, 0], core: [2.5, 0] };
const TINTS = ['#ffffff', '#e8b878', '#9fb7c4', '#a9b58c', '#c98f74', '#8fa6b8', '#d8c48e'];

export function live(m, V, el, { cl, lerp, ss, spring, orbit, filmOf } = el._kit) {
  const { THREE, scene, set, cam, rig } = m,
    PI = Math.PI,
    TAU = PI * 2,
    v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
    rand = (a, b) => a + Math.random() * (b - a);
  const U = {
    awake: false,
    lock: 0,
    hold: -1,
    held: false,
    tug: -1,
    tugT: 0,
    blinkAt: 1.8,
    blink: 9,
    gx: 0,
    gy: 0,
    wander: [0, 0],
    wAt: 0,
    hover: null,
    ring: false,
    pulse: 0,
    sweep: 9,
  };
  const S = {
    time: 0,
    live: 0,
    pupil: 0.3,
    ey: 0,
    ep: 0,
    yaw: 0,
    pitch: 0,
    roll: 0,
    lids: 0,
    lidLag: 0.07,
    apart: 0,
    open: Array(N).fill(0),
    lit: Array(N).fill(0),
    pull: Array(M).fill(0.3),
  };
  const P = {
    ey: spring(0, 420, 34),
    ep: spring(0, 420, 34),
    yaw: spring(0, 34, 8.6),
    pitch: spring(0, 20, 6.4),
    lids: spring(el.get('asleep') ? 0 : 1, 170, 22),
    pupil: spring(0.3, 46, 11),
    apart: spring(0, 26, 9),
    open: S.open.map(() => spring(0, 150, 15)),
    pull: S.pull.map(() => spring(0.3, 190, 17)),
  };
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2(),
    a = v3(),
    b = v3(),
    pl = new THREE.Plane(),
    eyeAt = v3();
  let seed = 0,
    tint = TINTS[0];
  const reseed = () => {
    const s = el.get('seed'),
      r = rng(hash(s));
    seed = s === 'FUI' ? 0 : 1 + r() * 40;
    tint = s === 'FUI' ? TINTS[0] : TINTS[(r() * TINTS.length) | 0];
  };
  reseed();
  const aim = (p) => {
    ndc.set(p.x, p.y);
    ray.setFromCamera(ndc, cam);
  };
  /** What is under a point: the eye, a muscle, a vertebra of the ring. */
  function pick(p) {
    aim(p);
    const h = ray.intersectObjects(
      rig.touch.filter(
        (o) =>
          ({ whole: 1, head: !/hip|cradle/.test(o.userData.id), core: !/hip|cradle|ring/.test(o.userData.id) })[
            el.get('view')
          ],
      ),
      false,
    )[0];
    if (!h) return null;
    const id = h.object.userData.id,
      q = h.object.parent.worldToLocal(h.point.clone()),
      an = Math.atan2(q.y, q.x),
      mod = (x, n) => ((Math.round(x) % n) + n) % n;
    return {
      id,
      i:
        id === 'ring'
          ? mod(((PI / 2 - an) / TAU) * N - 0.5, N)
          : id === 'muscle'
            ? mod((PI / 2 - PI / 8 - an) / (PI / 4), M)
            : 0,
    };
  }
  /** Yaw and pitch, in the frame of the stand, that look at a point in front of the eye. */
  function gazeAt(p) {
    aim(p);
    a.copy(cam.position).normalize();
    pl.setFromNormalAndCoplanarPoint(a, b.copy(a).multiplyScalar(4.2));
    if (!ray.ray.intersectPlane(pl, b)) return [0, 0];
    return [cl(Math.atan2(b.x, b.z), -1.15, 1.15), cl(Math.atan2(b.y, Math.hypot(b.x, b.z)), -0.75, 0.75)];
  }
  const blink = () => {
      if (U.blink > 0.3) U.blink = 0;
    },
    tug = (k) => {
      U.tug = k;
      U.tugT = 1;
    },
    ringTo = (p) => {
      aim(p);
      const o = rig.yoke;
      pl.setFromNormalAndCoplanarPoint(b.set(0, 0, 1).transformDirection(o.matrixWorld), a.set(0, 0, 0));
      if (!ray.ray.intersectPlane(pl, b)) return;
      o.worldToLocal(b);
      let i = ((PI / 2 - Math.atan2(b.y, b.x)) / TAU) * N;
      i = ((i % N) + N) % N;
      if (Math.abs(i - el.get('light')) < N * 0.6) el.light = cl(Math.ceil(i), 1, N);
    };
  const setLock = (on) => {
    el.lock = on;
    el.emit('fui-lock', { locked: on });
  };

  return {
    hz: 120,
    limits: { pit: [-0.22, 1.2] },
    blink,
    tug,
    scan() {
      U.sweep = 0;
      blink();
    },
    flash() {
      U.pulse = 1;
    },
    set(name) {
      if (name === 'seed') {
        reseed();
        blink();
      }
      if (name === 'light') P.open[cl(el.get('light') - 1, 0, N - 1)].v += 5;
    },
    press() {
      setLock(!el.get('lock'));
    },
    down(p) {
      const h = pick(p);
      if (h?.id === 'ring') {
        U.ring = true;
        ringTo(p);
        return true;
      }
      U.held = false;
      if (h?.id === 'eye' && !el.get('asleep')) U.hold = 0;
      return false;
    },
    move(p) {
      if (U.ring) ringTo(p);
    },
    up() {
      U.ring = false;
      U.hold = -1;
    },
    tap(p) {
      if (U.held) return;
      const h = pick(p);
      if (!h) return;
      if (el.get('asleep')) {
        if (h.id === 'eye') el.asleep = false;
      } else if (h.id === 'eye') blink();
      else if (h.id === 'muscle') tug(h.i);
    },
    step(dt) {
      const T = V.time,
        still = V.still,
        locked = el.get('lock'),
        lux = el.get('light'),
        follow = el.get('follow');
      S.time = still ? 1 : T;
      U.awake = !el.get('asleep');
      if (V.drag) U.hold = -1;
      if (V.over && V.ptr && !still && !V.drag) U.hover = pick(V.ptr);
      else U.hover = null;
      // attention: the pointer if it moved lately, otherwise a wandering eye that jumps and rests
      let g;
      U.sweep += dt;
      if (V.ptr && follow > 0 && T - V.seen < 5) {
        g = gazeAt(V.ptr);
        g = [cl(g[0] * follow, -1.15, 1.15), cl(g[1] * follow, -0.75, 0.75)];
      } else {
        if (T > U.wAt) {
          U.wAt = T + rand(0.9, 2.8);
          const c = Math.atan2(cam.position.x, cam.position.z);
          U.wander = still
            ? [c, 0]
            : Math.random() < 0.45
              ? [cl(c, -1, 1), rand(-0.05, 0.15)]
              : [cl(c * 0.5 + rand(-0.8, 0.8), -1.1, 1.1), rand(-0.4, 0.45)];
        }
        g = U.wander;
      }
      if (U.sweep < 0.9) g = [Math.sin((U.sweep / 0.9) * TAU) * 0.8, 0];
      if (!U.awake) g = [0, -0.12];
      if (U.tug >= 0 && (U.tugT -= dt) > 0) {
        const an = pullAngle(U.tug);
        g = [U.gx * 0.3 + Math.cos(an) * 0.85, U.gy * 0.3 + Math.sin(an) * 0.6];
      } else U.tug = -1;
      if (!locked || U.tug >= 0) {
        U.gx = g[0];
        U.gy = g[1];
      }
      // the eye goes first, the socket follows, the spine ring comes last
      const br = still ? 0 : Math.sin(T * 0.9) * 0.012,
        tr = still || !U.awake ? 0 : 0.0035 * (Math.sin(T * 31) + Math.sin(T * 23.7)) * (1 + U.lock);
      S.yaw = P.yaw.to(U.gx * 0.52 + br, dt);
      S.pitch = P.pitch.to(U.gy * 0.5 + br, dt);
      S.ey = P.ey.to(cl(U.gx - S.yaw, -0.62, 0.62), dt) + tr;
      S.ep = P.ep.to(cl(U.gy - S.pitch, -0.46, 0.46), dt) + tr * 0.7;
      S.roll = -S.ey * S.ep * 0.4;
      if (U.hold >= 0 && (U.hold += dt / 0.75) >= 1) {
        U.hold = -1;
        U.held = true;
        setLock(!locked);
      }
      U.lock += ((locked ? 1 : 0) - U.lock) * (1 - Math.exp(-dt * 3));
      U.pulse *= Math.exp(-dt * 2.4);
      S.live = Math.max(U.lock, U.pulse);
      // lids: blinks, and a squint while held or locked
      U.blink += dt;
      if (U.awake && !still && T > U.blinkAt) {
        U.blinkAt = T + rand(2.4, 6.5) * (locked ? 2 : 1);
        blink();
      }
      const shut = U.blink < 0.13 ? 1 : 0;
      P.lids.k = shut ? 900 : U.awake ? 170 : 60;
      P.lids.c = shut ? 50 : U.awake ? 22 : 15;
      S.lids = cl(
        P.lids.to(U.awake ? (1 - 0.24 * U.lock - (U.hold > 0 ? 0.2 * U.hold : 0)) * (1 - shut) : 0, dt),
        0,
        1.1,
      );
      // pupil: set by hand, or light closes it, interest opens it and a lock pins it
      const set_ = el.get('pupil'),
        want =
          set_ > 0
            ? lerp(0.13, 0.56, cl((set_ - 0.1) / 0.65))
            : lerp(
                lerp(0.52, 0.17, (lux / N) ** 0.8) +
                  (U.hover?.id === 'eye' ? 0.06 : 0) +
                  (still ? 0 : 0.012 * Math.sin(T * 1.7)),
                0.2,
                U.lock,
              );
      S.pupil = cl(P.pupil.to(want, dt), 0.13, 0.56);
      // muscles: the pull needed to hold this gaze, plus a twitch under the pointer
      for (let k = 0; k < M; k++) {
        const an = pullAngle(k),
          dir = (S.ey * Math.cos(an) + S.ep * Math.sin(an)) / 0.62,
          tw = U.hover?.id === 'muscle' && U.hover.i === k ? 0.3 + 0.12 * Math.sin(T * 26) : 0;
        S.pull[k] = cl(
          P.pull[k].to(cl((U.awake ? 0.3 : 0.08) + dir * 0.7 + 0.16 * U.lock + tw + (U.tug === k ? 0.5 : 0)), dt),
        );
      }
      // spine ring: a 24-step meter. Lit up to the light level; all open, from the top round, on a lock
      for (let i = 0; i < N; i++) {
        const far = Math.min(i, N - 1 - i),
          hov = U.hover?.id === 'ring' ? Math.max(0, 1 - Math.abs(((i - U.hover.i + N * 1.5) % N) - N / 2) / 2.2) : 0,
          on = i < lux,
          go = locked
            ? ss(far * 0.07, far * 0.07 + 0.1, U.lock * 1.25)
            : U.lock > 0.02
              ? ss((12 - far) * 0.05, (12 - far) * 0.05 + 0.3, U.lock)
              : 0;
        S.open[i] = P.open[i].to(Math.max(go * 0.8, hov * 0.5, S.apart * 0.75, U.awake && on ? 0.07 : 0), dt);
        S.lit[i] +=
          ((U.awake ? Math.max(on ? 1.5 : 0.04, go * 1.9, hov * 1.2) : on ? 0.25 : 0.02) - S.lit[i]) *
          (1 - Math.exp(-dt * 10));
      }
      S.apart = Math.max(0, P.apart.to(el.get('apart'), dt));
    },
    draw() {
      const view = el.get('view'),
        [r, y] = VIEWS[view],
        whole = view === 'whole',
        film = filmOf(V, Film),
        asp = V.W / V.H;
      rig.stand.visible = whole;
      for (const o of rig.root.children) if (o !== rig.stand && o !== rig.yoke) o.visible = whole;
      for (const o of rig.yoke.children) if (!o.userData.id) o.visible = o === rig.touch[2].parent || view !== 'core';
      rig.seed.value = seed;
      rig.tint.value.set(tint);
      set.floor.visible = whole;
      set.back.visible = !V.clear;
      set.back.material.uniforms.asp.value = asp;
      rig.pose(S);
      const near = 1 - ss(0.45, 0.95, V.zoom),
        d = (((r / Math.tan((12 * PI) / 180)) * V.zoom) / Math.min(1, asp)) * (1 + 0.16 * S.apart);
      a.set(0, lerp(y, 0, near), 0.6 * S.apart);
      orbit(cam, V, a, -0.5 * whole + V.yaw - (view === 'head' ? 0.35 : 0), 0.1 * (view !== 'core') + V.pit, d);
      if (whole && cam.position.y < FLOOR + 0.3) {
        cam.position.y = FLOOR + 0.3;
        cam.lookAt(a);
        cam.updateMatrixWorld();
      }
      rig.globe.updateWorldMatrix(true, false);
      eyeAt.set(0, 0, 1.2).applyMatrix4(rig.globe.matrixWorld);
      set.key.intensity = 1.7 + (1.5 * el.get('light')) / N;
      film.render(scene, cam, {
        focus: cam.position.distanceTo(eyeAt),
        aper: lerp(0.3, 1.1, near),
        ao: 1,
        time: S.time,
        warm: V.clear ? 0 : U.lock,
        clear: V.clear,
      });
    },
  };
}
