/* The brass rotor as a component: a gold clockwork wheel of fourteen clamps that unlocks, moves on one place and locks again. */
import * as THREE from '../../vendor/three.module.min.js';
import { build as rotorParts, pol, TAU } from './rotor.js';
import { rng } from '../machines/panel.js';
import { movement, voice } from './motion.js';
import { stage } from '../machines/stage.js';

export const single = true;
export async function build(kit, _, el) {
  await kit.fonts('600 40px "IBM Plex Mono"');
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
  room.background = C('#6a645a').multiplyScalar(1.05);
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
  const core = new THREE.PointLight('#ffa53d', 2.2, 2.6, 2);
  core.position.set(0, 0, 0.35);
  scene.add(core);
  const rim = new THREE.DirectionalLight('#ffdcae', 0.7);
  rim.position.set(6, -5, 4);
  scene.add(rim);
  // slots: main second accent under frame brass rubber glow pale copper cast
  const P = [
      '#bfa77b',
      '#3a3833',
      '#b8261c',
      '#141311',
      '#86704a',
      '#c9a25f',
      '#0c0c0c',
      '#ff9a3a',
      '#d3cec2',
      '#c9805a',
      '#36332e',
    ],
    M = [0.72, 0.45, 0.5, 0.5, 0.9, 0.95, 0.1, 0, 0.9, 0.9, 0.75],
    Rg = [0.4, 0.46, 0.25, 0.6, 0.4, 0.28, 0.6, 0.4, 0.3, 0.34, 0.42];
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
c *= mix(1., 1.28, step(.9, vT.z) * step(.001, uM[k])); c *= mix(1., .72, step(.3, vT.z) * step(vT.z, .5)); c *= .96 + .08 * gr; diffuseColor.rgb = c;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = uRg[k] + .10 * gr - .05;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = uM[k];')
      .replace('#include <emissivemap_fragment>', 'if (k == 7) totalEmissiveRadiance += uPal[7] * (.55 + .95 * uLit);');
  };

  // ---- painted layers: circuit board, numerals, trace track ----
  const tex = (size, ext, fn) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d'),
      k = size / (2 * ext);
    x.setTransform(k, 0, 0, k, size / 2, size / 2);
    fn(x);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const ringMesh = (r0, r1, z, map, o = {}, ext = r1) => {
    const g = new THREE.RingGeometry(r0, r1, 160, 1),
      p = g.attributes.position,
      uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / ext / 2 + 0.5, p.getY(i) / ext / 2 + 0.5);
    const m = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({
        map,
        transparent: true,
        depthWrite: false,
        roughness: 0.45,
        metalness: 0.35,
        ...o,
      }),
    );
    m.position.z = z;
    m.receiveShadow = true;
    return m;
  };
  const xy = (r, a) => [r * Math.sin(a), -r * Math.cos(a)];
  function board(r0, r1, seed, base, ink, n) {
    return tex(2048, r1, (x) => {
      const Rn = rng(seed);
      x.fillStyle = base;
      x.beginPath();
      x.arc(0, 0, r1, 0, TAU);
      x.arc(0, 0, r0, 0, TAU, true);
      x.fill();
      x.lineWidth = 0.009;
      x.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        let a = Rn() * TAU,
          r = r0 + Rn() * (r1 - r0);
        x.strokeStyle = x.fillStyle = ink[(Rn() * ink.length) | 0];
        x.beginPath();
        x.moveTo(...xy(r, a));
        for (let s = 0; s < 3; s++) {
          if (s % 2) {
            r = Math.max(r0 + 0.02, Math.min(r1 - 0.02, r + (Rn() - 0.5) * 0.3));
            x.lineTo(...xy(r, a));
          } else {
            const b = a + (Rn() - 0.5) * 0.2;
            x.arc(0, 0, r, a - TAU / 4, b - TAU / 4, b < a);
            a = b;
          }
        }
        x.stroke();
        const [px, py] = xy(r, a);
        x.beginPath();
        x.arc(px, py, 0.018, 0, TAU);
        Rn() < 0.5 ? x.fill() : x.stroke();
        if (Rn() < 0.12) x.fillRect(px - 0.04, py - 0.025, 0.08, 0.05);
      }
    });
  }
  const dial = (row) =>
    tex(2048, 2.6, (x) => {
      const Rn = rng(19 + row * 8);
      x.fillStyle = '#e6d3a6';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      for (const [r, size, n] of [
        [
          [2.515, 0.145, 150],
          [2.335, 0.12, 164],
        ][row],
      ]) {
        x.font = `600 ${size}px "IBM Plex Mono", monospace`;
        for (let i = 0; i < n; i++) {
          if (i % 17 > 14) continue;
          const a = (i / n) * TAU;
          x.save();
          x.rotate(a);
          x.fillText(String((Rn() * 10) | 0), 0, -r);
          x.restore();
        }
      }
    });
  const rails = tex(1024, 1.3, (x) => {
    x.strokeStyle = 'rgba(205,170,110,.55)';
    x.lineWidth = 0.008;
    for (const r of [0.82, 1.04, 1.26]) {
      x.beginPath();
      x.arc(0, 0, r, 0, TAU);
      x.stroke();
    }
    for (let i = 0; i < 96; i++) {
      x.beginPath();
      x.moveTo(...xy(1.04, (i / 96) * TAU));
      x.lineTo(...xy(i % 4 ? 1.09 : 1.16, (i / 96) * TAU));
      x.stroke();
    }
  });

  const sfx = voice(),
    move = movement({ still, on: (k) => sfx.play(k) });
  let rotor,
    rings = [],
    extras = [],
    dials = [],
    drops,
    frosts = [];
  // put every copy of a part where the movement says it is
  const O = {},
    m1 = new THREE.Matrix4(),
    m2 = new THREE.Matrix4();
  function place({ p, m }) {
    p.copies.forEach((c, i) => {
      move.pose(p.id, c, i, O, p);
      const cs = Math.cos(c.rot),
        sn = Math.sin(c.rot),
        pc = Math.cos(O.r),
        ps = Math.sin(O.r),
        lx = O.x + O.px - (O.px * pc - O.py * ps),
        ly = O.y + O.py - (O.px * ps + O.py * pc);
      m1.makeRotationZ(c.rot + O.r);
      if (O.ry) m1.multiply(m2.makeRotationY(O.ry));
      m1.setPosition(c.x + lx * cs - ly * sn, c.y + lx * sn + ly * cs, p.z + O.z);
      if (O.rot) m1.premultiply(m2.makeRotationZ(O.rot));
      m.setMatrixAt(i, m1);
    });
    m.instanceMatrix.needsUpdate = true;
  }
  function assemble() {
    rotor = new THREE.Group();
    scene.add(rotor);
    for (const p of rotorParts()) {
      const group = new THREE.Group(),
        m = new THREE.InstancedMesh(p.bag.geometry(), MAT, p.copies.length);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      group.add(m);
      rotor.add(group);
      const r = { p, group, m };
      place(r);
      m.userData.part = p;
      rings.push(r);
    }
    const flatLayer = (layer, mesh) => {
      rotor.add(mesh);
      extras.push({ layer, m: mesh, z: mesh.position.z });
      return mesh;
    };
    flatLayer(1, ringMesh(2.95, 3.66, -0.9, board(2.95, 3.66, 3, '#15130f', ['#c29d5c', '#97793f', '#e3c587'], 760)));
    flatLayer(1, ringMesh(0.01, 3.0, -1.02, board(0.01, 3.0, 8, '#100f0d', ['#4d3e25', '#6b552f', '#35301f'], 700)));
    for (const row of [0, 1]) {
      const map = dial(row);
      dials.push(
        flatLayer(
          3,
          ringMesh(
            row ? 2.25 : 2.43,
            row ? 2.41 : 2.6,
            -0.345,
            map,
            { emissiveMap: map, emissive: '#6a5530', metalness: 0.2 },
            2.6,
          ),
        ),
      );
    }
    flatLayer(4, ringMesh(1.75, 2.22, -0.66, board(1.75, 2.22, 12, 'rgba(0,0,0,0)', ['#d0ad6a', '#94763e'], 300)));
    flatLayer(8, ringMesh(0.78, 1.28, -0.47, rails));
    // the glass ring over the dials, its bright lips and wire arcs
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#fff3df',
      transparent: true,
      opacity: 0.22,
      roughness: 0.04,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 4.5,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.2, 24, 200), glass);
    dome.scale.z = 0.7;
    dome.position.z = -0.1;
    flatLayer(3.6, dome);
    const lip = new THREE.MeshStandardMaterial({
      color: '#e8d9b8',
      metalness: 0.6,
      roughness: 0.15,
      transparent: true,
      opacity: 0.55,
    });
    for (const [r, z] of [
      [3.11, -0.12],
      [2.69, -0.1],
      [2.98, 0.035],
    ]) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 220), lip);
      m.position.z = z;
      flatLayer(3.6, m);
    }
    // frosted guard arcs at the rim of the glass, and the clear drops riding on it
    const frost = new THREE.MeshPhysicalMaterial({
      color: '#cfd3d6',
      transparent: true,
      opacity: 0.3,
      roughness: 0.22,
      clearcoat: 1,
      envMapIntensity: 2.2,
      depthWrite: false,
      side: 2,
    });
    for (const a of [-1.05, 0.55, 2.15, 4.0]) {
      const m = new THREE.Mesh(new THREE.RingGeometry(3.9, 4.0, 40, 1, Math.PI / 2 - a - 0.34, 0.68), frost);
      m.position.z = -0.22;
      frosts.push(flatLayer(3.6, m));
    }
    drops = [];
    for (const [r, a] of [
      [2.45, -1.22],
      [2.52, -1.04],
      [2.47, -0.86],
      [2.45, 3.62],
      [2.52, 3.8],
      [2.47, 3.98],
    ]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 12), glass);
      m.scale.set(0.8, 1.15, 0.45);
      m.position.set(...pol(r, a), 0.02);
      m.rotation.z = -a;
      flatLayer(3.8, m);
      drops.push([m, r, a]);
      const n = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 24), lip);
      n.position.set(...pol(r, a), 0.03);
      flatLayer(3.8, n);
      drops.push([n, r, a]);
    }
    const Rn = rng(31);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU,
        r = 2.93 + Rn() * 0.14,
        pts = [
          [r - 0.2, a - 0.05],
          [r, a - 0.045],
          [r + 0.04, a],
          [r, a + 0.045],
          [r - 0.2, a + 0.05],
        ].map(([rr, t]) => new THREE.Vector3(...pol(rr, t), 0.07));
      const m = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2), 40, 0.006, 5),
        lip,
      );
      flatLayer(3.6, m);
    }
  }
  // backdrop: faint drafting circles
  const back = new THREE.Group();
  scene.add(back);
  for (const r of [5.35, 5.9, 6.7, 7.8]) {
    const g = new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 241 }, (_, i) => new THREE.Vector3(...pol(r, (i / 240) * TAU), -2)),
    );
    back.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#4a463d', transparent: true, opacity: 0.55 })));
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.3 }));
  floor.position.z = -1.25;
  floor.receiveShadow = true;
  scene.add(floor);
  R.setClearColor('#171614', 1);
  R.toneMappingExposure = 1.02;

  let open = el.get('spread'),
    openGoal = open,
    pace = 1;
  function step(dt) {
    open += (openGoal - open) * Math.min(1, dt * 6);
    // fixed small steps keep the springs steady at any frame rate
    let left = dt * pace;
    while (left > 1e-6) {
      const h = Math.min(left, 1 / 120);
      move.step(h);
      left -= h;
    }
    const lift = (l) => (l - 5) * 0.2 * open;
    for (const r of rings) {
      const [rx, ry] = move.tilt(r.p.layer);
      r.group.position.z = lift(r.p.layer);
      r.group.rotation.set(rx, ry, 0);
      if (r.p.id) place(r);
      if (r.p.layer === 0 && r.p.id) r.group.scale.setScalar(1 + 0.1 * open);
    }
    for (const e of extras) e.m.position.z = e.z + lift(e.layer);
    const q = move.ring.x;
    dials[0].rotation.z = -q;
    dials[1].rotation.z = q;
    frosts.forEach((m, i) => (m.rotation.z = (i % 2 ? 1 : -1) * q * 0.5));
    drops.forEach(([m, r, a], i) => {
      const b = a + move.eye() * (i < 6 ? 1 : -0.8) * (1 + ((i >> 1) % 3) * 0.12),
        [x, y] = pol(r, b);
      m.position.x = x;
      m.position.y = y;
      m.rotation.z = -b;
    });
    U.uLit.value = move.lit();
    core.intensity = 0.7 + 2.4 * move.lit();
    rotor.rotation.z = move.shake() * 0.05;
  }

  assemble();
  back.visible = floor.visible = true;
  sfx.set(el.get('sound'));
  move.S.run = el.get('run') && !still;
  const DIST = 33,
    VIEWS = {
      front: { yaw: 0, pitch: 0, d: DIST, c: [0, 0, 0] },
      angle: { yaw: -0.6, pitch: 0.4, d: DIST * 1.02, c: [0, 0, -0.3] },
      side: { yaw: -1.15, pitch: 0.14, d: DIST * 1.05, c: [0, 0, -0.2] },
      close: { yaw: -0.3, pitch: 0.3, d: 11, c: [0, 0, -0.2] },
    };
  return stage(R, V, el, {
    scene,
    cam,
    views: VIEWS,
    ground: [back, floor],
    exposure: 1.02,
    backdrop: '#171614',
    step(dt) {
      openGoal = el.get('spread');
      step(dt);
    },
    set(n) {
      if (n === 'run') move.S.run = el.get('run') && !still;
      else if (n === 'sound') sfx.set(el.get('sound'));
    },
    press() {
      move.advance();
    },
    tap(ray) {
      const f = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0.35), new THREE.Vector3());
      if (!f) return;
      const r = Math.hypot(f.x, f.y);
      if (r > 3.95 && r < 5.3) move.toggle((Math.round(Math.atan2(f.x, f.y) / (TAU / 14) - 0.5) + 28) % 14);
      else if (r < 3.95) move.advance();
    },
    advance(n) {
      for (let i = 0; i < n; i++) move.advance();
    },
    dispose() {
      pm.dispose();
    },
  });
}
