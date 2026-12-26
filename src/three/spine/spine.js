/* The spine as a machine: every part is posed from one state object, so the whole film can be scrubbed or run backwards. */
import * as THREE from '../../vendor/three.module.min.js';
import { mesh, VARIANTS } from '../vertebra.js';
const PI = Math.PI,
  TAU = PI * 2;
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const N = 7,
  SEG = Array.from({ length: N }, (_, i) => 'C' + (i + 1));
const SCALE = [0.86, 0.9, 0.94, 0.98, 1.03, 1.08, 1.14],
  KIND = ['top', 'mid', 'mid', 'mid', 'mid', 'mid', 'low'];

/* ---------- materials ---------- */
/** The colour of the flat drawing, before it becomes a body. */
export const INK = { value: new THREE.Color(0.0065, 0.006, 0.0055) };
export const G = { time: { value: 0 }, live: { value: 0 }, hot: { value: new THREE.Color(1, 0.1, 0.02) } };
/** Adds to a standard material: baked occlusion, a reveal plane that sweeps from the viewer into depth, and surface detail. */
function dress(m, own, { detail = '', key = '' } = {}) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own, { uT: G.time, uLive: G.live, uHot: G.hot });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float ao;varying float vAo;varying vec3 vP,vO;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo=ao;vP=position;vO=normal;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vAo;varying vec3 vP,vO;uniform float uRev,uOn,uT,uLive;uniform vec3 uHot;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float cut(){return (1.45-vP.z)-uRev*3.1+(n3(vP*9.)-.5)*.22;}`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\nfloat ct=cut();if(ct>0.)discard;',
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat aoB=vAo;' + detail)
      .replace(
        '#include <aomap_fragment>',
        'reflectedLight.indirectDiffuse*=aoB;reflectedLight.directDiffuse*=mix(.55,1.,aoB);reflectedLight.indirectSpecular*=mix(aoB*aoB,1.,.12);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nfloat eg=smoothstep(-.1,0.,ct)*step(uRev,1.19);diffuseColor.rgb*=1.-.95*eg;totalEmissiveRadiance+=uHot*eg*1.6;',
      );
  };
  m.customProgramCacheKey = () => key;
  return m;
}
const depthFor = (own) => {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vz;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvz=position.z;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vz;uniform float uRev;')
      .replace('#include <clipping_planes_fragment>', 'if((1.45-vz)-uRev*3.1>0.)discard;');
  };
  m.customProgramCacheKey = () => 'dep';
  return m;
};
// fired ceramic over bone: warm, faintly mottled, hairline crazing, dust in the creases, amber where it thins
const SHELL = `
float mott=n3(vP*7.)*.6+n3(vP*23.)*.4, pore=smoothstep(.74,.9,n3(vP*95.))*(1.-smoothstep(.004,.014,fwidth(vP.x)+fwidth(vP.y)+fwidth(vP.z)));
diffuseColor.rgb*=mix(vec3(.93,.905,.86),vec3(1.02,1.01,1.),mott);
diffuseColor.rgb*=1.-pore*.16;
float dirt=smoothstep(.95,.35,vAo);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.55,.45),dirt*.75);
float crz=abs(n3(vP*6.+3.)-.5);diffuseColor.rgb*=1.-.13*smoothstep(.012,.0,crz)*step(.45,mott);
vec3 gp=vP+vec3(0.,.02*sin(vP.x*9.),0.);float g1=abs(gp.z-.02-.35*gp.y-.12*sin(vP.x*4.)),g2=abs(abs(vP.x)-.72-.25*vP.y),fw=fwidth(vP.z)+fwidth(vP.x);
float gr=max(smoothstep(.0055+fw*.6,.002,g1)*step(.2,abs(vP.x))*step(abs(vP.x),.72),smoothstep(.0055+fw*.6,.002,g2)*step(-.3,vP.z));diffuseColor.rgb*=1.-.62*gr*step(vP.z,.42);
float mk=step(abs(vP.y-.02),.011)*step(abs(abs(vP.x)-.56),.05)*step(.05,vO.z)*step(vP.z,.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.035,.012),mk*.9);
roughnessFactor=clamp(roughnessFactor+(mott-.5)*.22+pore*.3+dirt*.25,.12,1.);`;
const METAL = `
float br=n3(vec3(vP.x*4.,vP.y*130.,vP.z*4.)),gr=n3(vP*8.);
diffuseColor.rgb*=.78+.4*br;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.12,.07),smoothstep(.62,.85,gr)*.35*(1.-vAo*.6));
roughnessFactor=clamp(roughnessFactor+(br-.5)*.25+(gr-.5)*.2,.14,1.);`;
const mat = {
  shell: (u) =>
    dress(
      new THREE.MeshPhysicalMaterial({
        color: '#e4dfd6',
        roughness: 0.42,
        metalness: 0,
        clearcoat: 0.55,
        clearcoatRoughness: 0.24,
        sheen: 0.25,
        sheenColor: new THREE.Color('#ffcfa8'),
        sheenRoughness: 0.6,
        side: THREE.DoubleSide,
      }),
      u,
      { detail: SHELL, key: 'shell' },
    ),
  metal: (u) =>
    dress(new THREE.MeshStandardMaterial({ color: '#b3b5b8', roughness: 0.4, metalness: 0.95 }), u, {
      detail: METAL,
      key: 'metal',
    }),
  steel: (u) =>
    dress(new THREE.MeshStandardMaterial({ color: '#c9cac8', roughness: 0.2, metalness: 1 }), u, {
      detail: METAL,
      key: 'metal',
    }),
  rubber: (u) =>
    dress(
      new THREE.MeshPhysicalMaterial({
        color: '#1b1b1d',
        roughness: 0.52,
        metalness: 0,
        clearcoat: 0.3,
        clearcoatRoughness: 0.4,
      }),
      u,
      { key: 'plain' },
    ),
  flesh: (u) =>
    dress(
      new THREE.MeshPhysicalMaterial({
        color: '#7d2a24',
        roughness: 0.34,
        metalness: 0,
        clearcoat: 0.8,
        clearcoatRoughness: 0.22,
        sheen: 0.35,
        sheenColor: new THREE.Color('#ffb199'),
        sheenRoughness: 0.4,
      }),
      u,
      {
        key: 'flesh',
        detail:
          'float st=n3(vec3(vUvF.x*4.,vUvF.y*26.,1.))*.6+n3(vec3(vUvF.x*9.,vUvF.y*60.,4.))*.4;diffuseColor.rgb*=.45+1.*st;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.69,.61),smoothstep(.24,.5,abs(vUvF.x-.5))*(.7+.3*st));roughnessFactor+=.2*(st-.5);',
      },
    ),
  lamp: (u) =>
    dress(new THREE.MeshStandardMaterial({ color: '#2a0d06', roughness: 0.3 }), u, { key: 'lamp', detail: '' }),
};

/* ---------- small machined parts ---------- */
const withAO = (g, a = 1) => {
  g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(a), 1));
  return g;
};
const lathe = (pts, n = 48, axis = 'y') => {
  const g = new THREE.LatheGeometry(
    pts.map((p) => new THREE.Vector2(p[0], p[1])),
    n,
  );
  if (axis === 'z') g.rotateX(PI / 2);
  if (axis === 'x') g.rotateZ(-PI / 2);
  return g;
};
/** Profile with hard corners: every point doubled so the lathe keeps crisp edges. */
const turned = (pts, n = 48, axis = 'y') => {
  const G = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const g = lathe([pts[i], pts[i + 1]], n, axis);
    G.push(g);
  }
  return merge(G);
};
export function merge(L) {
  let nv = 0,
    ni = 0;
  for (const g of L) {
    nv += g.attributes.position.count;
    ni += g.index ? g.index.count : g.attributes.position.count;
  }
  const p = new Float32Array(nv * 3),
    n = new Float32Array(nv * 3),
    a = new Float32Array(nv),
    I = new Uint32Array(ni);
  let o = 0,
    q = 0;
  for (const g of L) {
    const c = g.attributes.position.count;
    p.set(g.attributes.position.array, o * 3);
    n.set(g.attributes.normal.array, o * 3);
    a.set(g.attributes.ao?.array ?? new Float32Array(c).fill(1), o);
    if (g.index) for (let i = 0; i < g.index.count; i++) I[q++] = g.index.getX(i) + o;
    else for (let i = 0; i < c; i++) I[q++] = i + o;
    o += c;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('ao', new THREE.BufferAttribute(a, 1));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  return g;
}
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => (
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      v3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      v3(1, 1, 1),
    ),
  ),
  g
);
/** Hex-socket bolt facing +z. */
const bolt = (r) =>
  merge([
    turned(
      [
        [r, -0.05],
        [r, 0.018],
        [r * 0.86, 0.03],
        [r * 0.55, 0.03],
      ],
      24,
      'z',
    ),
    turned(
      [
        [r * 0.55, 0.03],
        [r * 0.55, 0.004],
        [0, 0.004],
      ],
      6,
      'z',
    ),
  ]);

/* ---------- ribs: the flat Spine Lock line, and the same line swept round the body ---------- */
const LINE = [
  [-1.41, 0.5],
  [-1.41, 0.06],
  [-1.09, -0.135],
  [-1.045, -0.29],
  [-0.74, -0.49],
  [-0.5, -0.5],
];
function path(P, n) {
  const L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const T = L[L.length - 1];
  return Array.from({ length: n + 1 }, (_, k) => {
    const d = (k / n) * T;
    let i = 1;
    while (i < P.length - 1 && L[i] < d) i++;
    const t = (d - L[i - 1]) / (L[i] - L[i - 1]);
    return [lerp(P[i - 1][0], P[i][0], t), lerp(P[i - 1][1], P[i][1], t)];
  });
}
const RN = 72,
  FLAT = path(LINE, RN);
const FULL = (() => {
  const c = new THREE.CatmullRomCurve3([
    v3(-0.98, 0.3, -2.3),
    v3(-1.5, 0.24, -1.75),
    v3(-1.72, 0.16, -1.0),
    v3(-1.6, 0.1, -0.35),
    v3(-1.3, 0.05, 0.02),
    v3(-0.98, 0.02, 0.05),
    v3(-0.84, 0.02, 0.0),
  ]);
  return c.getSpacedPoints(RN);
})();
/** One rib as a blade: 8-sided section, thin at the tip, a proud shoulder at the root. */
function ribGeometry(flip) {
  const S = 10,
    g = new THREE.BufferGeometry(),
    I = [];
  for (let i = 0; i < RN; i++)
    for (let j = 0; j < S; j++) {
      const a = i * (S + 1) + j,
        b = a + S + 1;
      flip ? I.push(a, b, a + 1, b, b + 1, a + 1) : I.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const n = (RN + 1) * (S + 1);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
  g.setIndex(I);
  return g;
}
function shapeRib(g, k, side, w0, w1) {
  const S = 10,
    P = g.attributes.position.array,
    Q = g.attributes.normal.array,
    C = [];
  for (let i = 0; i <= RN; i++) {
    const u = i / RN,
      kk = ss(0, 1, cl(k * 1.6 - (1 - u) * 0.6)),
      f = FLAT[i],
      q = FULL[i];
    C.push([lerp(f[0], q.x, kk), lerp(f[1], q.y, kk), lerp(0, q.z, kk)]);
  }
  let o = 0;
  for (let i = 0; i <= RN; i++) {
    const a = C[Math.max(0, i - 1)],
      b = C[Math.min(RN, i + 1)],
      u = i / RN;
    let tx = b[0] - a[0],
      ty = b[1] - a[1],
      tz = b[2] - a[2],
      l = Math.hypot(tx, ty, tz) || 1;
    tx /= l;
    ty /= l;
    tz /= l;
    // section axes: "up" stays close to y so the blade stands on edge when it is a rib; as a flat line it faces the viewer
    let ux = 0,
      uy = 1,
      uz = 0;
    if (k < 0.02) {
      ux = -ty;
      uy = tx;
      uz = 0;
    } else {
      const d = ty;
      ux = -d * tx;
      uy = 1 - d * ty;
      uz = -d * tz;
      const m = Math.hypot(ux, uy, uz);
      if (m < 0.25) {
        ux = -ty;
        uy = tx;
        uz = 0;
      } else {
        ux /= m;
        uy /= m;
        uz /= m;
      }
    }
    const nx = ty * uz - tz * uy,
      ny = tz * ux - tx * uz,
      nz = tx * uy - ty * ux,
      body = ss(0, 0.16, u) * (1 - 0.25 * ss(0.8, 1, u)),
      tip = lerp(1, ss(-0.01, 0.1, u) ** 0.5, k),
      h = lerp(w0, (0.03 + 0.075 * body) * tip * (1 + 0.06 * Math.sin(u * 60) * ss(0.7, 0.8, u)), k),
      t = lerp(w1, (0.022 + 0.028 * body) * tip, k);
    for (let j = 0; j <= S; j++) {
      const an = (j / S) * TAU,
        c = Math.cos(an),
        s = Math.sin(an),
        cc = Math.sign(c) * Math.abs(c) ** 0.7,
        sc = Math.sign(s) * Math.abs(s) ** 0.7;
      P[o] = side * (C[i][0] + ux * h * cc + nx * t * sc);
      P[o + 1] = C[i][1] + uy * h * cc + ny * t * sc;
      P[o + 2] = C[i][2] + uz * h * cc + nz * t * sc;
      let x = (ux * c) / h + (nx * s) / t,
        y = (uy * c) / h + (ny * s) / t,
        z = (uz * c) / h + (nz * s) / t;
      const m = Math.hypot(x, y, z) || 1;
      Q[o] = (side * x) / m;
      Q[o + 1] = y / m;
      Q[o + 2] = z / m;
      o += 3;
    }
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
}

/* ---------- soft tubes that follow moving ends ---------- */
class Tube {
  constructor(parent, m, n, s, count = 1, dep) {
    this.n = n;
    this.s = s;
    const g = (this.g = new THREE.BufferGeometry()),
      I = [],
      V = (n + 1) * (s + 1);
    this.V = V;
    for (let c = 0; c < count; c++)
      for (let i = 0; i < n; i++)
        for (let j = 0; j < s; j++) {
          const a = c * V + i * (s + 1) + j,
            b = a + s + 1;
          I.push(a, a + 1, b, b, a + 1, b + 1);
        }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * count * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(V * count * 3), 3));
    g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(V * count).fill(1), 1));
    const uv = new Float32Array(V * count * 2);
    for (let c = 0, o = 0; c < count; c++)
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= s; j++) {
          uv[o++] = i / n;
          uv[o++] = j / s + c * 1.37;
        }
    g.setAttribute('uvf', new THREE.BufferAttribute(uv, 2));
    g.setIndex(I);
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    if (dep) this.mesh.customDepthMaterial = dep;
    parent.add(this.mesh);
  }
  /** pts(u) writes a point into the given array; rad(u) is the radius there. */
  set(c, pts, rad) {
    const { n, s, V } = this,
      P = this.g.attributes.position.array,
      Q = this.g.attributes.normal.array,
      q = [];
    for (let i = 0; i <= n; i++) q.push(pts(i / n));
    let o = c * V * 3,
      rx = 1,
      ry = 0,
      rz = 0.3;
    for (let i = 0; i <= n; i++) {
      const a = q[Math.max(0, i - 1)],
        b = q[Math.min(n, i + 1)];
      let tx = b[0] - a[0],
        ty = b[1] - a[1],
        tz = b[2] - a[2],
        l = Math.hypot(tx, ty, tz) || 1;
      tx /= l;
      ty /= l;
      tz /= l;
      const d = rx * tx + ry * ty + rz * tz;
      rx -= d * tx;
      ry -= d * ty;
      rz -= d * tz;
      l = Math.hypot(rx, ry, rz) || 1;
      rx /= l;
      ry /= l;
      rz /= l;
      const bx = ty * rz - tz * ry,
        by = tz * rx - tx * rz,
        bz = tx * ry - ty * rx,
        r = rad(i / n);
      for (let j = 0; j <= s; j++) {
        const an = (j / s) * TAU,
          ca = Math.cos(an),
          sa = Math.sin(an),
          x = rx * ca + bx * sa,
          y = ry * ca + by * sa,
          z = rz * ca + bz * sa;
        P[o] = q[i][0] + x * r;
        P[o + 1] = q[i][1] + y * r;
        P[o + 2] = q[i][2] + z * r;
        Q[o++] = x;
        Q[o++] = y;
        Q[o++] = z;
      }
    }
  }
  done() {
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}

/* ---------- build ---------- */
export async function buildSpine(scene, { step = 0.018, progress = () => {} } = {}) {
  const rest = () => new Promise((r) => setTimeout(r, 0)),
    geo = {},
    root = new THREE.Group();
  scene.add(root);
  let done = 0;
  for (const k of Object.keys(VARIANTS)) {
    geo[k] = {};
    for (const p of ['core', 'side', 'cap']) {
      const m = mesh(p, VARIANTS[k], p === 'core' ? step * 1.12 : step),
        g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3));
      g.setAttribute('ao', new THREE.BufferAttribute(m.ao, 1));
      g.setIndex(new THREE.BufferAttribute(m.index, 1));
      geo[k][p] = g;
      progress(++done / 9);
      await rest();
    }
    const s = geo[k].side,
      f = s.clone(),
      P = f.attributes.position.array.slice(),
      Q = f.attributes.normal.array.slice(),
      I = f.index.array.slice();
    for (let i = 0; i < P.length; i += 3) {
      P[i] *= -1;
      Q[i] *= -1;
    }
    for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
    f.setAttribute('position', new THREE.BufferAttribute(P, 3));
    f.setAttribute('normal', new THREE.BufferAttribute(Q, 3));
    f.setIndex(new THREE.BufferAttribute(I, 1));
    geo[k].left = f;
  }

  const seg = [],
    add = (parent, g, m, dep) => {
      const h = new THREE.Mesh(g, m);
      h.castShadow = h.receiveShadow = true;
      if (dep) h.customDepthMaterial = dep;
      parent.add(h);
      return h;
    };
  // the jack on each keel: a socket with a hex key and contacts, the thing the flat drawing's hexagon was all along
  const jackBody = () =>
    merge([
      turned(
        [
          [0.105, -0.1],
          [0.105, 0.0],
          [0.12, 0.012],
          [0.12, 0.05],
          [0.105, 0.062],
          [0.082, 0.062],
          [0.075, 0.05],
          [0.075, -0.02],
          [0, -0.02],
        ],
        48,
        'z',
      ),
      ...Array.from({ length: 6 }, (_, i) =>
        at(
          turned(
            [
              [0.008, 0],
              [0.008, 0.035],
              [0, 0.038],
            ],
            10,
            'z',
          ),
          Math.cos((i / 6) * TAU) * 0.05,
          Math.sin((i / 6) * TAU) * 0.05,
          -0.02,
        ),
      ),
    ]);
  const bellows = (() => {
    const p = [];
    for (let i = 0; i <= 60; i++) {
      const u = i / 60,
        y = u * 2 - 1;
      p.push([0.9 + 0.1 * Math.sqrt(1 - y * y * 0.9) + 0.035 * Math.cos(u * TAU * 4), y * 0.5]);
    }
    p.unshift([0.0, -0.5]);
    p.push([0, 0.5]);
    return withAO(lathe(p, 72));
  })();
  for (let i = 0; i < 61; i++) {
    const a = bellows.attributes.ao.array;
    for (let j = 0; j <= 72; j++) a[j * 63 + i + 1] = 0.45 + 0.55 * (0.5 + 0.5 * Math.cos((i / 60) * TAU * 4));
  }

  for (let i = 0; i < N; i++) {
    const u = { uRev: { value: 0 }, uOn: { value: 0 } },
      dep = depthFor(u),
      k = KIND[i],
      V = VARIANTS[k],
      g = new THREE.Group(),
      M = Object.fromEntries(['shell', 'metal', 'steel', 'rubber', 'lamp'].map((n) => [n, mat[n](u)]));
    root.add(g);
    const s = { g, u, V, k: SCALE[i], M };
    g.scale.setScalar(s.k);
    add(g, geo[k].core, M.metal, dep);
    s.R = new THREE.Group();
    s.L = new THREE.Group();
    s.C = new THREE.Group();
    g.add(s.R, s.L, s.C);
    add(s.R, geo[k].side, M.shell, dep);
    add(s.L, geo[k].left, M.shell, dep);
    add(s.C, geo[k].cap, M.shell, dep);
    // fixings: two bolts on each side plate, guide pins behind them, a jack in the keel
    const fix = (sx) =>
      merge([
        at(bolt(0.036), sx * 0.53, 0.17, 0.235, 0, sx * 0.5),
        at(bolt(0.036), sx * 0.56, -0.2, 0.285, 0, sx * 0.5),
        at(bolt(0.026), sx * (V.tp - 0.1), 0.115, 0.045, 0, sx * 0.2),
      ]);
    add(s.R, fix(1), M.steel, dep);
    add(s.L, fix(-1), M.steel, dep);
    const pins = [];
    for (const sx of [1, -1])
      for (const [y, z] of [
        [0.17, -0.42],
        [-0.17, -0.42],
        [0, 0.16],
      ])
        pins.push(
          at(
            turned(
              [
                [0.02, 0],
                [0.02, 0.36],
                [0.014, 0.372],
                [0, 0.372],
              ],
              14,
              'x',
            ),
            sx * 0.4,
            y,
            z,
            0,
            sx < 0 ? PI : 0,
          ),
        );
    s.pins = add(g, merge(pins), M.steel, dep);
    s.pins.visible = false;
    const tipY = -0.05 - V.droop,
      jack = add(s.C, at(jackBody(), 0, tipY + 0.01, V.sp + 0.13, 0.1), M.steel, dep);
    s.jack = jack;
    s.lamp = add(
      s.C,
      at(
        merge([
          turned(
            [
              [0.066, 0],
              [0.066, 0.012],
              [0.056, 0.012],
              [0.056, 0],
            ],
            6,
            'z',
          ),
        ]),
        0,
        tipY + 0.008,
        V.sp + 0.125,
        0.12,
      ),
      M.lamp,
      dep,
    );
    s.tip = v3(0, tipY, V.sp + 0.15);
    // lit seams under the plates
    s.glow = add(
      g,
      merge([1, -1].flatMap((sx) => [at(withAO(new THREE.BoxGeometry(0.012, 0.035, 0.3)), sx * 0.565, 0.0, -0.6)])),
      M.lamp,
      dep,
    );
    // ribs
    const inkU = { uRev: { value: 1.2 }, uOn: u.uOn, uInk: { value: 1 }, uInkC: INK };
    s.rib = [1, -1].map((sx) => {
      const m = new THREE.MeshPhysicalMaterial({
        color: '#e4dfd6',
        roughness: 0.4,
        clearcoat: 0.5,
        clearcoatRoughness: 0.25,
        side: THREE.DoubleSide,
      });
      dress(m, inkU, { detail: SHELL.split('vec3 gp=')[0] + 'aoB=1.;', key: 'rib' });
      const base = m.onBeforeCompile;
      m.onBeforeCompile = (q) => {
        base(q);
        q.fragmentShader = q.fragmentShader
          .replace('uniform vec3 uHot;', 'uniform vec3 uHot;uniform float uInk;uniform vec3 uInkC;')
          .replace(
            '#include <opaque_fragment>',
            'outgoingLight=mix(outgoingLight,mix(vec3(.42,.42,.42),uInkC,uOn),uInk);\n#include <opaque_fragment>',
          );
      };
      const h = add(g, ribGeometry(sx === 1), m);
      h.frustumCulled = false;
      h.sx = sx;
      return h;
    });
    s.ink = inkU.uInk;
    s.clamp = [1, -1].map((sx) =>
      add(
        g,
        at(
          merge([
            turned(
              [
                [0.0, -0.12],
                [0.1, -0.12],
                [0.118, -0.1],
                [0.118, -0.03],
                [0.1, -0.02],
                [0.1, 0.02],
                [0.118, 0.03],
                [0.118, 0.1],
                [0.1, 0.12],
                [0, 0.12],
              ],
              32,
              'x',
            ),
          ]),
          sx * (V.tp + 0.0),
          0.1,
          -0.045,
          0,
          -sx * 0.15,
        ),
        M.metal,
        dep,
      ),
    );
    s.dep = dep;
    seg.push(s);
  }
  // discs: ribbed silicone between the bodies
  const disc = [];
  for (let i = 0; i <= N; i++) {
    const s = seg[Math.min(i, N - 1)],
      h = add(root, bellows, s.M.rubber, null);
    h.castShadow = true;
    disc.push(h);
  }
  // cord, tendons, muscle strands, hydraulic links
  const uAll = { uRev: { value: 2 }, uOn: { value: 0 } };
  const cordM = new THREE.MeshPhysicalMaterial({
    color: '#cfc7ba',
    roughness: 0.25,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    transparent: false,
  });
  cordM.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT: G.time, uLive: G.live, uHot: G.hot });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 uvf;varying vec2 vF;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=uvf;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vF;uniform float uT,uLive;uniform vec3 uHot;')
      .replace(
        '#include <emissivemap_fragment>',
        'float w=fract(vF.x*2.6-uT*.55+floor(vF.y/1.37)*.29);float pu=smoothstep(.8,1.,w)*step(w,.999)*uLive;diffuseColor.rgb*=1.-.93*pu;totalEmissiveRadiance+=uHot*(.05*uLive+1.5*pu);',
      );
  };
  cordM.customProgramCacheKey = () => 'cord';
  const fleshM = mat.flesh(uAll),
    fb = fleshM.onBeforeCompile;
  fleshM.onBeforeCompile = (s) => {
    fb(s);
    s.vertexShader = s.vertexShader
      .replace('attribute float ao;', 'attribute float ao;attribute vec2 uvf;varying vec2 vUvF;')
      .replace('vAo=ao;', 'vAo=ao;vUvF=uvf;');
    s.fragmentShader = s.fragmentShader.replace('varying float vAo;', 'varying float vAo;varying vec2 vUvF;');
  };
  const soft = new THREE.Group();
  root.add(soft);
  const cordG = new THREE.Group();
  root.add(cordG);
  const cord = new Tube(cordG, cordM, 160, 10, 7),
    cable = new Tube(soft, mat.rubber(uAll), 150, 10, 4),
    red = new Tube(
      soft,
      dress(new THREE.MeshPhysicalMaterial({ color: '#c2280f', roughness: 0.35, clearcoat: 0.6 }), uAll, {
        key: 'plain',
      }),
      150,
      8,
      2,
    ),
    F = 8,
    muscle = new Tube(soft, fleshM, 22, 8, (N - 1) * 2 * F);
  const barrel = withAO(
      turned(
        [
          [0, 0],
          [0.034, 0],
          [0.05, 0.02],
          [0.05, 0.3],
          [0.04, 0.32],
          [0.024, 0.32],
          [0.024, 0.34],
          [0, 0.34],
        ],
        24,
      ),
    ),
    rod = withAO(
      turned(
        [
          [0.017, 0],
          [0.017, 1],
        ],
        16,
      ),
    ),
    knuckle = withAO(new THREE.SphereGeometry(0.043, 20, 14));
  const links = [];
  const uL = { uRev: { value: 2 }, uOn: { value: 0 } },
    linkM = mat.metal(uL),
    rodM = mat.steel(uL);
  for (let i = 0; i < (N - 1) * 2; i++) {
    const g = new THREE.Group(),
      b = add(g, barrel, linkM),
      r = add(g, rod, rodM),
      a = add(g, knuckle, rodM),
      c = add(g, knuckle, rodM);
    soft.add(g);
    links.push({ g, r, c, a, b });
  }
  // the rig that holds it: a collar and shaft above, a dock below
  const rig = new THREE.Group();
  root.add(rig);
  const rigM = mat.metal(uAll),
    rigS = mat.shell(uAll);
  const top = new THREE.Group(),
    base = new THREE.Group();
  rig.add(top, base);
  add(
    top,
    turned(
      [
        [0, 0],
        [0.6, 0],
        [0.68, 0.05],
        [0.68, 0.13],
        [0.6, 0.17],
        [0.4, 0.17],
        [0.4, 0.22],
        [0.46, 0.25],
        [0.46, 0.33],
        [0.3, 0.4],
        [0.17, 0.42],
        [0.17, 9],
      ],
      72,
    ),
    rigM,
  );
  add(
    top,
    turned(
      [
        [0.69, 0.05],
        [0.74, 0.05],
        [0.74, 0.13],
        [0.69, 0.13],
      ],
      72,
    ),
    rigS,
  );
  for (let i = 0; i < 8; i++)
    add(
      top,
      at(
        bolt(0.03),
        Math.cos((i / 8) * TAU) * 0.685,
        0.092,
        Math.sin((i / 8) * TAU) * 0.685,
        0,
        PI / 2 - (i / 8) * TAU,
      ),
      rodM,
    );
  add(
    base,
    turned(
      [
        [0, 0],
        [0.7, 0],
        [0.78, -0.05],
        [0.78, -0.16],
        [0.7, -0.2],
        [0.44, -0.22],
        [0.44, -0.27],
        [0.62, -0.33],
        [0.62, -0.38],
        [0.3, -0.44],
        [0.3, -1.6],
        [0.36, -1.68],
        [1.02, -1.76],
        [1.08, -1.8],
        [1.08, -1.9],
      ].reverse(),
      96,
    ),
    rigM,
  );
  add(
    base,
    turned(
      [
        [0.79, -0.06],
        [0.84, -0.06],
        [0.84, -0.15],
        [0.79, -0.15],
      ].reverse(),
      96,
    ),
    rigS,
  );
  for (let i = 0; i < 10; i++)
    add(base, at(bolt(0.034), Math.cos((i / 10) * TAU) * 0.9, -1.735, Math.sin((i / 10) * TAU) * 0.9, -PI / 2), rodM);

  /* pose everything from the state */
  const P = [],
    tmp = v3(0, 0, 0),
    m4 = new THREE.Matrix4();
  const loc = (i, x, y, z) => {
    tmp.set(x, y, z).applyMatrix4(seg[i].g.matrix);
    return [tmp.x, tmp.y, tmp.z];
  };
  /** Smooth curve through the seven frames at a local offset, extended past both ends. */
  function along(u, x, tuck, z) {
    const f = u * (N + 0.7) - 0.85,
      i = cl(Math.floor(f), 0, N - 2),
      t = f - i,
      p0 = loc(Math.max(0, i - 1), x, 0, z),
      p1 = loc(i, x, 0, z),
      p2 = loc(i + 1, x, 0, z),
      p3 = loc(Math.min(N - 1, i + 2), x, 0, z);
    const o = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      if (t < 0) o[k] = p1[k] + (p2[k] - p1[k]) * t;
      else if (t > 1) o[k] = p2[k] + (p2[k] - p1[k]) * (t - 1);
      else
        o[k] =
          0.5 *
          (2 * p1[k] +
            (p2[k] - p0[k]) * t +
            (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
            (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t);
    }
    const e = Math.max(0, -f, f - N + 1);
    o[2] -= tuck * e * e;
    o[0] *= 1 - tuck * e * 0.3;
    return o;
  }
  let lastRib = [];
  function pose(S) {
    G.time.value = S.time;
    G.live.value = S.live;
    // spine curve: angle grows down the neck; positions follow by summing half-steps out from C4
    const ang = (q) => S.bend * (0.1 * q + 0.012 * q * Math.abs(q)) + S.sway * Math.sin(S.time * 0.8 + q * 0.5) * 0.012,
      tw = (q) => S.bend * 0.0 + S.sway * Math.sin(S.time * 0.5 + q * 0.4) * 0.02;
    P[3] = [0, 0, 0];
    const dir = [
      [1, -1],
      [-1, 1],
    ];
    for (const [d, sy] of dir) {
      let y = 0,
        z = 0;
      for (let i = 3 + d; i >= 0 && i < N; i += d) {
        const gap = S.pitch[Math.min(i, i - d)],
          a = ang((i + i - d) / 2 - 3);
        y += sy * gap * Math.cos(a);
        z += sy * gap * -Math.sin(a) * -1 * 1;
        P[i] = [0, y, z];
      }
    }
    seg.forEach((s, i) => {
      const q = i - 3,
        o = S.open[i],
        pop = ss(0, 0.16, o),
        slide = ss(0.14, 1, o);
      s.g.position.set(...P[i]);
      s.g.rotation.set(-ang(q), tw(q), 0);
      const kk = lerp(1, s.k, S.depth[i]);
      s.g.scale.setScalar(kk);
      s.g.updateMatrix();
      s.u.uRev.value = S.rev[i];
      s.u.uOn.value = S.lock[i];
      const solid = S.rev[i] > 0.001;
      for (const c of s.g.children) if (!s.rib.includes(c)) c.visible = solid;
      s.pins.visible = solid && o > 0.01;
      s.R.position.set(0.035 * pop + 0.4 * slide, 0.02 * slide, -0.02 * slide - 0.05 * slide);
      s.R.rotation.set(0, 0.34 * slide, -0.05 * slide);
      s.L.position.set(-s.R.position.x, s.R.position.y, s.R.position.z);
      s.L.rotation.set(0, -0.34 * slide, 0.05 * slide);
      s.C.position.set(0, 0.015 * pop + 0.07 * slide, 0.04 * pop + 0.36 * slide);
      s.C.rotation.set(-0.1 * slide, 0, 0);
      s.M.lamp.emissive.copy(G.hot.value);
      s.M.lamp.emissiveIntensity = S.lit[i] * (1.7 + 0.5 * Math.sin(S.time * 3 + i));
      const key = S.depth[i].toFixed(4) + S.px;
      if (lastRib[i] !== key) {
        lastRib[i] = key;
        for (const h of s.rib) {
          shapeRib(h.geometry, S.depth[i], h.sx === 1 ? -1 : 1, S.px, S.px);
        }
      }
      s.ink.value = 1 - ss(0.12, 0.6, S.depth[i]);
      for (const h of s.rib) {
        h.material.opacity = 1;
        h.castShadow = S.depth[i] > 0.3;
        h.receiveShadow = h.castShadow;
      }
    });
    const full = Math.min(...S.rev),
      solid = full >= 1;
    disc.forEach((h, i) => {
      h.visible = i > 0 && i < N ? S.rev[i - 1] > 0.35 && S.rev[i] > 0.35 : false;
      if (!h.visible) return;
      const a = loc(i - 1, 0, -0.3, -0.56),
        b = loc(i, 0, 0.3, -0.56),
        d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      h.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      h.rotation.x = Math.atan2(b[2] - a[2], b[1] - a[1]) + PI;
      const k = (seg[i - 1].k + seg[i].k) / 2;
      h.scale.set(0.545 * k, d + 0.02, 0.42 * k);
    });
    const sg = S.soft;
    soft.visible = sg > 0.004;
    cordG.visible = sg > 0.004;
    if (soft.visible) {
      for (let c = 0; c < 7; c++) {
        const r = c ? 0.088 : 0;
        cord.set(
          c,
          (u) => {
            const uu = 0.5 + (u - 0.5) * sg,
              a = uu * 26 + (c / 6) * TAU;
            return along(uu, Math.cos(a) * r, 0, 0.14 + Math.sin(a) * r);
          },
          () => (c ? 0.046 : 0.062),
        );
      }
      cord.done();
      for (let c = 0; c < 4; c++) {
        const sx = c % 2 ? 1 : -1,
          o = c > 1 ? 1 : 0;
        cable.set(
          c,
          (u) => {
            const uu = 0.5 + (u - 0.5) * sg;
            return along(uu, sx * (0.27 + o * 0.1), 1, 0.64 - o * 0.07 + Math.sin(uu * 44 + c) * 0.012);
          },
          () => (o ? 0.032 : 0.044),
        );
      }
      cable.done();
      for (let c = 0; c < 2; c++)
        red.set(
          c,
          (u) => {
            const uu = 0.5 + (u - 0.5) * sg,
              sx = c ? 1 : -1;
            return along(uu, sx * (0.43 + 0.02 * Math.sin(uu * 30)), 1, 0.55 + 0.02 * Math.cos(uu * 30));
          },
          () => 0.015,
        );
      red.done();
      // strands run like the deep neck muscles: wing of one bone up to the arch of the bone above
      let k = 0;
      for (let i = 0; i < N - 1; i++)
        for (const sx of [1, -1])
          for (let f = 0; f < F; f++) {
            const w = f / (F - 1),
              g0 = cl(sg * 1.5 - Math.abs(i - 2.5) * 0.16),
              a = loc(i + 1, sx * lerp(0.62, 0.92, w), 0.16, 0.02 + 0.05 * Math.sin(f * 2.1)),
              b = loc(i, sx * lerp(0.3, 0.52, w), -0.1, lerp(0.46, 0.3, w)),
              bul = 0.07 + 0.02 * Math.sin(f * 3 + i);
            muscle.set(
              k++,
              (u) => {
                const t = u * g0,
                  h = Math.sin(t * PI) * bul;
                return [lerp(a[0], b[0], t) + sx * h * 0.6, lerp(a[1], b[1], t), lerp(a[2], b[2], t) + h];
              },
              (u) => (0.012 + 0.023 * Math.sin(cl(u, 0.02, 0.98) * PI) ** 0.8) * ss(0, 0.3, g0),
            );
          }
      muscle.done();
      k = 0;
      for (let i = 0; i < N - 1; i++)
        for (const sx of [1, -1]) {
          const L = links[k++],
            a = loc(i, sx * 0.66, -0.16, -0.28),
            b = loc(i + 1, sx * 0.66, 0.2, -0.28),
            d = v3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
            l = d.length();
          L.g.visible = sg > 0.3;
          L.g.position.set(...a);
          L.g.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize());
          L.r.scale.y = Math.max(0.01, l - 0.1);
          L.r.position.y = 0.1;
          L.c.position.y = l;
        }
    }
    rig.visible = S.rig > 0.002;
    const a = loc(0, 0, 0.36, -0.2),
      b = loc(N - 1, 0, -0.36, -0.2);
    top.position.set(a[0], a[1] + (1 - S.rig) * 3, a[2]);
    top.rotation.x = seg[0].g.rotation.x;
    base.position.set(b[0], b[1] - (1 - S.rig) * 3, b[2]);
    base.rotation.x = 0;
    root.floorY = b[1] - 1.9;
  }
  return {
    root,
    seg,
    pose,
    rig,
    base,
    soft,
    world: (i, p) => p.clone().applyMatrix4(seg[i].g.matrixWorld),
    parts: seg.flatMap((s, i) => s.g.children.map((c) => [c, i])),
  };
}
