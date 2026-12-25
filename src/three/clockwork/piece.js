/* The clockwork memory orb as a component: fourteen records from records/all.json on a turning ring, loaded one at a time into a glass orb. */
import * as THREE from '../../vendor/three.module.min.js';
import { build as wheelParts, N, POD, R as GLASS } from './wheel.js';
import { pol, TAU } from './kit.js';
import { movement, voice } from './motion.js';
import { RECORDS, shelf, face, ROMAN } from './memories.js';
import { stage } from '../machines/stage.js';
import { suit } from '../finish.js';

const ROOT = new URL('../../../', import.meta.url);
export const single = true;
export async function build(kit, _, el) {
  if (!RECORDS.length) {
    const all = await (await fetch(new URL('records/all.json', ROOT))).json();
    if (!RECORDS.length)
      RECORDS.push(
        ...all
          .slice(0, N)
          .map((r) => ({ ...r, img: r.img && new URL(r.img, ROOT).href, vid: r.vid && new URL(r.vid, ROOT).href })),
      );
  }
  await kit.fonts('700 40px Cinzel');
  const R = kit.renderer();
  return (V) => machine(R, V, el);
}
export const live = (make, V) => make(V);

function machine(R, V, el) {
  const still = V.still,
    C = (c) => new THREE.Color(c),
    scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(20, 1, 1, 200);
  const wallAndLines = [];
  // ---- light: a warm workshop with one cool window ----
  const pm = new THREE.PMREMGenerator(R),
    room = new THREE.Scene();
  room.background = C('#54443a').multiplyScalar(0.95);
  const panel = (w, h, x, y, z, i, c) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i * 0.95), side: 2 }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(9, 4, -3, 8, 5, 5.2, '#fff0d6');
  panel(2.2, 9, -9, 1, 3, 3.0, '#ffd9a6');
  panel(1.8, 8, 9, 0, 2, 1.8, '#ffeedd');
  panel(9, 3.2, 1, 3.4, 10, 1.25, '#ffe2b4');
  panel(9, 2.0, -1, -2.2, 10, 0.7, '#ffc98a');
  panel(12, 1.4, 0, -7, 5, 1.0, '#e89a58');
  panel(2.4, 2.4, 4, 5, 8, 2.2, '#ffffff');
  panel(12, 6, 0, 2, -9, 0.8, '#8a5a3a');
  scene.environment = pm.fromScene(room, 0.03).texture;
  const key = new THREE.DirectionalLight('#ffe9c8', 2.9);
  key.position.set(-5, 9, 11);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 6.5, bottom: -7.5, near: 2, far: 34 });
  key.shadow.normalBias = 0.014;
  key.shadow.bias = -0.0004;
  key.shadow.radius = 3;
  scene.add(key);
  scene.add(new THREE.HemisphereLight('#ffe8cc', '#2a1710', 0.5));
  const cool = new THREE.DirectionalLight('#cfe4ff', 0.25);
  cool.position.set(8, 2, -3);
  scene.add(cool);
  const heart = new THREE.PointLight('#a8e2ff', 0, 4.2, 1.6);
  heart.position.set(0, 0, 1.9);
  scene.add(heart);

  // ---- metal: one material, coloured by each part's slot ----
  // main second accent under frame brass rubber glow pale copper cast
  const P = [
      '#c39a52',
      '#241d19',
      '#b3261c',
      '#4b2015',
      '#f0cf8a',
      '#a67a38',
      '#0b0908',
      '#18a4e0',
      '#d8d0c0',
      '#b8683c',
      '#3d3631',
    ],
    M = [0.92, 0.4, 0.3, 0.18, 0.95, 0.95, 0.1, 0, 0.92, 0.92, 0.8],
    Rg = [0.3, 0.42, 0.3, 0.42, 0.22, 0.32, 0.6, 0.4, 0.26, 0.32, 0.4];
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
        `int k = int(vT.x + .5); vec3 c = uPal[k]; float gr = vn(vP.xy * 7. + vP.z * 5.) * .6 + vn(vP.xy * 34. + vP.z * 20.) * .4;
if (k == 3) { float w = vn(vec2(vP.x * 1.4 + vP.z, (vP.y + vP.z) * 16.)) * .6 + vn(vec2(vP.x * 5., (vP.y + vP.z) * 46.)) * .4; c *= .62 + .8 * w; }   // walnut
c *= mix(1., 1.35, step(.9, vT.z) * step(.2, uM[k])); c *= mix(1., .70, step(.3, vT.z) * step(vT.z, .5));
if (uM[k] > .85) c = mix(c, c * vec3(.62, .50, .42), smoothstep(.55, .95, vn(vP.xy * 1.9 + vP.z * 2. + 7.)) * .45);   // old lacquer, darker in places
diffuseColor.rgb = c * (.94 + .12 * gr);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = uRg[k] + .14 * gr - .07;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = uM[k];')
      .replace('#include <emissivemap_fragment>', 'if (k == 7) totalEmissiveRadiance += uPal[7] * (.16 + .42 * uLit);');
  };

  // ---- the room behind ----
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { uA: { value: 1 }, uC: { value: new THREE.Vector2(0.5, 0.5) }, uL: { value: 1 } },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader:
        `varying vec2 v; uniform float uA, uL; uniform vec2 uC; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec2 p = (v - uC) * vec2(uA, 1.); float d = length(p * vec2(.85, 1.)); vec3 c = mix(vec3(.105, .050, .024), vec3(.008, .0035, .0025), smoothstep(.0, .92, d)); c += vec3(.002, .010, .014) * exp(-d * d * 9.) * uL; c += (h(gl_FragCoord.xy) - .5) * .003; gl_FragColor = vec4(c, 1.); #include <colorspace_fragment>
}`.replace('; #include', ';\n#include'),
    }),
  );
  wall.frustumCulled = false;
  wall.renderOrder = -10;
  scene.add(wall);
  wallAndLines.push(wall);
  const soft = (inner, outer) => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d'),
      g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  };
  // working drawings chalked on the wall
  {
    const back = new THREE.Group(),
      ln = (pts, o = 0.28) =>
        back.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(pts.map(([x, y]) => new THREE.Vector3(x, y, -3.2))),
            new THREE.LineBasicMaterial({ color: '#c08a4c', transparent: true, opacity: o, depthWrite: false }),
          ),
        ),
      arc = (r, a, b, o) =>
        ln(
          Array.from({ length: 160 }, (_, i) => pol(r, a + ((b - a) * i) / 159)),
          o,
        );
    arc(4.75, 0, TAU, 0.3);
    arc(4.9, 0, TAU, 0.12);
    arc(6.1, -1.9, 1.9, 0.22);
    arc(8.2, -1.7, 1.7, 0.12);
    for (let i = 0; i < 84; i++) {
      const a = (i / 84) * TAU;
      ln([pol(4.75, a), pol(i % 6 ? 4.82 : 5.0, a)], 0.3);
    }
    for (let i = 0; i < 14; i++) {
      const a = ((i + 0.5) / 14) * TAU;
      if (Math.cos(a) > -0.5) ln([pol(5.1, a), pol(8.2, a)], 0.1);
    }
    scene.add(back);
    wallAndLines.push(back);
  }

  // ---- assembling ----
  const sfx = voice(),
    move = movement({ still, on: (k) => sfx.play(k) }),
    records = shelf(still);
  const rig = new THREE.Group(),
    tilt = new THREE.Group(),
    half = new THREE.Group();
  scene.add(rig);
  rig.add(tilt, half);
  const moving = [],
    layers = [],
    O = {},
    m1 = new THREE.Matrix4(),
    m2 = new THREE.Matrix4(),
    v1 = new THREE.Vector3(),
    v2 = new THREE.Vector3();
  function place({ p, m }) {
    p.copies.forEach((c, i) => {
      move.pose(p.id, c, i, O);
      const cs = Math.cos(c.rot),
        sn = Math.sin(c.rot),
        pc = Math.cos(O.r),
        ps = Math.sin(O.r),
        lx = O.x + O.px - (O.px * pc - O.py * ps),
        ly = O.y + O.py - (O.px * ps + O.py * pc);
      m1.makeRotationZ(c.rot + O.r);
      if (O.ry) m1.multiply(m2.makeRotationY(O.ry));
      if (O.rx) m1.multiply(m2.makeRotationX(-O.rx));
      m1.setPosition(c.x + lx * cs - ly * sn, c.y + lx * sn + ly * cs, p.z + O.z);
      if (O.rot) m1.premultiply(m2.makeRotationZ(O.rot));
      m.setMatrixAt(i, m1);
    });
    m.instanceMatrix.needsUpdate = true;
  }
  const pods = [],
    domeU = {
      uT: { value: null },
      uAsp: { value: 1 },
      uLit: { value: 0 },
      uTime: { value: 0 },
      uPlain: { value: 1 },
      uFull: { value: 0 },
    };
  let glow, glow2, bead, halo, steam;
  function assemble() {
    for (const p of wheelParts()) {
      const m = new THREE.InstancedMesh(p.bag.geometry(), MAT, p.copies.length);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      (p.tilt === 1 ? tilt : p.tilt ? half : rig).add(m);
      const r = { p, m };
      if (!p.id) p.id = 'fixed';
      place(r);
      if (p.id !== 'fixed') moving.push(r);
      layers.push({ m, l: p.layer });
    }
    const add = (l, m, to = rig) => {
      to.add(m);
      if (l !== null) layers.push({ m, l, z: m.position.z });
      return m;
    };
    // the memory: a shallow lens of picture behind the iris
    const dome = new THREE.SphereGeometry(3.4, 64, 24, 0, TAU, 0, Math.asin(1.42 / 3.4));
    dome.rotateX(Math.PI / 2);
    dome.translate(0, 0, -3.4 * Math.cos(Math.asin(1.42 / 3.4)) - 0.22);
    add(
      7,
      new THREE.Mesh(
        dome,
        new THREE.ShaderMaterial({
          uniforms: domeU,
          vertexShader:
            'varying vec3 vP, vV; void main(){ vP = position; vec4 w = modelViewMatrix * vec4(position, 1.); vV = (transpose(mat3(modelViewMatrix)) * -normalize(w.xyz)); gl_Position = projectionMatrix * w; }',
          fragmentShader: `varying vec3 vP, vV; uniform sampler2D uT; uniform float uAsp, uLit, uTime, uPlain, uFull;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
