/* The brass rotor as a component: a half-moon winding weight that swings round an open watch movement. */
import * as THREE from '../../vendor/three.module.min.js';
import { parts, hairspring, mesh, WHEELS, BALANCE } from './rotor.js';
import { movement, voice } from './motion.js';
import { stage } from '../machines/stage.js';
import { suit } from '../finish.js';

export const single = true;
export async function build(kit, _, el) {
  const R = kit.renderer();
  return (V) => machine(R, V, el);
}
export const live = (make, V) => make(V);

function machine(R, V, el) {
  const still = V.still,
    C = (c) => new THREE.Color(c),
    scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(18, 1, 1, 200);
  const pm = new THREE.PMREMGenerator(R),
    room = new THREE.Scene();
  room.background = C('#7b7f7c');
  const panel = (w, h, x, y, z, i, c = '#fff') => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i * 1.05), side: 2 }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(10, 4, -3, 8, 5, 4.5, '#fff1da');
  panel(2.5, 9, -9, 0, 3, 2.4, '#ffe6c2');
  panel(2, 8, 9, -2, 3, 1.6, '#dce6ff');
  panel(10, 1.5, 0, -7, 5, 1.0, '#ffd9a8');
  panel(3, 3, 5, 5, 8, 1.6);
  scene.environment = pm.fromScene(room, 0.03).texture;
  const key = new THREE.DirectionalLight('#fff0d8', 2.6);
  key.position.set(-4, 7, 12);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -5.6, right: 5.6, top: 5.6, bottom: -5.6, near: 4, far: 30 });
  key.shadow.normalBias = 0.012;
  key.shadow.bias = -0.0004;
  key.shadow.radius = 3;
  scene.add(key);
  scene.add(new THREE.HemisphereLight('#fff3dc', '#2a241c', 0.55));
  const rim = new THREE.DirectionalLight('#cfe4ff', 0.9);
  rim.position.set(6, -5, 4);
  scene.add(rim);
  // slots: main second accent under frame brass rubber glow pale tooth cast
  const P = [
      '#c9a05a',
      '#c3c5bd',
      '#a00d26',
      '#2a1d10',
      '#24408c',
      '#e2b862',
      '#0c0c0c',
      '#ff9a3a',
      '#8b9498',
      '#b06a40',
      '#141c1e',
    ],
    M = [1, 0.95, 0.1, 0.4, 0.95, 1, 0.1, 0, 1, 1, 0.6],
    Rg = [0.34, 0.36, 0.1, 0.6, 0.24, 0.2, 0.6, 0.4, 0.27, 0.28, 0.5];
  const U = { uPal: { value: P.map(C) }, uM: { value: M }, uRg: { value: Rg }, uLit: { value: 1 } };
  const MAT = new THREE.MeshStandardMaterial({ side: 2 });
  MAT.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aT; varying vec3 vP, vT;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vT = aT;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vP, vT; uniform vec3 uPal[11]; uniform float uM[11], uRg[11], uLit;
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }`,
      )
      .replace(
        '#include <color_fragment>',
        `int k = int(vT.x + .5); vec3 c = uPal[k]; float gr = vn(vP.xy * 9. + vP.z * 5.) * .6 + vn(vP.xy * 40.) * .4;
c *= mix(1., 1.28, step(.9, vT.z) * step(.001, uM[k])); c *= mix(1., .72, step(.3, vT.z) * step(vT.z, .5)); c *= .98 + .04 * gr;
if (k == 1) c *= .8 + .28 * smoothstep(.15, .85, abs(fract(dot(vP.xy, vec2(.83, .56)) * 3.2) - .5) * 2.); // striped bridges
if (k == 0) { float r = length(vP.xy), a = atan(vP.x, vP.y); c *= .86 + .2 * abs(sin(r * 30. + a * 24.) * sin(r * 30. - a * 24.)); } // engine-turned brass
diffuseColor.rgb = c;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = uRg[k] + .04 * gr - .02;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = uM[k];')
      .replace('#include <emissivemap_fragment>', 'if (k == 7) totalEmissiveRadiance += uPal[7] * (.55 + .95 * uLit);');
  };

  /* ---------- assembly ---------- */
  const rotor = new THREE.Group(),
    layers = [];
  scene.add(rotor);
  const add = (bag, z, layer, x = 0, y = 0) => {
    const m = new THREE.Mesh(bag.geometry(), MAT);
    m.castShadow = m.receiveShadow = true;
    m.position.set(x, y, z);
    rotor.add(m);
    layers.push({ m, z, layer });
    return m;
  };
  const made = parts();
  add(made.movement, 0, 0);
  const wheels = WHEELS.map((w, i) => add(made.wheels[i], w.z, 1 + i * 0.3, w.x, w.y)),
    balance = add(made.balance, BALANCE.z, 2.2, BALANCE.x, BALANCE.y),
    weight = add(made.weight, 0, 3.4);
  const spring = new THREE.Mesh(
    hairspring(),
    new THREE.MeshStandardMaterial({ color: '#2c48a8', metalness: 0.85, roughness: 0.3 }),
  );
  spring.position.set(BALANCE.x, BALANCE.y, 0.15);
  rotor.add(spring);
  layers.push({ m: spring, z: 0.15, layer: 2.6 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.35 }));
  floor.position.z = -1.6;
  floor.receiveShadow = true;
  scene.add(floor);

  const sfx = voice(),
    move = movement({ still, on: (k) => sfx.play(k) });
  let open = el.get('spread'),
    lastYaw = 0;
  function step(dt) {
    open += (el.get('spread') - open) * (still ? 1 : Math.min(1, dt * 6));
    // turning the whole piece leaves the heavy weight behind
    if (!still) move.S.v += (V.yaw - lastYaw) * 2.4;
    lastYaw = V.yaw;
    move.step(dt);
    const { S } = move;
    weight.rotation.z = -S.a;
    let a = S.wind + S.going * 0.1;
    wheels.forEach((m, i) => {
      if (i) a = mesh(WHEELS[i - 1], WHEELS[i], a);
      m.rotation.z = -a;
    });
    balance.rotation.z = -S.osc;
    spring.rotation.z = -S.osc * 0.35;
    spring.scale.setScalar(1 + S.osc * 0.035);
    for (const l of layers) l.m.position.z = l.z + (l.layer - 1.6) * 0.62 * open;
  }

  sfx.set(el.get('sound'));
  move.S.run = el.get('run');
  const DIST = 32,
    VIEWS = {
      front: { yaw: 0, pitch: 0, d: DIST, c: [0, 0, 0] },
      angle: { yaw: -0.62, pitch: 0.36, d: DIST * 0.98, c: [0, 0, 0] },
      side: { yaw: -1.2, pitch: 0.14, d: DIST, c: [0, 0, 0] },
      close: { yaw: -0.3, pitch: 0.3, d: 15, c: [0, -0.4, 0] },
    };
  suit(scene);
  return stage(R, V, el, {
    scene,
    cam,
    views: VIEWS,
    ground: [floor],
    exposure: 1.02,
    backdrop: '#12211f',
    step,
    set(n) {
      if (n === 'run') move.S.run = el.get('run');
      else if (n === 'sound') sfx.set(el.get('sound'));
    },
    press() {
      push(1);
    },
    // a tap pushes the weight away from the side that was touched
    tap(ray) {
      const f = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), new THREE.Vector3());
      push(f && f.x > 0 ? 1 : -1);
    },
    advance: push,
    dispose() {
      pm.dispose();
    },
  });
  function push(n = 1) {
    move.push(n);
    el.emit('fui-change', { push: n });
  }
}
