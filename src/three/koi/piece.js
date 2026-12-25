/* The aquarium as a component: a longfin koi in a glass vessel, half of it flesh and half still projected light. */
import * as THREE from '../../vendor/three.module.min.js';
import { S, build as koi } from './flesh.js';
import { U } from './look.js';
import { TANK, Lens } from './water.js';
import { vessel, reef, drift } from './tank.js';
import { Shoal } from './shoal.js';
import { suit } from '../finish.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  ease = (t) => t * t * (3 - 2 * t);

export async function build({ renderer }, { fine }) {
  const R = renderer(),
    rest = () => new Promise((r) => setTimeout(r, 0)),
    scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(27, 1, 0.5, 90);
  // light: one hard lamp in the cap, two long strips for the metal, and the lure
  {
    const room = new THREE.Scene();
    room.background = new THREE.Color('#0c1214');
    const strip = (w, h, x, y, z, i, c) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      room.add(m);
    };
    strip(9, 5, 0, 9, 2, 6, '#e6fff8');
    strip(1.6, 12, -9, 1, 4, 7, '#dff3ff');
    strip(1.2, 12, 9, 1, 5, 5, '#fff0e0');
    strip(3, 9, 5, 0, -9, 3, '#8fe8dc');
    strip(3, 9, -6, 0, -8, 3, '#8fe8dc');
    strip(12, 8, 0, -9, 0, 0.8, '#ff9a55');
    const pm = new THREE.PMREMGenerator(R);
    scene.environment = pm.fromScene(room, 0.02).texture;
    scene.environmentIntensity = 0.55;
    pm.dispose();
  }
  const key = new THREE.DirectionalLight('#e4fff6', 3.1);
  key.position.set(-2.4, 9, 3.4);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(fine > 1 ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -4.2, right: 4.2, top: 4.2, bottom: -4.2, near: 2, far: 16 });
  key.shadow.normalBias = 0.015;
  key.shadow.bias = -0.0005;
  key.shadow.radius = 4;
  const rim = new THREE.DirectionalLight('#9fd8ff', 1.5);
  rim.position.set(4, 1.2, -6);
  const under = new THREE.DirectionalLight('#ff7a30', 0.5);
  under.position.set(0, -6, 0.5);
  scene.add(key, rim, under);
  // the room behind: more vessels, far out of focus
  const back = new THREE.Mesh(
    new THREE.SphereGeometry(60, 48, 24),
    new THREE.ShaderMaterial({
      side: 2,
      depthWrite: false,
      uniforms: S,
      vertexShader:
        'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 d; uniform float uTime; void main(){ vec3 n = normalize(d); float a = atan(n.x, n.z) / 6.28318, y = n.y; vec3 c = mix(vec3(.0018, .0036, .0044), vec3(.0050, .0100, .0120), smoothstep(.0, .22, y) * smoothstep(.7, .2, y)); for (int i = 0; i < 7; i++) { float f = float(i), at = fract(f * .1429 + .035 * sin(f * 5.1) + .06), w = .0060 + .005 * fract(f * .37), da = abs(fract(a - at + .5) - .5), k = smoothstep(w * 1.55, w * .55, da) * smoothstep(.085, .035, abs(y - .02)); float e = .55 + .45 * smoothstep(.2, 1., da / w); c += vec3(.018, .070, .068) * k * e * (.8 + .2 * sin(uTime * .5 + f)); c += vec3(.012, .035, .035) * smoothstep(w * 5., 0., da) * smoothstep(.3, 0., abs(y)) * .6; } c += vec3(0.); gl_FragColor = vec4(c, 1.); }`,
    }),
  );
  back.renderOrder = -10;
  scene.add(back);
  const fill = new THREE.DirectionalLight('#cfe8e2', 0);
  scene.add(fill); // comes up from the viewer's side when it comes to the glass
  const fish = koi(fine > 1 ? 0.55 : 0.8);
  scene.add(fish.root);
  await rest();
  const tank = vessel(0.6);
  scene.add(tank.g);
  await rest();
  scene.add(reef(fine > 1 ? 0.055 : 0.042));
  await rest();
  const shoal = new Shoal(fine > 1 ? 2 : 3);
  scene.add(shoal.group);
  const snow = drift(fine > 1 ? 700 : 1500);
  scene.add(snow);
  suit(scene);
  return { scene, cam, fish, tank, shoal, snow, fill, under };
}

