/* The vessel: a turned plinth and cap clad in the same armour as the creature, rails, hoses, a projector in the floor,
   a drowned length of the Spine Lock's vertebrae as reef, and fibre weed with lit tips. */
import * as THREE from '../../vendor/three.module.min.js';
import { Bag, PAL, armour, rng, circle, cut } from './panel.js';
import { tube, turned } from './solid.js';
import { one } from './rig.js';
import { carry, HARD, U } from './look.js';
import { wet, S } from './flesh.js';
import { TANK, CAUSTIC } from './water.js';
import { mesh as sculpt, VARIANTS } from '../vertebra.js';
const { R, H } = TANK,
  bind = one(39),
  C = (h) => new THREE.Color(h); // bone 39 is never posed
const PALT = [
  '#b9b2a4',
  '#23272b',
  '#c26a2c',
  '#0e1113',
  '#5b646b',
  '#a98350',
  '#121416',
  '#ff8a3c',
  '#d9d3c6',
  '#e6dcc4',
].map(C);
export function vessel(detail) {
  const g = new THREE.Group(),
    glowU = { value: C('#ff6a12').multiplyScalar(0.8) },
    mat = wet(carry(new THREE.MeshPhysicalMaterial({ clearcoat: 0.3, clearcoatRoughness: 0.4, side: 2 }), 0, HARD), {
      cut: false,
      uni: { uPal: { value: PALT }, uGlow: glowU },
    });
  const put = (bag, ry = 0, sy = 1) => {
    const m = new THREE.Mesh(bag, mat);
    m.rotation.y = ry;
    m.scale.y = sy;
    m.castShadow = false;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const lathe = (b, p, slot, seg = 128, shade = 0.5) => b.add(turned(p, { axis: 'y', seg }), slot, bind, shade);
  // turned bodies. y is measured out from the water line, so the cap can reuse the plinth upside down
  const core = new Bag(),
    y0 = -H;
  lathe(
    core,
    [
      [R - 0.1, y0 + 0.02],
      [R + 0.05, y0 + 0.02],
      [R + 0.05, y0 + 0.16],
      [R + 0.16, y0 + 0.16],
      [R + 0.2, y0 + 0.12],
      [R + 0.2, y0 - 0.06],
      [R + 0.1, y0 - 0.12],
      [R - 0.1, y0 - 0.12],
    ],
    PAL.frame,
  );
  lathe(
    core,
    [
      [R + 0.02, y0 - 0.12],
      [R + 0.12, y0 - 0.12],
      [R + 0.12, y0 - 0.19],
      [R + 0.02, y0 - 0.19],
    ],
    PAL.glow,
  );
  lathe(
    core,
    [
      [R - 0.3, y0 - 0.19],
      [R + 0.26, y0 - 0.19],
      [R + 0.32, y0 - 0.25],
      [R + 0.32, y0 - 0.33],
      [R + 0.12, y0 - 0.38],
      [R + 0.12, y0 - 1.42],
      [R + 0.4, y0 - 1.5],
      [R + 0.44, y0 - 1.56],
      [R + 0.44, y0 - 1.72],
      [R - 0.3, y0 - 1.72],
    ],
    PAL.under,
  );
  const cap = core.geometry(),
    P0 = (r) => (u, v, h) => [Math.cos(u / r) * (r + h), v, Math.sin(u / r) * (r + h)],
    rB = R + 0.13;
  // one eighth of the cladding, turned round the drum
  const seg = new Bag(),
    w = (Math.PI / 8) * rB,
    top = y0 - 0.42,
    bot = y0 - 1.4,
    n = 0.13,
    base = { style: 'plated', detail, gapK: 1.3, bind, P: P0(rB), k: 1.9 };
  const plate = [
    [-w + 0.03, top],
    [-w * 0.42, top],
    [-w * 0.36, top - 0.1],
    [w * 0.36, top - 0.1],
    [w * 0.42, top],
    [w - 0.03, top],
    [w - 0.03, bot + n],
    [w - 0.03 - n, bot],
    [-w + 0.03 + n, bot],
    [-w + 0.03, bot + n],
  ];
  const port = circle(0, (top + bot) / 2 - 0.02, 0.24, 40),
    slotL = [
      [-w * 0.72, top - 0.24],
      [-w * 0.56, top - 0.24],
      [-w * 0.56, bot + 0.22],
      [-w * 0.72, bot + 0.22],
    ],
    slotR = slotL.map(([x, y]) => [-x, y]);
  armour(seg, cut([plate], [port, slotL, slotR]), {
    ...base,
    seed: 11,
    bow: 0,
    flow: [1, 0],
    seams: [
      [
        [-w * 0.46, top + 0.1],
        [-w * 0.4, -4],
        [-w * 0.5, bot - 0.1],
      ],
      [
        [w * 0.46, top + 0.1],
        [w * 0.4, -4],
        [w * 0.5, bot - 0.1],
      ],
    ],
    paint: (x, y, r) => (r() < 0.13 ? PAL.accent : r() < 0.42 ? PAL.second : PAL.main),
  });
  {
    const f = base.P(0, (top + bot) / 2 - 0.02, 0);
    for (const [p, s] of [
      [
        [
          [0.235, -0.02],
          [0.235, 0.1],
          [0.205, 0.12],
          [0.18, 0.1],
          [0.18, -0.02],
        ],
        PAL.brass,
      ],
      [
        [
          [0.0001, 0.05],
          [0.09, 0.045],
          [0.17, 0.01],
          [0.17, -0.03],
        ],
        PAL.glow,
      ],
    ])
      seg.add(
        turned(
          p.map(([a, b]) => [a, -b]),
          { axis: 'x', x: f[0], y: f[1], z: f[2], seg: 40 },
        ),
        s,
        bind,
      );
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const a = base.P(s * w * 0.64, top - 0.3 - i * 0.1, 0),
        b = base.P(s * w * 0.64 + 0.001, top - 0.3 - i * 0.1, 0);
      seg.add(
        turned(
          [
            [0.001, -0.05],
            [0.035, -0.05],
            [0.035, 0.05],
            [0.001, 0.05],
          ],
          { axis: 'y', x: a[0], y: a[1], z: a[2], seg: 14 },
        ),
        i % 5 === 2 ? PAL.glow : PAL.frame,
        bind,
      );
    }
  const segG = seg.geometry();
  for (const s of [1, -1]) {
    put(cap, 0, s);
    for (let i = 0; i < 8; i++) put(segG, (i * Math.PI) / 4 + (s < 0 ? 0.3 : 0.12), s);
  }
  // plinth foot, and a cap that steps up into the dark
  const ends = new Bag(),
    f0 = y0 - 1.72;
  lathe(
    ends,
    [
      [0.01, f0],
      [R + 0.58, f0],
      [R + 0.66, f0 - 0.07],
      [R + 0.66, f0 - 0.2],
      [0.01, f0 - 0.2],
    ],
    PAL.under,
  );
  const c0 = H + 1.72;
  lathe(
    ends,
    [
      [0.01, c0],
      [R - 0.1, c0],
      [R - 0.5, c0 + 0.35],
      [2.2, c0 + 0.42],
      [2.0, c0 + 0.9],
      [2.1, c0 + 1.0],
      [2.1, c0 + 1.3],
      [1.5, c0 + 1.4],
      [1.4, c0 + 5],
      [0.01, c0 + 5],
    ],
    PAL.under,
  );
  for (let i = 0; i < 9; i++)
    lathe(
      ends,
      [
        [1.38, c0 + 1.6 + i * 0.2],
        [1.56, c0 + 1.6 + i * 0.2],
        [1.56, c0 + 1.68 + i * 0.2],
        [1.38, c0 + 1.68 + i * 0.2],
      ],
      PAL.frame,
      64,
    );
  // floor of the tank: the projector's stepped lens
  lathe(
    ends,
    [
      [0.01, y0 - 0.02],
      [R - 0.05, y0 - 0.02],
      [R - 0.05, y0 + 0.03],
      [0.01, y0 + 0.03],
    ],
    PAL.under,
  );
  for (const [r, t, s] of [
    [0.38, 0.05, 7],
    [0.78, 0.025, 7],
    [1.32, 0.02, 4],
    [1.42, 0.02, 7],
    [2.38, 0.03, 4],
    [2.46, 0.025, 7],
    [3.2, 0.05, 4],
  ])
    lathe(
      ends,
      [
        [r, y0 + 0.03],
        [r + t, y0 + 0.03],
        [r + t, y0 + 0.07],
        [r, y0 + 0.07],
      ],
      s,
      96,
    );
  // rails
  for (let i = 0; i < 3; i++) {
    const a = i * 2.0944 + 2.62,
      x = Math.cos(a),
      z = Math.sin(a),
      q = R + 0.15;
    ends.add(
      tube(
        [
          [x * q, -H + 0.1, z * q],
          [x * q, 0, z * q],
          [x * q, H - 0.1, z * q],
        ],
        0.05,
        { seg: 4, sides: 16 },
      ),
      PAL.frame,
      bind,
    );
    for (const y of [-H + 0.25, -1.2, 1.2, H - 0.25])
      ends.add(
        turned(
          [
            [0.05, -0.07],
            [0.085, -0.07],
            [0.085, 0.07],
            [0.05, 0.07],
          ],
          { axis: 'y', x: x * q, y, z: z * q, seg: 20 },
        ),
        PAL.brass,
        bind,
      );
  }
  // hoses out of the cap and off the plinth
  const rnd = rng(9);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283 + rnd() * 0.4,
      r0 = 2.9 + rnd() * 0.5,
      x = Math.cos(a),
      z = Math.sin(a),
      out = 1.2 + rnd() * 2.4;
    const pts = [
      [x * r0, c0 + 0.1, z * r0],
      [x * (r0 + 0.1), c0 + 0.7, z * (r0 + 0.1)],
      [x * (r0 + out * 0.5), c0 + 1.5 + rnd(), z * (r0 + out * 0.5)],
      [x * (r0 + out), c0 + 5, z * (r0 + out)],
    ];
    ends.add(tube(pts, 0.07 + rnd() * 0.07, { seg: 40, sides: 12 }), PAL.rubber, bind);
    ends.add(
      turned(
        [
          [0.06, -0.14],
          [0.2, -0.14],
          [0.2, 0.06],
          [0.16, 0.12],
          [0.06, 0.12],
        ],
        { axis: 'y', x: pts[0][0], y: c0 + 0.15, z: pts[0][2], seg: 24 },
      ),
      i % 3 ? PAL.frame : PAL.brass,
      bind,
    );
  }
  for (let i = 0; i < 5; i++) {
    const a = 2.2 + i * 0.62,
      x = Math.cos(a),
      z = Math.sin(a),
      q = R + 0.4;
    ends.add(
      tube(
        [
          [x * q, f0 + 0.5, z * q],
          [x * (q + 0.5), f0 + 0.45, z * (q + 0.5)],
          [x * (q + 1.1), f0 - 0.08, z * (q + 1.1)],
          [x * (q + 3) + i * 0.4, f0 - 0.1, z * (q + 3)],
          [x * (q + 5.6), f0 - 0.08, z * (q + 5.6)],
          [x * (q + 6.2), f0 - 0.7, z * (q + 6.2)],
        ],
        0.1,
        { seg: 60, sides: 12 },
      ),
      PAL.rubber,
      bind,
    );
    ends.add(
      turned(
        [
          [0.14, -0.06],
          [0.34, -0.06],
          [0.3, 0.07],
          [0.14, 0.07],
        ],
        { axis: 'y', x: x * (q + 6.05), y: f0 - 0.2, z: z * (q + 6.05), seg: 28 },
      ),
      PAL.brass,
      bind,
    );
  }
  put(ends.geometry());
  // wet floor: dark, catching the tank's light
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { ...S, amber: { value: 0 } },
      vertexShader:
        'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 w; uniform float uTime, uLureK, amber; float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
      void main(){ float r = length(w.xz), a = atan(w.z, w.x); float wet = .35 + .65 * smoothstep(.35, .7, n(w.xz * .7) * .7 + n(w.xz * 2.3) * .3); vec3 c = vec3(.10, .34, .32) * exp(-(r - 4.4) * .42) * .34 * wet + vec3(1., .42, .14) * exp(-(r - 4.4) * 1.5) * .30 * wet; vec2 g = abs(fract(w.xz / 2.4 + .5) - .5) * 2.4; float e = fwidth(w.x) + .004; c *= 1. - .6 * smoothstep(.02 + e, .02, min(g.x, g.y)); c += vec3(1., .45, .16) * smoothstep(.02 + e, .02, abs(r - 5.4)) * .10 * step(.12, fract(a * 24. / 6.28318)); gl_FragColor = vec4(c * smoothstep(.0, .3, r - 4.), 1.); }`,
    }),
  );
  floor.position.y = f0 - 0.2;
  g.add(floor);
  return { g, floor, glowU, base: f0 };
}
export function reef(step) {
  const g = new THREE.Group(),
    v = VARIANTS.mid,
    bone = (col, rough, metal) => {
      const m = new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal });
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, S, { uTeal: U.uGlow });
        s.vertexShader = s.vertexShader
          .replace(
            '#include <common>',
            '#include <common>\nattribute float ao; varying float vA; varying vec3 vW, vN2;',
          )
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvA = ao; vW = (modelMatrix * vec4(position, 1.)).xyz; vN2 = normalize(mat3(modelMatrix) * normal);',
          );
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nvarying float vA; varying vec3 vW, vN2; uniform float uTime, uLureK; uniform vec3 uLure, uTeal;\n' +
              CAUSTIC,
          )
          .replace(
            '#include <opaque_fragment>',
            'outgoingLight *= vA; outgoingLight += diffuseColor.rgb * vA * vec3(.6, 1., .94) * caustic(vW, uTime) * max(0., vN2.y) * 1.1; { vec3 L = uLure - vW; outgoingLight += diffuseColor.rgb * uTeal * uLureK * vA * max(0., dot(normalize(vN2), normalize(L)) * .8 + .2) * 1.3 / (.4 + dot(L, L)); }\n#include <opaque_fragment>',
          );
      };
      return m;
    };
  const geo = (part, flip) => {
    const m = sculpt(part, v, step),
      q = new THREE.BufferGeometry();
    if (flip) {
      for (let i = 0; i < m.pos.length; i += 3) {
        m.pos[i] *= -1;
        m.nor[i] *= -1;
      }
      for (let i = 0; i < m.index.length; i += 3) {
        const t = m.index[i];
        m.index[i] = m.index[i + 1];
        m.index[i + 1] = t;
      }
    }
    q.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
    q.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3));
    q.setAttribute('ao', new THREE.BufferAttribute(m.ao, 1));
    q.setIndex(new THREE.BufferAttribute(m.index, 1));
    return q;
  };
  const G = [geo('core'), geo('side'), geo('side', true), geo('cap')],
    M = [bone('#30363a', 0.45, 0.7), bone('#b5ab98', 0.6, 0), bone('#b5ab98', 0.6, 0), bone('#a89d89', 0.6, 0)];
  // a spine half risen from the floor, sweeping round the back of the tank
  const curve = new THREE.CatmullRomCurve3(
      [
        [-3.0, -3.1, 0.9],
        [-2.95, -2.35, -0.5],
        [-2.0, -1.75, -1.9],
        [-0.4, -1.75, -2.55],
        [1.2, -2.2, -2.5],
        [2.4, -3.0, -1.6],
      ].map((p) => new THREE.Vector3(...p)),
    ),
    N = 13,
    X = new THREE.Vector3(),
    Y = new THREE.Vector3(),
    Z = new THREE.Vector3(),
    B = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N,
      o = new THREE.Group();
    curve.getPointAt(t, o.position);
    curve.getTangentAt(t, Y);
    Z.set(o.position.x * 0.6, 2.2, o.position.z * 0.6).normalize();
    X.crossVectors(Y, Z).normalize();
    Z.crossVectors(X, Y);
    B.makeBasis(X, Y, Z);
    o.quaternion.setFromRotationMatrix(B);
    o.scale.setScalar(0.66 - 0.16 * Math.abs(t - 0.45));
    G.forEach((q, k) => {
      if (k && (i * 7 + k) % 11 === 0) return;
      const m = new THREE.Mesh(q, M[k]);
      m.receiveShadow = true;
      m.castShadow = true;
      o.add(m);
    });
    g.add(o);
  }
  // fibre weed
  const rnd = rng(21),
    n = 120,
    blade = new THREE.CylinderGeometry(0.35, 1, 1, 5, 14, true).translate(0, 0.5, 0),
    inst = new THREE.InstancedBufferGeometry();
  inst.index = blade.index;
  inst.setAttribute('position', blade.attributes.position);
  const A = [],
    D = [];
  for (let i = 0; i < n; i++) {
    const c = i % 7,
      a = c * 0.9 + 2.2 + (rnd() - 0.5) * 0.55,
      r = 2.6 + rnd() * 0.95;
    A.push(Math.cos(a) * r, -H + 0.02, Math.sin(a) * r, 0.5 + rnd() ** 2 * 2.1);
    D.push(rnd() * 6.28, 0.011 + rnd() * 0.016, rnd(), rnd() < 0.22 ? 1 : 0);
  }
  inst.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4));
  inst.setAttribute('iD', new THREE.InstancedBufferAttribute(new Float32Array(D), 4));
  const weed = new THREE.Mesh(
    inst,
    new THREE.ShaderMaterial({
      uniforms: S,
      side: 2,
      transparent: true,
      depthWrite: false,
      vertexShader:
        'attribute vec4 iA, iD; varying float t; varying vec2 k; varying vec3 vW; uniform float uTime; void main(){ t = position.y; k = iD.zw; vec3 p = vec3(position.x * iD.y, t * iA.w, position.z * iD.y); float s = t * t * iA.w; p.x += (sin(uTime * .7 + iD.x + t * 2.4) * .16 + cos(iD.x) * .12) * s; p.z += (cos(uTime * .55 + iD.x * 1.7 + t * 2.) * .14 + sin(iD.x) * .12) * s; vW = p + iA.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
      fragmentShader:
        'varying float t; varying vec2 k; varying vec3 vW; uniform float uTime, uLureK; uniform vec3 uLure, uAmber; void main(){ vec3 L = uLure - vW; vec3 c = mix(vec3(.012, .03, .034), vec3(.05, .13, .13), t) + vec3(.1, .5, .44) * uLureK * .35 / (.6 + dot(L, L)); float tip = smoothstep(.955, .975, t); c += tip * (k.y > .5 ? uAmber * 2.6 : vec3(.35, .95, .85) * .9) * (.6 + .4 * sin(uTime * 1.3 + k.x * 6.28)); gl_FragColor = vec4(c, 1.); }',
    }),
  );
  weed.frustumCulled = false;
  weed.renderOrder = 1;
  g.add(weed);
  return g;
}
/** Marine snow and two chains of bubbles, moved in the vertex shader. */
export function drift(count) {
  const rnd = rng(3),
    p = [],
    k = [];
  for (let i = 0; i < count; i++) {
    const a = rnd() * 6.283,
      r = Math.sqrt(rnd()) * (R - 0.1);
    p.push(Math.cos(a) * r, (rnd() * 2 - 1) * H, Math.sin(a) * r);
    k.push(rnd(), rnd(), 0);
  }
  for (let i = 0; i < 90; i++) {
    const c = i % 3;
    p.push([-2.7, 2.9, 1.0][c] + (rnd() - 0.5) * 0.08, rnd() * 2 * H - H, [1.6, 0.4, -3.0][c] + (rnd() - 0.5) * 0.08);
    k.push(rnd(), rnd(), 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('k', new THREE.Float32BufferAttribute(k, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { ...S, px: { value: 1 } },
    vertexShader: `attribute vec3 k; varying vec3 vK; varying float vL; uniform float uTime, px, uLureK; uniform vec3 uLure; void main(){ vK = k; vec3 p = position; float h = ${H.toFixed(2)}; if (k.z > .5) { float y = mod(p.y + h + uTime * (.55 + .35 * k.x), 2. * h); p.y = y - h; p.x += sin(y * 4. + k.y * 6.) * .05 * (1. + y * .3); p.z += cos(y * 3.3 + k.x * 6.) * .05 * (1. + y * .3); } else { p.y = mod(p.y + h - uTime * (.02 + .05 * k.x), 2. * h) - h; p.x += sin(uTime * .2 + k.y * 40.) * .12; p.z += cos(uTime * .17 + k.x * 40.) * .12; } vec3 L = uLure - p; vL = .22 + uLureK * .9 / (.5 + dot(L, L)); vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = px * (k.z > .5 ? 2.2 + 3.6 * k.y : .7 + 2. * k.y * k.y * k.y + .5) * 15. / -v.z; }`,
    fragmentShader:
      'varying vec3 vK; varying float vL; void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; float a = vK.z > .5 ? smoothstep(.55, .9, r) * smoothstep(1., .9, r) * .9 + smoothstep(.35, .0, length(gl_PointCoord - vec2(.34, .32)) * 2.) * .8 : pow(1. - r, 1.5) * 1.3; gl_FragColor = vec4(vec3(.62, .95, .90) * a * vL, 1.); }',
  });
  const q = new THREE.Points(g, m);
  q.frustumCulled = false;
  q.renderOrder = 4;
  return q;
}