vec3 pic(vec2 q){ // the picture fills the circle and, when wide, drifts slowly from side to side
  float room = max(0., uAsp - 1.); vec2 uv = uAsp > 1. ? vec2(.5 + (q.x * .5 + sin(uTime * .16) * room * .42) / uAsp, .5 + q.y * .5) : vec2(.5 + q.x * .5, .5 + (q.y * .5 + sin(uTime * .16) * (1. / uAsp - 1.) * .35) * uAsp); return texture2D(uT, clamp(uv, .001, .999)).rgb; }
void main(){ vec3 v = normalize(vV); vec2 p = vP.xy / 1.42; float r = length(p); vec2 par = v.xy / max(.35, v.z);
  vec2 q = p * (.86 + .14 * r * r) - par * .16; vec3 c = pic(q); float ca = .010 * r; c.r = pic(q * (1. + ca)).r; c.b = pic(q * (1. - ca)).b;
  float l = dot(c, vec3(.3, .59, .11)); vec3 tone = mix(vec3(.045, .018, .010), vec3(.62, .33, .13), smoothstep(0., .55, l)); tone = mix(tone, vec3(1., .84, .58), smoothstep(.5, 1., l));
  c = mix(mix(tone, c * vec3(1.02, .88, .70), .42 + .4 * uFull), c, uPlain);   // seen through old amber glass, truer when read close
  float ang = atan(p.x, p.y); c += vec3(.95, .72, .38) * (smoothstep(.006, .0, abs(r - .90)) * .5 + smoothstep(.004, .0, abs(r - .935)) * step(.5, fract(ang * 60. / 6.28318)) * .8) * (1. - uFull * .5);
  vec2 g = p * 7. + par * 1.6; g *= .42; float m = n(g + vec2(uTime * .10, -uTime * .16)) * .55 + n(g * 2.1 - uTime * .12) * .3 + n(g * 4.3 + uTime * .1) * .15; c += vec3(.04, .20, .27) * smoothstep(.42, .85, m) * (1. - .7 * uFull) * (.35 + .65 * r);
  vec2 s = p * 11. + par * 3. + vec2(sin(uTime * .3), -uTime * .22), si = floor(s); vec2 sf = fract(s) - .5 - (vec2(h(si), h(si + 9.)) - .5) * .6; c += vec3(.5, .9, 1.) * smoothstep(.07, .0, length(sf)) * step(.80, h(si + 3.)) * (.5 + .5 * sin(uTime * 2. + h(si) * 40.));
  float edge = smoothstep(1., .55, r); c *= .16 + .92 * edge; c += vec3(.10, .42, .60) * pow(r, 11.) * .34; c *= uLit * (1. - .22 * uFull); c += vec3(.35, .85, 1.) * pow(max(0., 1. - uLit), 2.) * exp(-r * r * 5.) * .25;
  gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
}`,
        }),
      ),
      tilt,
    );
    // the glass
    const cap = new THREE.SphereGeometry(GLASS, 72, 36, 0, TAU, 0, TAU / 4);
    cap.rotateX(Math.PI / 2);
    const glass = add(
      7.6,
      new THREE.Mesh(
        cap,
        new THREE.MeshPhysicalMaterial({
          color: '#ffe9c9',
          transparent: true,
          opacity: 0.07,
          roughness: 0.03,
          clearcoat: 1,
          clearcoatRoughness: 0.02,
          envMapIntensity: 5,
          depthWrite: false,
        }),
      ),
      tilt,
    );
    glass.renderOrder = 5;
    const rim = add(
      7.6,
      new THREE.Mesh(
        cap,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: { uLit: domeU.uLit },
          vertexShader:
            'varying vec3 vN, vV; void main(){ vec4 w = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -w.xyz; gl_Position = projectionMatrix * w; }',
          fragmentShader: `varying vec3 vN, vV; uniform float uLit; void main(){ vec3 n = normalize(vN), v = normalize(vV); float f = pow(1. - max(0., dot(n, v)), 2.6); vec3 r = reflect(-v, n);
  float win = smoothstep(.10, .06, abs(r.x + .52)) * smoothstep(.17, .13, abs(r.y - .60)) + smoothstep(.10, .06, abs(r.x + .29)) * smoothstep(.17, .13, abs(r.y - .60)); float low = smoothstep(.5, .95, dot(r, normalize(vec3(.5, -.75, .3))));
  gl_FragColor = vec4(mix(vec3(1., .74, .42), vec3(.35, .82, 1.), .35 + .4 * uLit) * f * .55 + vec3(1., .95, .86) * win * .34 + vec3(1., .6, .3) * low * .10, 1.); }`,
        }),
      ),
      tilt,
    );
    rim.renderOrder = 6;
    // the dial's two painted rows: numerals turn with the wheel, the minute scale stays
    const ringMesh = (r0, r1, z, fn) => {
      const c = document.createElement('canvas');
      c.width = c.height = 2048;
      const x = c.getContext('2d'),
        k = 1024 / r1;
      x.setTransform(k, 0, 0, k, 1024, 1024);
      x.fillStyle = x.strokeStyle = '#f0d9a4';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      fn(x);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      const g = new THREE.RingGeometry(r0, r1, 180, 1),
        p = g.attributes.position,
        uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / r1 / 2 + 0.5, p.getY(i) / r1 / 2 + 0.5);
      const m = new THREE.Mesh(
        g,
        new THREE.MeshStandardMaterial({
          map: t,
          emissiveMap: t,
          emissive: '#7a5c2c',
          transparent: true,
          depthWrite: false,
          roughness: 0.4,
          metalness: 0.3,
        }),
      );
      m.position.z = z;
      m.receiveShadow = true;
      return add(4, m);
    };
    const spun = (x, r, a, fn) => {
      x.save();
      x.rotate(a);
      x.translate(0, -r);
      fn();
      x.restore();
    };
    rings.num = ringMesh(2.14, 2.34, 0.034, (x) => {
      for (let i = 0; i < N; i++) {
        x.font = '700 .135px Cinzel, serif';
        spun(x, 2.235, (i / N) * TAU, () => x.fillText(ROMAN[i], 0, 0));
        for (let k = 1; k < 6; k++)
          spun(x, 2.235, ((i + k / 6) / N) * TAU, () => {
            if (k === 3) {
              x.beginPath();
              x.moveTo(0, -0.05);
              x.lineTo(0.028, 0);
              x.lineTo(0, 0.05);
              x.lineTo(-0.028, 0);
              x.fill();
            } else x.fillRect(-0.005, -0.035, 0.01, 0.07);
          });
      }
    });
    rings.min = ringMesh(2.0, 2.13, 0.034, (x) => {
      for (let i = 0; i < 180; i++)
        spun(x, 2.06, (i / 180) * TAU, () =>
          x.fillRect(
            -0.004,
            i % 15 ? (i % 5 ? 0.01 : -0.02) : -0.045,
            i % 15 ? 0.008 : 0.014,
            i % 15 ? (i % 5 ? 0.04 : 0.07) : 0.095,
          ),
        );
    });
    // pod faces
    for (let i = 0; i < N; i++) {
      const t = face(i),
        m = new THREE.Mesh(
          new THREE.CircleGeometry(0.205, 40),
          new THREE.MeshStandardMaterial({
            map: t,
            emissiveMap: t,
            emissive: '#ffffff',
            emissiveIntensity: 0.25,
            roughness: 0.35,
            metalness: 0.1,
          }),
        ),
        g = new THREE.Mesh(
          new THREE.SphereGeometry(0.3, 24, 10, 0, TAU, 0, 0.74),
          new THREE.MeshPhysicalMaterial({
            color: '#fff',
            transparent: true,
            opacity: 0.1,
            roughness: 0.04,
            clearcoat: 1,
            envMapIntensity: 4,
            depthWrite: false,
          }),
        );
      g.geometry.rotateX(Math.PI / 2);
      g.position.z = -0.2;
      m.add(g);
      add(3, m);
      pods.push(m);
    }
    halo = add(
      3,
      new THREE.Mesh(
        new THREE.TorusGeometry(0.315, 0.016, 8, 60),
        new THREE.MeshBasicMaterial({ color: '#7fe0ff', transparent: true }),
      ),
    );
    halo.position.set(0, POD, 0.33);
    // light in the loader's tube, running down from the pod to the orb
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 1.0, 20, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: '#bfefff',
        transparent: true,
        opacity: 0.28,
        roughness: 0.05,
        clearcoat: 1,
        envMapIntensity: 3,
        depthWrite: false,
      }),
    );
    tube.position.set(0, 2.62, 0.35);
    add(8, tube);
    const spr = (tex, s, x, y, z, l, c = '#fff') => {
      const m = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex,
          color: c,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      m.scale.setScalar(s);
      m.position.set(x, y, z);
      return add(l, m);
    };
    const cy = soft('rgba(190,240,255,1)', 'rgba(20,120,190,0)');
    bead = spr(cy, 0.5, 0, 3.1, 0.42, 8);
    glow = spr(cy, 0.9, 0, POD, 0.42, 3);
    glow2 = spr(cy, 1.2, 0, 1.75, 0.55, 8);
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 1.0, 10),
      new THREE.MeshBasicMaterial({ color: '#8fe4ff', transparent: true }),
    );
    core.position.set(0, 2.62, 0.35);
    rings.core = add(8, core);
    // steam
    const st = soft('rgba(255,236,214,.55)', 'rgba(255,220,190,0)');
    steam = Array.from({ length: still ? 0 : 26 }, () => {
      const m = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: st, transparent: true, depthWrite: false, opacity: 0 }),
      );
      m.userData = { t: 9, v: [0, 0] };
      rig.add(m);
      return m;
    });
  }
  const rings = {};
  let view = el.get('view'),
    open = el.get('spread'),
    openGoal = open,
    zoomed = 0;
  const VIEWS = {
    front: { yaw: 0, pitch: 0, c: [0, 0, 0], h: 8.6, w: 8.6 },
    angle: { yaw: -0.62, pitch: 0.2, c: [0, 0, 0], h: 9.0, w: 8.8 },
    side: { yaw: -1.32, pitch: 0.08, c: [0, 0, 0], h: 9.0, w: 6 },
    orb: { yaw: 0, pitch: 0.02, c: [0, 0, 0], h: 4.7, w: 4.6 },
  };
  let mem = null;
  move.onswap = (i) => {
    if (mem && mem.video) mem.video.pause();
    mem = records(i);
    if (mem.video && !still) mem.video.play().catch(() => {});
    records((i + 1) % N);
    records((i + N - 1) % N);
    if (mem.video && !still) mem.video.play().catch(() => {});
  };
  // ---- every frame ----
  function step(dt) {
    let left = dt;
    while (left > 1e-6) {
      const h = Math.min(left, 1 / 120);
      move.step(h);
      left -= h;
    }
    open += (openGoal - open) * Math.min(1, dt * 5);
    const lift = (l) => (l - 3) * 0.42 * open;
    const [rx, ry] = move.tilt(),
      keep = 1 - 0.7 * zoomed;
    tilt.rotation.set(rx * keep, ry * keep, 0);
    half.rotation.set(rx * 0.45 * keep, ry * 0.45 * keep, 0);
    for (const r of moving) place(r);
    for (const { m, l, z = 0 } of layers) m.position.z = z + lift(l);
    const ring = move.ring.x;
    rings.num.rotation.z = ring;
    for (let i = 0; i < N; i++) {
      const [x, y] = pol(POD, (i / N) * TAU - ring),
        j = move.jaw(i);
      pods[i].position.set(x, y, 0.262 + 0.1 * j + lift(3));
      pods[i].material.emissiveIntensity = 0.22 + 1.1 * j;
    }
    if (mem) {
      domeU.uT.value = mem.tex;
      domeU.uAsp.value = mem.aspect;
      domeU.uPlain.value = mem.plain;
    }
    domeU.uTime.value += still ? 0 : dt;
    zoomed += ((view === 'orb' ? 1 : 0) - zoomed) * Math.min(1, dt * 4);
    domeU.uFull.value = zoomed;
    const lit = move.lit(),
      ld = move.pulse(),
      ph = move.S.phase,
      on = ph === 'dwell' ? 0.55 : ph === 'load' ? 1 : 0;
    domeU.uLit.value = lit;
    U.uLit.value = 0.45 + 0.55 * lit + (ph === 'load' ? 0.8 : 0);
    heart.intensity = 1.2 * lit + (ph === 'load' ? 3.2 * Math.sin(ld * Math.PI) : 0);
    halo.material.opacity = move.jaw(move.top()) * 0.9;
    glow.material.opacity = move.jaw(move.top()) * 0.3;
    bead.material.opacity = ph === 'load' ? Math.sin(Math.min(1, ld * 1.02) * Math.PI) : 0;
    bead.position.y = 3.2 - 1.3 * ld;
    glow2.material.opacity = ph === 'load' ? ld * 0.9 : 0.28 * lit;
    rings.core.material.opacity = on * 0.8;
    wall.material.uniforms.uL.value = lit;
    // steam from the valve, the governor's boiler and the loader
    if (move.S.steam > 0 && steam.length) {
      const n = Math.round(8 * move.S.steam);
      move.S.steam = 0;
      for (let i = 0; i < n; i++) {
        const m = steam.find((s) => s.userData.t > 1);
        if (!m) break;
        m.position.set(0.3 * (i % 2 ? 1 : -1), 2.95, 0.4);
        m.userData = { t: -0.05 * i, v: [(Math.random() - 0.5) * 0.5 + (i % 2 ? 0.7 : -0.7), 0.15], s: 0.35 };
      }
    }
    for (const m of steam) {
      const u = m.userData;
      u.t += dt * 0.75;
      if (u.t < 0 || u.t > 1) {
        m.material.opacity = 0;
        continue;
      }
      m.position.x += u.v[0] * dt * (1 - u.t);
      m.position.y += u.v[1] * dt * (1 - u.t * 0.6);
      m.scale.setScalar(u.s * (0.4 + 1.8 * u.t));
      m.material.opacity = 0.32 * Math.sin(Math.sqrt(u.t) * Math.PI);
      m.material.rotation = u.t * 0.6 + u.v[0];
    }
    rig.position.y = move.shake() * 0.012;
    rig.rotation.z = move.shake() * 0.012;
  }

  const first = Math.max(
    0,
    RECORDS.findIndex((r) => r.code === el.get('record')),
  );
  assemble();
  move.onswap = ((swap) => (i) => {
    swap(i);
    const { code, title } = RECORDS[i];
    if (el.get('record') === code) return;
    el.record = code;
    el.emit('fui-change', { index: i, code, title }, !el.get('run'));
  })(move.onswap);
  if (still) {
    move.pick(first);
    move.settle();
  } else {
    move.onswap(first);
    move.pick(first);
  }
  sfx.set(el.get('sound'));
  const choose = (i) => move.pick(((i % N) + N) % N);
  let since = 0;
  suit(scene, { tint: '#3fd0ff' });
  return stage(R, V, el, {
    scene,
    cam,
    views: VIEWS,
    ground: wallAndLines,
    exposure: 1.06,
    step(dt) {
      view = el.get('view');
      openGoal = el.get('spread');
      if (el.get('run')) {
        since += dt;
        if (since > 4.5) {
          since = 0;
          choose(move.current() + 1);
        }
      }
      step(dt);
    },
    set(n) {
      if (n === 'record') {
        const i = RECORDS.findIndex((r) => r.code === el.get('record'));
        if (i >= 0) choose(i);
      } else if (n === 'sound') sfx.set(el.get('sound'));
    },
    press() {
      choose(move.current() + 1);
    },
    tap(ray) {
      const f = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.3), new THREE.Vector3());
      if (!f) return;
      const r = Math.hypot(f.x, f.y);
      if (r < 1.8) el.view = el.get('view') === 'orb' ? 'front' : 'orb';
      else if (r > 3.3 && r < 4.02) choose(Math.round((Math.atan2(f.x, f.y) + move.ring.x) / (TAU / N)));
    },
    look(p) {
      move.look(-p.y * 0.11, p.x * 0.14);
    },
    advance(n) {
      choose(move.current() + n);
    },
    dispose() {
      pm.dispose();
    },
  });
}