export function live(m, V, el) {
  const { orbit, filmOf, renderer } = el._kit,
    { scene, cam, fish, tank, shoal, snow, fill, under } = m;
  let T = 0,
    flesh = el.get('flesh'),
    open = 0,
    born = V.still ? 1 : 0,
    glass = { lk: 1, amb: 0 };
  const st = {
      h: 3.0,
      turn: 0,
      p: V3(),
      v: V3(),
      tap: null,
      tapT: 99,
      scare: 0,
      spread: 0,
      rear: 0,
      list: 0.3,
      flash: 0,
    },
    centre = V3(0, -0.12, 0);
  const EDGE = [-0.6, 7.35],
    scanAt = (f) => EDGE[0] + (EDGE[1] - EDGE[0]) * f;
  /* ---- behaviour ---- */
  const BANK = 0.62; // it lists toward the viewer, to show its back
  let az = 0.42,
    moved = -9; // it keeps an eye on whoever is outside
  const N = V3(),
    L0 = V3(),
    AX = { a: V3(), d: V3(), r: 1.25 },
    AW = { a: V3(), d: V3(), r: 1.15 },
    HEAD = 2.12,
    GLOW = U.uGlow.value.clone(),
    wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
    nose = (h, out = V3()) => out.set(-Math.sin(h), 0, -Math.cos(h));
  function step(dt) {
    T += dt;
    const grown = el.get('flesh');
    if (V.drag) moved = T;
    U.uT.value = T;
    born = Math.min(1, born + dt / 5.2);
    st.tapT += dt;
    const drift_ = born >= 1 && grown > 0.02 && grown < 0.98 ? Math.sin(T * 0.33) * 0.035 : 0,
      want = born < 1 ? grown * ease(clamp(born * 1.25 - 0.2)) : grown + drift_;
    flesh += (want - flesh) * Math.min(1, dt * 3.2);
    open += ((el.get('open') ? 1 : 0) - open) * Math.min(1, dt * 3);
    U.uOpen.value = open;
    // heading: a slow idle turn, with a kick of the tail now and then; or nose to the glass, asking whoever knocked for food
    if (T - moved > 2.5) az += wrap(Math.atan2(cam.position.x, cam.position.z) - az) * Math.min(1, dt * 0.5);
    const kick = Math.pow(0.5 + 0.5 * Math.sin(T * 0.47), 8);
    let want_h = az + HEAD + Math.sin(T * 0.16) * 0.3,
      to = N.set(Math.sin(T * 0.23) * 0.15, Math.sin(T * 0.31) * 0.22 + 0.34, Math.cos(T * 0.19) * 0.1),
      spread = 0.25 - kick * 0.25,
      rear = 0,
      gape = 0,
      push = kick,
      rate = 0.7,
      list = BANK + Math.sin(T * 0.19) * 0.1;
    if (st.tap && st.tapT < 9) {
      const t = st.tapT,
        d = st.tap;
      want_h = Math.atan2(-d.x, -d.z) + 0.2;
      const off = Math.abs(wrap(want_h - st.h));
      rate = 2.1;
      list = -0.1;
      push = 1;
      spread = 0;
      if (st.go === undefined && off < 0.32 && t > 0.4) st.go = t;
      to.set(0, clamp(d.y * 0.3, -0.2, 0.5), 0);
      if (st.go !== undefined) {
        const k = t - st.go;
        rear = ease(clamp(k / 1.2)) * (1 - ease(clamp((k - 4.6) / 1.2)));
        push = 1 - ease(clamp(k / 1.0));
        spread = rear;
        gape = rear * (0.5 - 0.5 * Math.cos(Math.max(0, k - 0.8) * 5.2)) * 0.34;
        to = nose(st.h).multiplyScalar(0.3 * rear);
        to.y = clamp(d.y * 0.35, -0.3, 0.5) + 0.05;
        if (!st.met && k > 0.6) {
          st.met = 1;
          st.scare = 0.35;
          st.flash = 1;
        }
      }
    }
    const dh = wrap(want_h - st.h),
      tv = clamp(dh * 1.4, -rate, rate);
    st.turn += (tv - st.turn) * Math.min(1, dt * 2.2);
    st.h += st.turn * dt;
    st.v.addScaledVector(L0.copy(to).sub(st.p), dt * 3).multiplyScalar(Math.exp(-dt * 2.8));
    st.p.addScaledVector(st.v, dt);
    st.spread += (spread - st.spread) * Math.min(1, dt * 3);
    st.rear += (rear - st.rear) * Math.min(1, dt * 3);
    st.list += (list - st.list) * Math.min(1, dt * 1.6);
    fill.position.copy(cam.position);
    fill.intensity = st.rear * 1.4;
    st.scare *= Math.exp(-dt * 1.1);
    st.flash *= Math.exp(-dt * 0.55);
    const { act, root } = fish;
    act.turn = clamp(-st.turn * 0.9, -1, 1);
    act.spread = st.spread;
    act.rear = st.rear;
    act.gape = gape;
    act.push += (push - act.push) * Math.min(1, dt * 2.5);
    root.position.copy(st.p);
    root.rotation.set(
      clamp(st.v.y * 0.35, -0.25, 0.25) - st.rear * 0.06,
      st.h,
      clamp(-st.turn * 0.3, -0.4, 0.4) + st.list,
    );
    root.updateMatrixWorld(true);
    fish.pose(T * (V.still ? 0.4 : 1));
    // the heart: a double beat, and a flare when it meets you that runs out along the veins
    const bt = (T * 0.62) % 1,
      beat =
        0.42 +
        0.42 * Math.exp(-((bt - 0.12) ** 2) * 160) +
        0.26 * Math.exp(-((bt - 0.34) ** 2) * 160) +
        0.05 * Math.sin(T * 1.1),
      lk = beat * (1 + st.flash * 1.4);
    S.uLureK.value = lk;
    U.uGlow.value.copy(GLOW).multiplyScalar(0.85 + lk * 0.35 + st.flash * 1.1);
    fish.at('s2', [0, 0.02, 1.72], S.uLure.value);
    const edge = scanAt(flesh);
    S.uScan.value = edge;
    const cut = clamp((edge + 0.7) * 2) * clamp((7.0 - edge) * 2);
    S.uHot.value = cut;
    fish.hoop.position.set(0, 0.05, edge);
    fish.hoop.visible = cut > 0.01;
    fish.hoop.scale.setScalar(
      clamp(0.55 + 0.5 * Math.exp(-((edge - 2.4) ** 2) * 0.8) + 0.1 * Math.exp(-((edge - 6.5) ** 2)), 0, 1.1),
    );
    fish.at('s0', [0, 0.1, 0.6], AX.a);
    fish.at('s8', [0, 0, 6.2], AX.d).sub(AX.a);
    fish.at('p3L', [-2.1, -0.1, 2.7], AW.a);
    fish.at('p3R', [2.1, -0.1, 2.7], AW.d).sub(AW.a);
    shoal.step(Math.min(dt, 0.04), [AX, AW], st.scare, S.uLure.value);
    const amb = (1 - clamp(flesh)) * 0.9 + 0.25 + cut * 0.25;
    glass = { lk, amb };
    under.intensity = 0.75 * amb;
    tank.floor.material.uniforms.amber.value = 1;
  }
  /** A tap on the glass. */
  function knock(q) {
    const rc = new THREE.Raycaster();
    rc.setFromCamera(new THREE.Vector2(q.x, q.y), cam);
    const { origin: o, direction: d } = rc.ray,
      a = d.x * d.x + d.z * d.z,
      b = o.x * d.x + o.z * d.z,
      c = o.x * o.x + o.z * o.z - TANK.R ** 2,
      s = b * b - a * c;
    if (s < 0) return;
    const p = o.clone().addScaledVector(d, (-b - Math.sqrt(s)) / a);
    if (Math.abs(p.y) > TANK.H) return;
    st.tap = p;
    st.tapT = 0;
    st.go = undefined;
    st.met = 0;
  }
  function aimCam() {
    const a = (V.W || 4) / (V.H || 3);
    orbit(
      cam,
      V.W ? V : { W: 4, H: 3 },
      centre,
      0.42 + V.yaw + (V.still ? 0 : T * 0.02),
      0.21 + V.pit,
      Math.max(15.6, (15.6 * 1.32) / a) * V.zoom,
    );
  }
  aimCam();
  for (let i = 0; i < 60; i++) step(0.033);
  T = 1;
  born = V.still ? 1 : 0;
  flesh = V.still ? el.get('flesh') : 0;
  return {
    limits: { pit: [-0.55, 0.4], zoom: [0.5, 1.6] },
    step,
    tap: knock,
    press() {
      knock({ x: 0.1, y: 0 });
    },
    draw() {
      const lens = filmOf(V, Lens);
      renderer().autoClear = false;
      aimCam();
      shoal.res.value.set(V.W, V.H);
      snow.material.uniforms.px.value = V.H / 900;
      under.intensity = 0.75 * glass.amb;
      lens.W.uTime.value = T;
      lens.W.lure.value.copy(S.uLure.value);
      lens.W.lureK.value = glass.lk;
      lens.W.amber.value = glass.amb;
      lens.W.tapT.value = st.tapT;
      if (st.tap) lens.W.tap.value.copy(st.tap);
      lens.render(scene, cam);
    },
  };
}
