/* The armoured rotor as a component: the deep rotor in armour plate, in bone or gilded, its number on the hub. */
import * as THREE from '../../vendor/three.module.min.js';
import { build as rotorParts, number, TAU, D } from './rotor.js';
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
    cam = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  const pm = new THREE.PMREMGenerator(R),
    room = new THREE.Scene();
  room.background = C('#2c2e32');
  const panel = (w, h, x, y, z, i, c = '#fff') => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i), side: 2 }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(9, 3, -2, 8, 4, 6.5);
  panel(2, 9, -9, 1, 3, 3.6, '#dfe9ff');
  panel(2, 8, 9, -1, 2, 2.6, '#ffe2c4');
  panel(10, 1.2, 0, -6, 6, 1.4);
  panel(3, 3, 5, 5, 8, 2.2);
  scene.environment = pm.fromScene(room, 0.03).texture;
  const key = new THREE.DirectionalLight('#fff2e0', 2.6);
  key.position.set(-5, 6.5, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -5.6, right: 5.6, top: 5.6, bottom: -5.6, near: 2, far: 24 });
  key.shadow.normalBias = 0.012;
  key.shadow.bias = -0.0004;
  key.shadow.radius = 3;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#b9d0ff', 1.3);
  rim.position.set(6, -3, 2.5);
  scene.add(rim);

  // slots: main second accent under frame brass rubber glow pale tooth cast
  const LOOKS = {
    bone: {
      p: [
        '#d6d1c6',
        '#2b2c30',
        '#c2521f',
        '#141518',
        '#777a80',
        '#c59a5e',
        '#1a1a1c',
        '#ff8a2a',
        '#efebe0',
        '#e8dcc2',
        '#33353a',
      ],
      m: [0.05, 0.35, 0.08, 0.5, 0.9, 0.95, 0, 0, 0.1, 0, 0.75],
      r: [0.38, 0.42, 0.4, 0.62, 0.34, 0.28, 0.55, 0.4, 0.4, 0.3, 0.4],
    },
    gilded: {
      p: [
        '#9a8250',
        '#24212c',
        '#5b3f8f',
        '#121116',
        '#8d7b55',
        '#d2ae66',
        '#17161b',
        '#49b8ff',
        '#d9c592',
        '#e8dcc2',
        '#3b3629',
      ],
      m: [0.95, 0.5, 0.8, 0.5, 0.92, 0.98, 0, 0, 0.9, 0, 0.85],
      r: [0.33, 0.4, 0.28, 0.6, 0.36, 0.24, 0.55, 0.4, 0.32, 0.3, 0.44],
    },
  };
  const U = {
    uPal: { value: LOOKS.bone.p.map(C) },
    uM: { value: [...LOOKS.bone.m] },
    uRg: { value: [...LOOKS.bone.r] },
    uT: { value: 0 },
  };
  const MAT = new THREE.MeshPhysicalMaterial({ clearcoat: 0.3, clearcoatRoughness: 0.35, side: 2 });
  MAT.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aT; varying vec3 vP, vT;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vT = aT;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vP, vT; uniform vec3 uPal[11]; uniform float uM[11], uRg[11], uT;
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }`,
      )
      .replace(
        '#include <color_fragment>',
        `int k = int(vT.x + .5); vec3 c = uPal[k]; float gr = vn(vP.xy * 7. + vP.z * 5.) * .6 + vn(vP.xy * 31.) * .4; bool plate = k <= 2 || k == 8 || k == 10;
