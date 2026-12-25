/* The hex memory orb as a component: fourteen records from records/all.json on a turning ring, loaded one at a time into a glass orb. */
import * as THREE from '../../vendor/three.module.min.js';
import { build as wheelParts, N, POD, R as GLASS, LENS } from './wheel.js';
import { pol, TAU } from './kit.js';
import { movement, voice } from './motion.js';
import { RECORDS, shelf, face } from './memories.js';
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
  await kit.fonts('400 40px Marcellus');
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
  // ---- light: a cool studio with one warm window, soft and wide so the gold reads in broad planes ----
  const pm = new THREE.PMREMGenerator(R),
    room = new THREE.Scene();
  room.background = C('#39424f').multiplyScalar(0.95);
  const panel = (w, h, x, y, z, i, c) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i * 0.95), side: 2 }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(10, 4.5, -3, 8, 5, 5.0, '#fff4e2');
  panel(2.4, 9, -9, 1, 3, 2.6, '#ffe9cc');
  panel(2.0, 8, 9, 0, 2, 2.0, '#d6e6ff');
  panel(11, 4.4, -1, 4.0, 10, 2.5, '#fff3e0');
  panel(9, 2.4, 1, -3.4, 10, 0.9, '#c9d8f4');
  panel(5, 2.6, 2, 0.2, 11, 1.1, '#ffe9c6');
  panel(12, 1.4, 0, -7, 5, 1.1, '#9db8e8');
  panel(12, 6, 0, 2, -9, 0.8, '#7f93b8');
  scene.environment = pm.fromScene(room, 0.04).texture;
  const key = new THREE.DirectionalLight('#fff1dc', 2.5);
  key.position.set(-5, 8, 11);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -5.4, right: 5.4, top: 5.4, bottom: -5.4, near: 2, far: 30 });
  key.shadow.normalBias = 0.014;
  key.shadow.bias = -0.0004;
  key.shadow.radius = 4;
  scene.add(key);
  scene.add(new THREE.HemisphereLight('#e9f1ff', '#141a28', 0.45));
  const heart = new THREE.PointLight('#8fd4ff', 0, 3.6, 1.6);
  heart.position.set(0, 0, 1.5);
  scene.add(heart);

  // ---- metal: one material, coloured by each part's slot ----
  // gold, ink, (unused), marble, pale gold, deep gold, black, light, ivory, (unused), slate
  const P = [
      '#ecd09a',
      '#0a0f1d',
      '#b3261c',
      '#0b0c10',
      '#fbecca',
      '#c59c5a',
      '#050608',
      '#1f9fe6',
      '#e9e4d8',
      '#b8683c',
      '#2a3348',
    ],
    M = [1, 0.35, 0.3, 0.15, 1, 1, 0.1, 0, 0.3, 0.9, 0.7],
    Rg = [0.27, 0.4, 0.3, 0.16, 0.2, 0.3, 0.6, 0.4, 0.3, 0.32, 0.36];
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
        `int k = int(vT.x + .5); vec3 c = uPal[k]; float vein = 0.;
if (k == 3) { // black marble with gold run into its cracks
  vec2 p = vP.xy * .85 + vP.z * .4; vec2 q = p + 1.1 * vec2(vn(p * 1.3 + 3.), vn(p * 1.3 + 11.)) + .22 * vec2(vn(p * 6.), vn(p * 6. + 5.));
  float a = abs(vn(q * 1.25) - .5), b = abs(vn(q * 2.3 + 20.) - .5), thick = vn(p * 2.2 + 40.); vein = max(smoothstep(.004 + .010 * thick, .001, a), .75 * smoothstep(.012, .002, b) * smoothstep(.35, .6, thick));
  c = mix(c, vec3(.075, .095, .14), smoothstep(.45, .9, vn(q * 1.7 + 8.)) * .35); c = mix(c, uPal[4], vein); }
c *= mix(1., 1.30, step(.9, vT.z) * step(.2, uM[k])); c *= mix(1., .72, step(.3, vT.z) * step(vT.z, .5));   // crisp light on every edge
if (uM[k] > .95) c *= mix(vec3(.80, .72, .70), vec3(1.06, 1.04, 1.), smoothstep(-4.2, 3.4, vP.y - vP.x * .4));    // one long painted gradient over the gold
diffuseColor.rgb = c;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor = mix(uRg[k], .24, vein) + .03 * vn(vP.xy * 5.);',
      )
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(uM[k], 1., vein);')
      .replace('#include <emissivemap_fragment>', 'if (k == 7) totalEmissiveRadiance += uPal[7] * (.35 + .75 * uLit);');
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
void main(){ vec2 p = (v - uC) * vec2(uA, 1.); float d = length(p * vec2(.85, 1.)); vec3 c = mix(vec3(.020, .030, .058), vec3(.0022, .0032, .0075), smoothstep(.0, 1.0, d)); c += vec3(.006, .020, .040) * exp(-d * d * 7.) * uL; c += (h(gl_FragCoord.xy) - .5) * .003; gl_FragColor = vec4(c, 1.); #include <colorspace_fragment>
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
  // two long wire hoops turning slowly round the whole piece
  const hoops = [[4.74, 1.05, 0.3, 0.01]].map(([r, x, y, t], i) => {
    const m = new THREE.Mesh(
        new THREE.TorusGeometry(r, t, 8, 260),
        new THREE.MeshStandardMaterial({ color: '#e9cf98', metalness: 1, roughness: 0.25 }),
      ),
      g = new THREE.Group();
    g.rotation.set(TAU / 4 + x * 0.5, y, 0);
    g.add(m);
    scene.add(g);
    return { g, m, i, x, y };
  });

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
  let glow, glow2, bead, halo;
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
    const dome = new THREE.SphereGeometry(3.4, 64, 24, 0, TAU, 0, Math.asin(LENS / 3.4));
    dome.rotateX(Math.PI / 2);
    dome.translate(0, 0, -3.4 * Math.cos(Math.asin(LENS / 3.4)) - 0.3);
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
void main(){ vec3 v = normalize(vV); vec2 p = vP.xy / 1.22; float r = length(p); vec2 par = v.xy / max(.35, v.z);
  vec2 q = p * (.86 + .14 * r * r) - par * .16; vec3 c = pic(q); float ca = .010 * r; c.r = pic(q * (1. + ca)).r; c.b = pic(q * (1. - ca)).b;
  float l = dot(c, vec3(.3, .59, .11)); vec3 tone = mix(vec3(.012, .018, .036), vec3(.36, .33, .33), smoothstep(0., .55, l)); tone = mix(tone, vec3(1., .93, .80), smoothstep(.5, 1., l));
  c = mix(mix(tone, c * vec3(1., .95, .86), .62 + .3 * uFull), c, uPlain);   // cooled a little by the glass, truer when read close
  float ang = atan(p.x, p.y); c += vec3(.95, .72, .38) * (smoothstep(.006, .0, abs(r - .90)) * .5 + smoothstep(.004, .0, abs(r - .935)) * step(.5, fract(ang * 60. / 6.28318)) * .8) * (1. - uFull * .5);
  vec2 g = p * 7. + par * 1.6; g *= .42; float m = n(g + vec2(uTime * .10, -uTime * .16)) * .55 + n(g * 2.1 - uTime * .12) * .3 + n(g * 4.3 + uTime * .1) * .15; c += vec3(.04, .20, .27) * smoothstep(.42, .85, m) * (1. - .7 * uFull) * (.35 + .65 * r);
  vec2 s = p * 11. + par * 3. + vec2(sin(uTime * .3), -uTime * .22), si = floor(s); vec2 sf = fract(s) - .5 - (vec2(h(si), h(si + 9.)) - .5) * .6; c += vec3(.5, .9, 1.) * smoothstep(.07, .0, length(sf)) * step(.80, h(si + 3.)) * (.5 + .5 * sin(uTime * 2. + h(si) * 40.));
  float edge = smoothstep(1., .55, r); c *= .16 + .92 * edge; c += vec3(.10, .42, .60) * pow(r, 11.) * .34; c *= uLit * (1. - .22 * uFull); c = c / (1. + .32 * c); c += vec3(.35, .85, 1.) * pow(max(0., 1. - uLit), 2.) * exp(-r * r * 5.) * 1.1;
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
    cap.scale(1, 1, 0.46);
    const glass = add(
      7.6,
      new THREE.Mesh(
        cap,
        new THREE.MeshPhysicalMaterial({
          color: '#ffffff',
          transparent: true,
          opacity: 0.05,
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
  gl_FragColor = vec4(mix(vec3(.8, .86, 1.), vec3(.35, .75, 1.), .4 + .4 * uLit) * f * .55 + vec3(1., .95, .86) * win * .12 + vec3(.6, .8, 1.) * low * .08, 1.); }`,
        }),
      ),
      tilt,
    );
    rim.renderOrder = 6;
    // the signs on the records
    for (let i = 0; i < N; i++) {
      const t = face(i),
        m = new THREE.Mesh(
          new THREE.CircleGeometry(0.222, 48),
          new THREE.MeshStandardMaterial({
            map: t,
            emissiveMap: t,
            emissive: '#ffffff',
            emissiveIntensity: 0.3,
            roughness: 0.35,
            metalness: 0.1,
            transparent: true,
          }),
        );
      add(3, m);
      pods.push(m);
    }
    halo = add(
      3,
      new THREE.Mesh(
        new THREE.TorusGeometry(0.305, 0.014, 8, 72),
        new THREE.MeshBasicMaterial({ color: '#8fd8ff', transparent: true }),
      ),
    );
    halo.position.set(0, POD, 0.13);
    const spr = (tex, s, x, y, z, l) => {
      const m = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      m.scale.setScalar(s);
      m.position.set(x, y, z);
      return add(l, m);
    };
    const cy = soft('rgba(190,230,255,1)', 'rgba(20,90,190,0)');
    bead = spr(cy, 0.55, 0, 3.1, 0.5, 8);
    glow = spr(cy, 1.1, 0, POD, 0.3, 3);
    glow2 = spr(cy, 2.6, 0, 0, 0.5, 8);
  }
  let view = el.get('view'),
    open = el.get('spread'),
    openGoal = open,
    zoomed = 0;
  const VIEWS = {
    front: { yaw: 0, pitch: 0, c: [0, 0, 0], h: 10.1, w: 9.6 },
    angle: { yaw: -0.55, pitch: 0.38, c: [0, 0, 0], h: 10.0, w: 9.6 },
    side: { yaw: -1.25, pitch: 0.16, c: [0, 0, 0], h: 10.6, w: 7 },
    orb: { yaw: 0, pitch: 0.02, c: [0, 0, 0], h: 5.0, w: 4.9 },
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
    for (const h of hoops) {
      const t = still ? 0 : move.S.t;
      h.g.rotation.set(TAU / 4 + h.x * 0.5 + 0.1 * Math.sin(t * 0.11 + h.i), h.y, (h.i ? -1 : 1) * t * 0.07);
    }
    for (let i = 0; i < N; i++) {
      const [x, y] = pol(POD, (i / N) * TAU - ring),
        j = move.jaw(i);
      pods[i].position.set(x, y, 0.195 + 0.09 * j + lift(3));
      pods[i].material.emissiveIntensity = 0.3 + 1.5 * j;
      pods[i].material.emissive.setRGB(1 - 0.45 * j, 1 - 0.12 * j, 1);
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
      ph = move.S.phase;
    domeU.uLit.value = lit;
    U.uLit.value = 0.45 + 0.55 * lit + (ph === 'load' ? 0.8 : 0);
    heart.intensity = 1.2 * lit + (ph === 'load' ? 3.2 * Math.sin(ld * Math.PI) : 0);
    halo.material.opacity = move.jaw(move.top()) * 0.9;
    glow.material.opacity = move.jaw(move.top()) * 0.3;
    bead.material.opacity = ph === 'load' ? Math.sin(Math.min(1, ld * 1.02) * Math.PI) : 0;
    bead.position.y = 2.9 - 1.9 * ld;
    glow2.material.opacity = ph === 'load' ? 0.8 * Math.sin(ld * Math.PI) : 0;
    wall.material.uniforms.uL.value = lit;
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
      const f = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.15), new THREE.Vector3());
      if (!f) return;
      const r = Math.hypot(f.x, f.y);
      if (r < 1.5) el.view = el.get('view') === 'orb' ? 'front' : 'orb';
      else if (r > 2.62 && r < 3.32) choose(Math.round((Math.atan2(f.x, f.y) + move.ring.x) / (TAU / N)));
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
