/* Materials and small machined parts, shared by everything on the disc. The finishes are the Spine Lock's. */
import * as THREE from '../../vendor/three.module.min.js';
export const PI = Math.PI,
  TAU = PI * 2;
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const G = { time: { value: 0 }, live: { value: 0 }, hot: { value: new THREE.Color(1, 0.1, 0.02) } };

const NOISE = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
/** Adds baked occlusion, surface detail and an optional glow to a standard material. vP varies per plate, vL is the part's own space. */
export function dress(
  m,
  { key = 'plain', detail = '', glow = '', uniforms = {}, head = '', vert = '', vhead = '' } = {},
) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, { uT: G.time, uLive: G.live, uHot: G.hot });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute float ao;varying float vAo;varying vec3 vP,vL;${vhead}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvAo=ao;vL=position;vP=position+vec3(modelMatrix[0].xy*4.,0.);${vert}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying float vAo;varying vec3 vP,vL;uniform float uT,uLive;uniform vec3 uHot;${head}\n${NOISE}`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat aoB=vAo;' + detail)
      .replace(
        '#include <aomap_fragment>',
        'reflectedLight.indirectDiffuse*=aoB;reflectedLight.directDiffuse*=mix(.55,1.,aoB);reflectedLight.indirectSpecular*=mix(aoB*aoB,1.,.12);',
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + glow);
  };
  m.customProgramCacheKey = () => key;
  return m;
}
// fired ceramic over bone: warm, faintly mottled, hairline crazing, dust in the creases
const BONE = `
float mott=n3(vP*7.)*.6+n3(vP*23.)*.4, pore=smoothstep(.74,.9,n3(vP*95.))*(1.-smoothstep(.004,.014,fwidth(vP.x)+fwidth(vP.y)+fwidth(vP.z)));
diffuseColor.rgb*=mix(vec3(.93,.905,.86),vec3(1.02,1.01,1.),mott);diffuseColor.rgb*=1.-pore*.16;
float dirt=smoothstep(.95,.35,vAo);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.55,.45),dirt*.75);
float crz=abs(n3(vP*6.+3.)-.5);diffuseColor.rgb*=1.-.13*smoothstep(.012,.0,crz)*step(.45,mott);
roughnessFactor=clamp(roughnessFactor+(mott-.5)*.22+pore*.3+dirt*.25,.12,1.);`;
// turned metal: the brushing follows the lathe
const METAL = `
float rr=length(vL.xy),br=n3(vec3(rr*150.,atan(vL.y,vL.x)*3.,vL.z*150.)),gr=n3(vP*8.);
diffuseColor.rgb*=.78+.4*br;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.12,.07),smoothstep(.62,.85,gr)*.3*(1.-vAo*.6));
roughnessFactor=clamp(roughnessFactor+(br-.5)*.25+(gr-.5)*.2,.14,1.);`;
const phys = (o) => new THREE.MeshPhysicalMaterial(o),
  std = (o) => new THREE.MeshStandardMaterial(o);
export const mat = {
  bone: dress(
    phys({
      color: '#e4dfd6',
      roughness: 0.42,
      clearcoat: 0.55,
      clearcoatRoughness: 0.24,
      sheen: 0.25,
      sheenColor: new THREE.Color('#ffcfa8'),
      sheenRoughness: 0.6,
      side: THREE.DoubleSide,
    }),
    { key: 'bone', detail: BONE },
  ),
  metal: dress(std({ color: '#a9abae', roughness: 0.4, metalness: 0.95 }), { key: 'metal', detail: METAL }),
  dark: dress(std({ color: '#4a4b4e', roughness: 0.46, metalness: 0.9 }), { key: 'metal', detail: METAL }),
  steel: dress(std({ color: '#c9cac8', roughness: 0.2, metalness: 1 }), { key: 'metal', detail: METAL }),
  enamel: dress(phys({ color: '#141416', roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.15 })),
  rubber: dress(phys({ color: '#1b1b1d', roughness: 0.52, clearcoat: 0.3, clearcoatRoughness: 0.4 })),
  red: dress(phys({ color: '#c2280f', roughness: 0.35, clearcoat: 0.6 })),
  flesh: dress(
    phys({
      color: '#7d2a24',
      roughness: 0.34,
      clearcoat: 0.8,
      clearcoatRoughness: 0.22,
      sheen: 0.35,
      sheenColor: new THREE.Color('#ffb199'),
      sheenRoughness: 0.4,
    }),
    {
      key: 'flesh',
      vhead: 'attribute vec2 uvf;varying vec2 vF;',
      vert: 'vF=uvf;',
      head: 'varying vec2 vF;',
      detail:
        'float st=n3(vec3(vF.x*4.,vF.y*26.,1.))*.6+n3(vec3(vF.x*9.,vF.y*60.,4.))*.4;diffuseColor.rgb*=.45+st;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.69,.61),smoothstep(.24,.5,abs(vF.x-.5))*(.7+.3*st));roughnessFactor+=.2*(st-.5);',
    },
  ),
};
/** A lamp with its own brightness, set through `.k.value`. */
export const lamp = () => {
  const k = { value: 0 },
    m = dress(std({ color: '#2a0d06', roughness: 0.3 }), {
      key: 'lamp',
      uniforms: { uK: k },
      head: 'uniform float uK;',
      glow: 'totalEmissiveRadiance+=uHot*uK;',
    });
  m.k = k;
  return m;
};
/** Light packets running round a clear cord. */
export const cordMat = dress(phys({ color: '#cfc7ba', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 }), {
  key: 'cord',
  vhead: 'varying float vA;',
  vert: 'vA=atan(position.x,position.y)/6.28318;',
  head: 'varying float vA;',
  glow: 'float w=fract(vA*6.-uT*.4);float pu=smoothstep(.72,1.,w)*uLive;diffuseColor.rgb*=1.-.93*pu;totalEmissiveRadiance+=uHot*(.05*uLive+1.5*pu);',
});

/* ---------- geometry ---------- */
export const withAO = (g, a = 1) => {
  g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(a), 1));
  return g;
};
/** Joins geometries. `idx` on a part's userData becomes a per-vertex number. */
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
    d = new Float32Array(nv),
    I = new Uint32Array(ni);
  let o = 0,
    q = 0;
  for (const g of L) {
    const c = g.attributes.position.count;
    p.set(g.attributes.position.array, o * 3);
    n.set(g.attributes.normal.array, o * 3);
    a.set(g.attributes.ao?.array ?? new Float32Array(c).fill(1), o);
    d.fill(g.userData.idx ?? 0, o, o + c);
    for (let i = 0; i < (g.index ? g.index.count : c); i++) I[q++] = (g.index ? g.index.getX(i) : i) + o;
    o += c;
  }
  const g = new THREE.BufferGeometry();
  for (const [k, v, s] of [
    ['position', p, 3],
    ['normal', n, 3],
    ['ao', a, 1],
    ['idx', d, 1],
  ])
    g.setAttribute(k, new THREE.BufferAttribute(v, s));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  return g;
}
/** Lathe about z from [radius, z] points, listed from the inside round the front to the outside. Corners stay crisp. */
export const turned = (pts, n = 160) =>
  merge(
    pts.slice(1).map((b, i) => {
      const a = pts[i],
        g = new THREE.LatheGeometry([new THREE.Vector2(a[0], a[1]), new THREE.Vector2(b[0], b[1])], n);
      g.rotateX(PI / 2); // lathe is about y: turn y to z
      return flipToward(g, a, b);
    }),
  );
/** Make each lathe band face the left of its own direction of travel, so profiles read the same way everywhere. */
function flipToward(g, a, b) {
  const N = g.attributes.normal.array,
    P = g.attributes.position.array,
    dr = b[0] - a[0],
    dz = b[1] - a[1],
    l = Math.hypot(dr, dz) || 1,
    nr = -dz / l,
    nz = dr / l;
  for (let i = 0; i < N.length; i += 3) {
    const r = Math.hypot(P[i], P[i + 1]) || 1;
    N[i] = (P[i] / r) * nr;
    N[i + 1] = (P[i + 1] / r) * nr;
    N[i + 2] = nz;
  }
  // winding must agree with the normal
  const I = g.index.array,
    A = v3(),
    B = v3(),
    C = v3(),
    get = (v, i) => v.fromArray(P, i * 3);
  for (let i = 0; i < I.length; i += 3) {
    get(A, I[i]);
    get(B, I[i + 1]);
    get(C, I[i + 2]);
    B.sub(A);
    C.sub(A);
    B.cross(C);
    if (B.lengthSq() < 1e-14) continue;
    const k = I[i] * 3;
    if (B.x * N[k] + B.y * N[k + 1] + B.z * N[k + 2] < 0) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
  }
  return g;
}
export const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => (
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      v3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      v3(1, 1, 1),
    ),
  ),
  g
);
/** Place a part made at the top of the disc at angle a, clockwise from the top. */
export const spin = (g, a) => g.rotateZ(-a);
export const around = (n, f) =>
  merge(
    Array.from({ length: n }, (_, i) => {
      const g = f(i);
      g.userData.idx = i;
      const h = spin(g, (i / n) * TAU);
      h.userData.idx = i;
      return h;
    }),
  );
export const box = (w, h, d) => withAO(new THREE.BoxGeometry(w, h, d));
/** Hex-socket bolt facing +z. */
export const bolt = (r) =>
  merge([
    turned(
      [
        [r * 0.55, 0.012],
        [r * 0.55, 0.03],
        [r * 0.86, 0.03],
        [r, 0.018],
        [r, -0.05],
      ],
      24,
    ),
    turned(
      [
        [0, 0.008],
        [r * 0.55, 0.008],
        [r * 0.55, 0.03],
      ].map((p, i) => (i === 2 ? [r * 0.56, 0.03] : p)),
      6,
    ),
  ]);
export const torus = (R, r, z, n = 220) => at(withAO(new THREE.TorusGeometry(R, r, 12, n)), 0, 0, z);
/** Trapezoid bar with its foot at radius r0 and head at r1: the wedge that a ring of n parts leaves room for. */
export function wedge(r0, r1, half0, half1, z0, z1) {
  const s = new THREE.Shape(
      [
        [-half0, r0],
        [half0, r0],
        [half1, r1],
        [-half1, r1],
      ].map((p) => new THREE.Vector2(...p)),
    ),
    b = 0.006,
    g = new THREE.ExtrudeGeometry(s, {
      depth: z1 - z0 - b,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelOffset: -b,
      bevelSegments: 1,
    });
  return at(withAO(g), 0, 0, z0);
}

/* ---------- lettering: one atlas, one quad per character ---------- */
export class Letters {
  constructor(sets) {
    // sets: [{ chars, font }]
    const cell = 128,
      cols = 16;
    this.map = new Map();
    let i = 0;
    const total = sets.reduce((n, s) => n + s.chars.length, 0),
      rows = Math.ceil(total / cols),
      c = document.createElement('canvas');
    c.width = cols * cell;
    c.height = rows * cell;
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';
    for (const s of sets) {
      x.font = s.font;
      for (const ch of s.chars) {
        const u = i % cols,
          v = Math.floor(i / cols),
          m = x.measureText(ch);
        x.fillText(ch, (u + 0.5) * cell, (v + 0.5) * cell + (s.base ?? 36));
        this.map.set(s.id + ch, [u / cols, 1 - (v + 1) / rows, 1 / cols, 1 / rows, m.width / cell]);
        i++;
      }
    }
    this.tex = new THREE.CanvasTexture(c);
    this.tex.anisotropy = 8;
    this.tex.generateMipmaps = true;
    this.tex.minFilter = THREE.LinearMipmapLinearFilter;
  }
  /** items: { set, text, r, a, size }. Text reads outward from the centre and is centred on angle a. */
  ring(items, z) {
    const P = [],
      U = [],
      I = [];
    for (const { set, text, r, a, size, gap = 0 } of items) {
      const w = [...text].map((c) => this.map.get(set + c)),
        tot = w.reduce((s, m) => s + m[4] * size + gap, -gap);
      let x = -tot / 2;
      for (const m of w) {
        const mid = x + (m[4] * size) / 2,
          b = a + mid / r,
          c = Math.cos(b),
          s = Math.sin(b),
          k = P.length / 3;
        for (const [i, j] of [
          [-0.5, -0.5],
          [0.5, -0.5],
          [0.5, 0.5],
          [-0.5, 0.5],
        ]) {
          const X = i * size,
            Y = r + j * size;
          P.push(X * c + Y * s, -X * s + Y * c, z);
          U.push(m[0] + (i + 0.5) * m[2], m[1] + (j + 0.5) * m[3]);
        }
        I.push(k, k + 1, k + 2, k, k + 2, k + 3);
        x += m[4] * size + gap;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        P.map((_, i) => (i % 3 === 2 ? 1 : 0)),
        3,
      ),
    );
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    return g;
  }
  ink(color) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: 0.5,
      alphaMap: this.alpha(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  }
  /** alphaMap reads green, so paint the atlas on black. */
  alpha() {
    if (!this.done) {
      const c = this.tex.image,
        x = c.getContext('2d');
      x.globalCompositeOperation = 'destination-over';
      x.fillStyle = '#000';
      x.fillRect(0, 0, c.width, c.height);
      this.done = true;
    }
    return this.tex;
  }
}

/* ---------- soft tubes that follow moving ends ---------- */
export class Tubes {
  constructor(m, count, n, s) {
    this.n = n;
    this.s = s;
    const V = (this.V = (n + 1) * (s + 1)),
      g = (this.g = new THREE.BufferGeometry()),
      I = [],
      uv = [];
    for (let c = 0; c < count; c++) {
      for (let i = 0; i < n; i++)
        for (let j = 0; j < s; j++) {
          const a = c * V + i * (s + 1) + j,
            b = a + s + 1;
          I.push(a, a + 1, b, b, a + 1, b + 1);
        }
      for (let i = 0; i <= n; i++) for (let j = 0; j <= s; j++) uv.push(i / n, j / s + c * 1.37);
    }
    for (const k of ['position', 'normal'])
      g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(V * count * 3), 3));
    withAO(g);
    g.setAttribute('uvf', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(I);
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }
  /** pt(u) gives a point, rad(u) the radius there. */
  set(c, pt, rad) {
    const { n, s, V } = this,
      P = this.g.attributes.position.array,
      Q = this.g.attributes.normal.array,
      q = Array.from({ length: n + 1 }, (_, i) => pt(i / n));
    let o = c * V * 3,
      R = [0.3, 0.2, 1];
    for (let i = 0; i <= n; i++) {
      const a = q[Math.max(0, i - 1)],
        b = q[Math.min(n, i + 1)],
        t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        l = Math.hypot(...t) || 1;
      t.forEach((_, k) => {
        t[k] /= l;
      });
      const d = R[0] * t[0] + R[1] * t[1] + R[2] * t[2];
      R = R.map((x, k) => x - d * t[k]);
      const m = Math.hypot(...R) || 1;
      R = R.map((x) => x / m);
      const B = [t[1] * R[2] - t[2] * R[1], t[2] * R[0] - t[0] * R[2], t[0] * R[1] - t[1] * R[0]],
        r = rad(i / n);
      for (let j = 0; j <= s; j++) {
        const an = (j / s) * TAU,
          ca = Math.cos(an),
          sa = Math.sin(an);
        for (let k = 0; k < 3; k++, o++) {
          const x = R[k] * ca + B[k] * sa;
          Q[o] = x;
          P[o] = q[i][k] + x * r;
        }
      }
    }
  }
  done() {
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}