if (plate) { c *= .90 + .18 * vT.y; float wear = step(.9, vT.z) * smoothstep(.35, .75, vn(vP.xy * 23. + vP.z * 17.)); c = mix(c, c * 1.35 + .07, step(.9, vT.z) * .25 + wear * .30); c *= mix(1., .66, step(.3, vT.z) * step(vT.z, .5)); }
c *= .88 + .18 * gr; if (k == 7) c = uPal[7]; diffuseColor.rgb = c;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = uRg[k] + .16 * gr - .07;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = uM[k];')
      .replace(
        '#include <emissivemap_fragment>',
        'if (k == 7) totalEmissiveRadiance += uPal[7] * (1.5 + .3 * sin(uT * 1.6 + vP.x * 2.));',
      );
  };

  const model = rotorParts(),
    rotor = new THREE.Group();
  scene.add(rotor);
  const mesh = (bag) => {
    const m = new THREE.Mesh(bag.geometry(), MAT);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  rotor.add(mesh(model.still));
  const rings = model.rings.map((r, i) => {
    const g = new THREE.Group();
    rotor.add(g);
    if (r.fixed.tris) g.add(mesh(r.fixed));
    const moving = [];
    for (const s of r.sets) {
      const geo = s.bag.geometry();
      for (let j = 0; j < s.n; j++) {
        const m = new THREE.Mesh(geo, MAT);
        m.castShadow = m.receiveShadow = true;
        const a = s.phase + j * (s.step || TAU / s.n);
        m.rotation.z = a;

        g.add(m);
        moving.push({ m, a, lift: s.lift, rise: s.rise });
      }
    }
    return { g, r, moving, i };
  });
  let value = 55,
    num;
  const hubZ = -0.625;
  const setValue = (v) => {
    value = (v + 100) % 100;
    if (num) {
      rings[0].g.remove(num);
      num.geometry.dispose();
    }
    num = mesh(number(value, hubZ));
    rings[0].g.add(num);
  };
  setValue(55);
  // a warm light in the hub
  const lamp = new THREE.PointLight('#ff8a2a', 0.5, 2.4, 2);
  lamp.position.set(0, 0, -0.3);
  rotor.add(lamp);

  let open = el.get('spread'),
    openGoal = open,
    spin = 1,
    T = 0,
    turnGoal = 0,
    turn = 0,
    goal = null;
  function setLook(v) {
    const L = LOOKS[v] || LOOKS.bone;
    L.p.forEach((c, i) => U.uPal.value[i].set(c));
    L.m.forEach((x, i) => (U.uM.value[i] = x));
    L.r.forEach((x, i) => (U.uRg.value[i] = x));
    lamp.color.set(L.p[7]);
  }
  function step(dt) {
    T += dt;
    U.uT.value = T;
    open += (openGoal - open) * Math.min(1, dt * 6);
    turn += (turnGoal - turn) * Math.min(1, dt * 4);
    for (const { g, r, moving, i } of rings) {
      g.rotation.z += r.spin * spin * dt;
      g.position.z = open * (i - 3) * 0.34;
      for (const o of moving) {
        o.m.position.set(Math.cos(o.a) * o.lift * open, Math.sin(o.a) * o.lift * open, o.rise * open * 0.8);
      }
    }

    for (const o of rings[1].moving) o.m.rotation.z = o.a + turn;
  }

  const throwIris = (n = 1) => {
    setValue(value + n);
    turnGoal += (TAU / 8) * n;
    el.count = value;
    el.emit('fui-change', { count: value });
  };
  setValue(el.get('count'));
  setLook(el.get('finish'));
  const VIEWS = {
    front: { yaw: 0, pitch: 0, d: D * 1.95, c: [0, 0, 0] },
    angle: { yaw: -0.66, pitch: 0.34, d: D * 1.9, c: [0, 0, 0.2] },
    side: { yaw: -1.12, pitch: 0.16, d: D * 1.9, c: [0, 0, 0.7] },
    close: { yaw: -0.42, pitch: 0.3, d: 4.4, c: [0, 0, -0.2] },
  };
  suit(scene);
  return stage(R, V, el, {
    scene,
    cam,
    views: VIEWS,
    ground: [],
    exposure: 1.05,
    backdrop: '#1c1e22',
    square: 0.92,
    step(dt) {
      openGoal = el.get('spread');
      spin = still ? 0 : el.get('spin');
      step(dt);
    },
    set(n) {
      if (n === 'finish') setLook(el.get('finish'));
      else if (n === 'count') setValue(el.get('count'));
    },
    press() {
      throwIris();
    },
    tap(ray, raw) {
      const h = raw.intersectObject(rings[0].g, true)[0];
      if (h && h.point.length() < 1.2) throwIris();
    },
    advance(n) {
      throwIris(n);
    },
    dispose() {
      pm.dispose();
    },
  });
}
