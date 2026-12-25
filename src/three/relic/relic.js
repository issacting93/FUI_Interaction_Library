/* Seraph reliquary: a sealed casket whose shell is six folded wings, inside two wheels full of eyes.
   createRelic(scene) builds it; set(state) poses it. No input handling in here, so it can be dropped into another scene.
   Axes: x across, y up, z towards the viewer. The casket is a dome about the origin, its hinge ring in the xy plane. */
import * as THREE from '../../vendor/three.module.min.js';
import { mesh, VARIANTS } from '../vertebra.js';
const PI = Math.PI,
  TAU = PI * 2,
  D = PI / 180;
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
const V = (x, y, z) => new THREE.Vector3(x, y, z),
  backOut = (x) => {
    const c = 1.15,
      y = cl(x) - 1;
    return 1 + (c + 1) * y * y * y + c * y * y;
  };

/* ---------- materials ---------- */
const U = { uT: { value: 0 }, uHeat: { value: 0 }, uAwe: { value: 0 } };
const HEAD = `
varying float vAo;varying vec3 vP;varying vec2 vF;varying vec4 vE;uniform float uT,uHeat,uAwe;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const all = [];
function dress(m, key, detail = '', glow = '') {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float ao;attribute vec2 uvf;varying float vAo;varying vec3 vP;varying vec2 vF;varying vec4 vE;\n#ifdef EYE\nattribute vec4 aEye;\n#endif',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvAo=ao;vP=position;vF=uvf;vE=vec4(0.);\n#ifdef EYE\nvE=aEye;\n#endif',
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>' + HEAD)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nfloat aoB=vAo;' + detail)
      .replace(
        '#include <aomap_fragment>',
        'reflectedLight.indirectDiffuse*=aoB;reflectedLight.directDiffuse*=mix(.55,1.,aoB);reflectedLight.indirectSpecular*=mix(aoB*aoB,1.,.12);',
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + glow);
  };
  m.customProgramCacheKey = () => key;
  all.push(m);
  return m;
}
const BONE = `float mott=n3(vP*7.)*.6+n3(vP*23.)*.4;
diffuseColor.rgb*=mix(vec3(.92,.895,.85),vec3(1.02,1.01,1.),mott);
float dirt=smoothstep(.95,.35,vAo);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.5,.4),dirt*.8);
float crz=abs(n3(vP*6.+3.)-.5);diffuseColor.rgb*=1.-.14*smoothstep(.012,.0,crz)*step(.45,mott);
roughnessFactor=clamp(roughnessFactor+(mott-.5)*.22+dirt*.25,.12,1.);`;
// a feather: engraved barbs either side of a quill, a gilt line let into the edge
const FEATHER =
  BONE +
  `
float av=abs(vF.y),fw=fwidth(vF.x)+fwidth(vF.y);
float bar=abs(fract((vF.x*1.0-av*.13)*34.)-.5)*2.;float eng=smoothstep(.72,1.,bar)*step(.1,av)*step(av,.66)*smoothstep(.12,.3,vF.x)*(1.-smoothstep(.015,.05,fw*.9));
diffuseColor.rgb*=1.-.42*eng;
float quill=smoothstep(.085,.06,av)*smoothstep(.03,.05,av);diffuseColor.rgb*=1.-.6*quill;
float gilt=smoothstep(.028+fw,.018,abs(av-.76))*step(.03,vF.x);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.6,.2),gilt);metalnessFactor=mix(metalnessFactor,1.,gilt);roughnessFactor=mix(roughnessFactor,.24,gilt);`;
const METAL = `float br=n3(vec3(vP.x*9.,vP.y*70.,vP.z*9.)),gr=n3(vP*8.);
diffuseColor.rgb*=.8+.36*br;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.1,.06),smoothstep(.6,.85,gr)*.4*(1.-vAo*.6));
roughnessFactor=clamp(roughnessFactor+(br-.5)*.2+(gr-.5)*.2,.14,1.);`;
// the eyeball looks along +z; vE = pupil 0..1, attention 0..1, seed
const EYE = `vec3 q=normalize(vP);float an=acos(clamp(q.z,-1.,1.)),az=atan(q.y,q.x),ir=.62,pu=mix(.13,.4,vE.x);
float fib=n3(vec3(az*9.,an*5.,vE.z))*.6+n3(vec3(az*26.,an*9.,vE.z+4.))*.4;
vec3 scl=vec3(.86,.82,.76);float vein=smoothstep(.05,.0,abs(n3(vec3(q.xy*9.,vE.z*3.))-.5))*smoothstep(.75,1.3,an);scl=mix(scl,vec3(.55,.06,.03),vein*.55);
vec3 iri=mix(vec3(.05,.2,.38),vec3(.45,.78,.95),fib*smoothstep(ir,pu,an));iri=mix(iri,vec3(.75,.5,.18),smoothstep(pu+.12,pu,an)*.6);
float lim=smoothstep(ir-.09,ir,an);vec3 e=mix(iri*(1.-lim*.85),scl,smoothstep(ir-.015,ir+.03,an));e*=smoothstep(pu-.02,pu+.02,an);diffuseColor.rgb=e;roughnessFactor=.08;`;
const M = {
  bone: dress(
    new THREE.MeshPhysicalMaterial({
      color: '#e4dfd6',
      roughness: 0.42,
      clearcoat: 0.55,
      clearcoatRoughness: 0.24,
      sheen: 0.25,
      sheenColor: new THREE.Color('#ffcfa8'),
      sheenRoughness: 0.6,
      side: THREE.DoubleSide,
    }),
    'bone',
    BONE,
  ),
  feather: dress(
    new THREE.MeshPhysicalMaterial({
      color: '#e6e1d8',
      roughness: 0.38,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
      side: THREE.DoubleSide,
    }),
    'feather',
    FEATHER,
  ),
  metal: dress(
    new THREE.MeshStandardMaterial({ color: '#a9abaf', roughness: 0.38, metalness: 0.95, side: THREE.DoubleSide }),
    'metal',
    METAL,
  ),
  dark: dress(
    new THREE.MeshStandardMaterial({ color: '#4c4d52', roughness: 0.42, metalness: 0.95, side: THREE.DoubleSide }),
    'metal',
    METAL,
  ),
  gilt: dress(
    new THREE.MeshStandardMaterial({ color: '#dcb67c', roughness: 0.28, metalness: 1, side: THREE.DoubleSide }),
    'metal',
    METAL,
  ),
  rubber: dress(
    new THREE.MeshPhysicalMaterial({ color: '#19191b', roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
    'plain',
  ),
  red: dress(
    new THREE.MeshPhysicalMaterial({ color: '#b8231a', roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
    'plain',
  ),
  flesh: dress(
    new THREE.MeshPhysicalMaterial({ color: '#7d2a24', roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.22 }),
    'flesh',
    'float st=n3(vec3(vF.x*4.,vF.y*26.,1.))*.6+n3(vec3(vF.x*9.,vF.y*60.,4.))*.4;diffuseColor.rgb*=.45+st;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.69,.61),smoothstep(.24,.5,abs(vF.x-.5))*(.7+.3*st));',
  ),
  eye: dress(
    new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }),
    'eye',
    EYE,
    'totalEmissiveRadiance+=iri*vE.y*.55*step(an,ir)*step(pu,an);',
  ),
  coal: dress(
    new THREE.MeshStandardMaterial({ color: '#17100d', roughness: 0.8 }),
    'coal',
    '',
    `float a1=n3(vP*7.+vec3(0.,-uT*.1,0.)),a2=n3(vP*19.+uT*.07);float ck=smoothstep(.17,.0,abs(a1-.5)+(a2-.5)*.12);
float fl=.82+.18*n3(vec3(uT*2.2,1.,vP.x*2.));vec3 em=mix(vec3(1.,.17,.02),vec3(1.,.66,.26),ck);totalEmissiveRadiance+=(em*(ck*(.9+2.6*uHeat)+.3+a2*uHeat*1.6)*(1.-.3*uAwe)+vec3(1.,.6,.18)*uAwe*1.1)*fl*1.35;`,
  ),
};
M.eye.defines = { ...M.eye.defines, EYE: '' };

/* ---------- geometry ---------- */
const attrs = (g, ao = 1) => {
  const n = g.attributes.position.count;
  if (!g.attributes.ao) g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(n).fill(ao), 1));
  if (!g.attributes.uvf) g.setAttribute('uvf', new THREE.BufferAttribute(new Float32Array(n * 2).fill(0.5), 2));
  return g;
};
const lathe = (pts, n, axis) => {
  const g = new THREE.LatheGeometry(
    pts.map((p) => new THREE.Vector2(...p)),
    n,
  );
  if (axis === 'z') g.rotateX(PI / 2);
  if (axis === 'x') g.rotateZ(-PI / 2);
  return g;
};
function merge(L) {
  L.forEach((g) => attrs(g));
  const cnt = L.map((g) => g.attributes.position.count),
    nv = cnt.reduce((a, b) => a + b, 0),
    I = [],
    out = new THREE.BufferGeometry();
  let o = 0;
  L.forEach((g, k) => {
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + o);
    else for (let i = 0; i < cnt[k]; i++) I.push(i + o);
    o += cnt[k];
  });
  for (const [n, s] of [
    ['position', 3],
    ['normal', 3],
    ['ao', 1],
    ['uvf', 2],
  ]) {
    const a = new Float32Array(nv * s);
    let p = 0;
    for (const g of L) {
      a.set(g.attributes[n].array, p);
      p += g.attributes[n].array.length;
    }
    out.setAttribute(n, new THREE.BufferAttribute(a, s));
  }
  out.setIndex(I);
  return out;
}
/** Turned part with crisp corners. */
const turned = (pts, n = 48, axis = 'y') => merge(pts.slice(1).map((p, i) => lathe([pts[i], p], n, axis)));
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) =>
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      V(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      V(1, 1, 1),
    ),
  );
const bolt = (r) =>
  merge([
    turned(
      [
        [r, -0.05],
        [r, 0.018],
        [r * 0.86, 0.03],
        [r * 0.55, 0.03],
      ],
      20,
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

/** One feather: a blade that follows a meridian of the dome, from the hinge ring (angle 0) towards the front pole. */
function blade({ R, end, W, T = 0.026, ridge = 0.02, root = 0.7 }) {
  const n = 44,
    vs = [-1, -0.97, -0.86, -0.8, -0.5, -0.12, -0.06, 0, 0.06, 0.12, 0.5, 0.8, 0.86, 0.97, 1],
    m = vs.length,
    P = [],
    F = [],
    A = [],
    I = [],
    row = m * 2;
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      th = u * end,
      w =
        W *
          (root + (1 - root) * ss(0, 0.22, u)) *
          Math.pow(Math.max(0, 1 - u ** 2.6), 0.72) *
          lerp(1, Math.cos(th), 0.62) +
        0.002,
      thin = lerp(1, 0.35, u);
    for (const under of [0, 1])
      for (const v of vs) {
        const a = Math.abs(v),
          h = under
            ? 0
            : (T * (a > 0.85 ? lerp(1, 0.25, (a - 0.85) / 0.15) : 1) +
                ridge * (1 - a) ** 1.5 +
                (a < 0.07 ? 0.009 : 0)) *
              thin,
          r = R + h,
          y = v * w,
          s = Math.sqrt(Math.max(0, r * r - y * y));
        P.push(s * Math.cos(th), y, s * Math.sin(th));
        F.push(u, v);
        A.push(under ? 0.86 : lerp(0.42, 1, ss(0, 0.3, u)));
      }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m - 1; j++) {
      const a = i * row + j,
        b = a + row;
      I.push(a, a + 1, b, b, a + 1, b + 1);
      const c = a + m,
        d = c + row;
      I.push(c, d, c + 1, d, d + 1, c + 1);
    }
  for (let i = 0; i < n; i++)
    for (const j of [0, m - 1]) {
      const a = i * row + j,
        b = a + row,
        c = a + m,
        d = b + m;
      j ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uvf', new THREE.Float32BufferAttribute(F, 2));
  g.setAttribute('ao', new THREE.Float32BufferAttribute(A, 1));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
/** Bone rim: a ring that swells round each eye and throws a thorn between them. */
function rim(R, n, side, r0, thorn) {
  const N = n * 48,
    S = 14,
    P = [],
    A = [],
    F = [],
    I = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * TAU,
      k = Math.cos(n * a),
      th = Math.exp(-(((k + 1) / 0.035) ** 1.1)),
      eye = ss(0.35, 1, k),
      notch = Math.exp(-(((Math.abs(k) - 0.1) / 0.06) ** 2)),
      rr = r0 * (0.8 + 0.32 * eye - 0.16 * notch),
      C = R + side * (0.02 + 0.05 * eye);
    for (let j = 0; j <= S; j++) {
      const t = (j / S) * TAU,
        c = Math.cos(t),
        s = Math.sin(t),
        out = Math.max(0, c * side) ** 3 * th * thorn,
        r = C + c * rr * 1.0 + side * out,
        z = Math.sign(s) * Math.abs(s) ** 0.8 * rr * 1.25 * (1 - 0.35 * th);
      P.push(Math.cos(a) * r, Math.sin(a) * r, z);
      A.push(cl(1 - 0.55 * notch - 0.25 * (c * side < -0.3 ? 1 : 0)));
      F.push(a, j / S);
    }
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < S; j++) {
      const a = i * (S + 1) + j,
        b = a + S + 1;
      I.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('ao', new THREE.Float32BufferAttribute(A, 1));
  g.setAttribute('uvf', new THREE.Float32BufferAttribute(F, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
/** Half a lid pair: a wedge of shell that hinges about x, with a rolled lip. */
function lid(r, s) {
  const P = [],
    N = [],
    A = [],
    I = [],
    n = 14,
    m = 20;
  for (let i = -1; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const p = (Math.max(0, i) / n) * 98 * D,
        x = ((j / m) * 2 - 1) * 82 * D,
        k = i < 0 ? 0.9 : i === 0 ? 1.035 : 1 + 0.02 * Math.exp(-i),
        q = Math.cos(x),
        y = q * Math.sin(p) * s,
        z = q * Math.cos(p);
      P.push(r * k * Math.sin(x), r * k * y, r * k * z);
      N.push(Math.sin(x), y, z);
      A.push(i < 0 ? 0.4 : 1);
    }
  for (let i = 0; i <= n; i++)
    for (let j = 0; j < m; j++) {
      const a = i * (m + 1) + j,
        b = a + m + 1;
      s > 0 ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('ao', new THREE.Float32BufferAttribute(A, 1));
  g.setIndex(I);
  return attrs(g);
}
class Tube {
  constructor(parent, m, n, s, count) {
    Object.assign(this, { n, s, L: (n + 1) * (s + 1) });
    const g = (this.g = new THREE.BufferGeometry()),
      I = [],
      uv = [],
      L = this.L;
    for (let c = 0; c < count; c++)
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= s; j++) {
          uv.push(i / n, j / s + c * 1.37);
          if (i < n && j < s) {
            const a = c * L + i * (s + 1) + j,
              b = a + s + 1;
            I.push(a, a + 1, b, b, a + 1, b + 1);
          }
        }
    for (const k of ['position', 'normal'])
      g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(L * count * 3), 3));
    g.setAttribute('uvf', new THREE.Float32BufferAttribute(uv, 2));
    attrs(g);
    g.setIndex(I);
    const h = (this.mesh = new THREE.Mesh(g, m));
    h.frustumCulled = false;
    h.castShadow = h.receiveShadow = true;
    parent.add(h);
  }
  set(c, pts, rad) {
    const { n, s, L } = this,
      P = this.g.attributes.position.array,
      Q = this.g.attributes.normal.array,
      q = Array.from({ length: n + 1 }, (_, i) => pts(i / n));
    let o = c * L * 3,
      rx = 0.3,
      ry = 0.2,
      rz = 1;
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
        const e = (j / s) * TAU,
          ca = Math.cos(e),
          sa = Math.sin(e),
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
const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};

/* ---------- the two wheels ---------- */
/** words sit between the eyes; the texture covers words.length gaps and repeats round the ring. */
function wheel(parent, { R, n, words, r = 0.135, thorn }) {
  const g = new THREE.Group(),
    h = r * 1.02;
  parent.add(g);
  const add = (geo, m) => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    return o;
  };
  add(
    turned(
      [
        [R - h, -0.035],
        [R - h, 0.035],
        [R - h + 0.012, 0.045],
        [R + h - 0.012, 0.045],
        [R + h, 0.035],
        [R + h, -0.035],
        [R + h - 0.012, -0.045],
        [R - h + 0.012, -0.045],
        [R - h, -0.035],
      ],
      240,
      'z',
    ),
    M.gilt,
  );
  const arc = ((TAU * R) / n) * words.length,
    H = 176,
    W = Math.min(4096, Math.round((H * arc) / (2 * h))),
    tex = canvasTex(W, H, (c) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#3b1206';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const gap = W / words.length;
      for (let i = 0; i <= 60 * words.length; i++) {
        const x = (i / (60 * words.length)) * W,
          l = i % 5 ? 12 : 22;
        c.fillRect(x - 1.5, 0, 3, l);
        c.fillRect(x - 1.5, H - l, 3, l);
      }
      words.forEach((t, i) => {
        let f = 116;
        c.font = `${f}px UnifrakturMaguntia, serif`;
        const w = c.measureText(t).width,
          room = gap - (W / arc) * r * 6.4;
        if (w > room) c.font = `${(f * room) / w}px UnifrakturMaguntia, serif`;
        c.fillText(t, (i + 0.5) * gap, H / 2 + 6);
      });
    });
  for (const s of [1, -1]) {
    const f = new THREE.RingGeometry(R - h + 0.014, R + h - 0.014, 240, 1),
      P = f.attributes.position,
      uv = f.attributes.uv;
    const seg = 241;
    for (let i = 0; i < P.count; i++) {
      const a = (i % seg) / 240;
      uv.setXY(i, ((-a * n) / words.length) * s, (Math.hypot(P.getX(i), P.getY(i)) - R + h) / (2 * h));
    }
    if (s < 0) f.rotateY(PI);
    attrs(f);
    f.translate(0, 0, s * 0.0465);
    add(
      f,
      dress(
        new THREE.MeshStandardMaterial({ map: tex, color: '#f0dcb8', roughness: 0.36, metalness: 0.4 }),
        'metal',
        METAL,
      ),
    );
  }
  add(rim(R + h + 0.06, n, 1, 0.085, thorn), M.bone);
  add(rim(R - h - 0.05, n, -1, 0.06, thorn * 0.35), M.bone);
  // sockets, and clasps that hold the bone to the band
  const soc = [],
    cla = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      x = Math.cos(a) * R,
      y = Math.sin(a) * R;
    soc.push(
      at(
        turned(
          [
            [r * 1.12, -0.1],
            [r * 1.42, -0.075],
            [r * 1.42, 0.075],
            [r * 1.22, 0.1],
            [r * 1.12, 0.1],
            [r * 1.05, 0.0],
          ],
          36,
          'z',
        ),
        x,
        y,
        0,
      ),
    );
    for (const o of [-1, 1]) {
      const b = a + (o * r * 2.35) / R;
      cla.push(at(new THREE.BoxGeometry(h * 2.7, 0.05, 0.13), Math.cos(b) * R, Math.sin(b) * R, 0, 0, 0, b));
      for (const q of [-1, 1])
        cla.push(at(bolt(0.02), Math.cos(b) * (R + q * h * 0.98), Math.sin(b) * (R + q * h * 0.98), 0.064));
    }
  }
  add(merge(soc), M.metal);
  add(merge(cla), M.dark);
  const data = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4),
    ballG = attrs(new THREE.SphereGeometry(r, 36, 28));
  ballG.setAttribute('aEye', data);
  const inst = (geo, m) => {
    const o = new THREE.InstancedMesh(geo, m, n);
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    return o;
  };
  const ball = inst(ballG, M.eye),
    up = inst(lid(r * 1.045, 1), M.bone),
    lo = inst(lid(r * 1.045, -1), M.bone);
  const eyes = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    return {
      a,
      p: V(Math.cos(a) * R, Math.sin(a) * R, 0.02),
      dir: V(0, 0, 1),
      base: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a - PI / 2),
      open: 0,
      pupil: 0.5,
      lit: 0,
      seed: i * 1.7 + R,
    };
  });
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    qx = new THREE.Quaternion(),
    one = V(1, 1, 1),
    X = V(1, 0, 0),
    Z = V(0, 0, 1);
  return {
    g,
    eyes,
    n,
    R,
    commit() {
      eyes.forEach((e, i) => {
        q.setFromUnitVectors(Z, e.dir);
        ball.setMatrixAt(i, m4.compose(e.p, q, one));
        data.setXYZW(i, e.pupil, e.lit, e.seed, 0);
        for (const [o, s] of [
          [up, -1],
          [lo, 1],
        ]) {
          qx.setFromAxisAngle(X, s * e.open * 62 * D);
          q.copy(e.base).multiply(qx);
          o.setMatrixAt(i, m4.compose(e.p, q, one));
        }
      });
      for (const o of [ball, up, lo]) o.instanceMatrix.needsUpdate = true;
      data.needsUpdate = true;
    },
  };
}

/* ---------- the casket ---------- */
// phi: where the wing hangs on the hinge ring. to: the fan its feathers open into. R: its layer; the outermost opens first.
export const WINGS = [
  { name: 'Left wing of the face', phi: 118, to: [100, 143], R: 0.95, a: 98 },
  { name: 'Right wing of the face', phi: 62, to: [80, 37], R: 0.965, a: 98 },
  { name: 'Left wing of the feet', phi: 242, to: [261, 221], R: 0.885, a: 100 },
  { name: 'Right wing of the feet', phi: 298, to: [279, 319], R: 0.9, a: 100 },
  { name: 'Left wing of flight', phi: 180, to: [160, 203], R: 0.82, a: 88 },
  { name: 'Right wing of flight', phi: 0, to: [20, -23], R: 0.835, a: 88 },
];
const NF = 7,
  NUM = ['I', 'II', 'III', 'IV', 'V', 'VI'];
export async function createRelic(scene, { step = 0.024, progress = () => {} } = {}) {
  const rest = () => new Promise((r) => setTimeout(r, 0)),
    root = new THREE.Group();
  scene.add(root);
  const add = (p, g, m) => {
    const o = new THREE.Mesh(attrs(g), m);
    o.castShadow = o.receiveShadow = true;
    p.add(o);
    return o;
  };
  // body: hinge ring, finned bowl, bone ribs behind
  const body = new THREE.Group();
  root.add(body);
  add(
    body,
    turned(
      [
        [0.7, 0.03],
        [0.76, 0.05],
        [0.8, 0.02],
        [0.8, -0.05],
        [0.92, -0.06],
        [0.95, -0.09],
        [0.95, -0.15],
        [0.9, -0.19],
        [0.78, -0.2],
        [0.7, -0.12],
        [0.7, 0.03],
      ],
      120,
      'z',
    ),
    M.metal,
  );
  add(
    body,
    turned(
      [
        [0.955, -0.1],
        [0.985, -0.1],
        [0.985, -0.14],
        [0.955, -0.14],
      ],
      120,
      'z',
    ),
    M.gilt,
  );
  const bowl = [[0.8, -0.18]];
  for (let i = 1; i <= 26; i++) {
    const t = ((i / 26) * PI) / 2,
      r = i % 2 ? 0.8 : 0.74;
    bowl.push([Math.cos(t) * r, -0.18 - Math.sin(t) * r * 0.92]);
  }
  add(body, turned(bowl, 96, 'z'), M.dark);
  add(
    body,
    turned(
      [
        [0.72, -0.02],
        [0.6, -0.3],
        [0.36, -0.42],
        [0, -0.44],
      ],
      72,
      'z',
    ),
    M.dark,
  ); // the seat the coal lies in
  add(
    body,
    merge(
      Array.from({ length: 12 }, (_, i) => {
        const g = blade({ R: 0.84, end: 74 * D, W: 0.13, T: 0.04, ridge: 0.03, root: 0.9 });
        g.scale(1, 1, -1);
        const I = g.index.array;
        for (let k = 0; k < I.length; k += 3) [I[k], I[k + 1]] = [I[k + 1], I[k]];
        g.computeVertexNormals();
        return at(g, 0, 0, -0.18, 0, 0, (i / 12) * TAU);
      }),
    ),
    M.bone,
  );
  add(
    body,
    merge(
      Array.from({ length: 24 }, (_, i) =>
        at(bolt(0.022), Math.cos(((i + 0.5) / 24) * TAU) * 0.87, Math.sin(((i + 0.5) / 24) * TAU) * 0.87, -0.05),
      ),
    ),
    M.metal,
  );
  progress(0.15);
  await rest();
  // the coal, and the tongs that took it from the altar
  const cg = new THREE.IcosahedronGeometry(0.3, 24),
    cp = cg.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const v = V(cp.getX(i), cp.getY(i), cp.getZ(i)),
      d =
        1 +
        0.13 * Math.sin(v.x * 17 + 1) * Math.sin(v.y * 14) * Math.cos(v.z * 15) +
        0.07 * Math.sin(v.x * 41 + v.y * 33) * Math.cos(v.z * 38);
    cp.setXYZ(i, v.x * d, v.y * d, v.z * d);
  }
  cg.computeVertexNormals();
  const coal = add(root, cg, M.coal);
  coal.castShadow = false;
  const fire = new THREE.PointLight('#ffb070', 0, 9, 1.6);
  root.add(fire);
  const claw = () => {
    const c = new THREE.CatmullRomCurve3([
        V(0.1, 0, -0.42),
        V(0.42, 0, -0.34),
        V(0.5, 0, -0.02),
        V(0.36, 0, 0.2),
        V(0.235, 0, 0.23),
      ]),
      g = new THREE.TubeGeometry(c, 40, 0.026, 10);
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const u = Math.floor(i / 11) / 40,
        a = c.getPointAt(u),
        k = lerp(1.35, 0.35, u);
      P.setXYZ(i, a.x + (P.getX(i) - a.x) * k, a.y + (P.getY(i) - a.y) * k * 1.3, a.z + (P.getZ(i) - a.z) * k);
    }
    g.computeVertexNormals();
    return g;
  };
  const claws = Array.from({ length: 6 }, (_, i) => {
    const g = new THREE.Group(),
      h = new THREE.Group();
    g.rotation.z = ((i + 0.5) / 6) * TAU;
    g.add(h);
    body.add(g);
    add(h, claw(), M.metal);
    return h;
  });
  // wings
  const wings = WINGS.map((w, wi) => {
    const f = [];
    const hinge = new THREE.Group();
    hinge.rotation.z = w.phi * D;
    body.add(hinge);
    const len = w.R * 0.86;
    add(
      hinge,
      at(
        turned(
          [
            [0, -len / 2],
            [0.034, -len / 2],
            [0.034, len / 2],
            [0, len / 2],
          ],
          16,
        ),
        w.R - 0.02,
        0,
        -0.03,
      ),
      M.metal,
    );
    for (let k = -2; k <= 2; k++)
      add(
        hinge,
        at(
          turned(
            [
              [0.034, -0.045],
              [0.055, -0.045],
              [0.055, 0.045],
              [0.034, 0.045],
            ],
            20,
          ),
          w.R - 0.02,
          (k * len) / 5,
          -0.03,
        ),
        k % 2 ? M.gilt : M.dark,
      );
    for (let i = 0; i < NF; i++) {
      const k = i / (NF - 1),
        m = add(body, blade({ R: w.R + (i % 2) * 0.012, end: (84 - 2 * (i % 2)) * D, W: 0.118, T: 0.02 }), M.feather);
      m.matrixAutoUpdate = false;
      f.push({ m, k, d: (k - 0.5) * 54 * D, tier: 0, i });
    }
    for (let i = 0; i < 6; i++) {
      const k = i / 5,
        m = add(body, blade({ R: w.R - 0.018, end: 80 * D, W: 0.1, T: 0.016, ridge: 0.012 }), M.feather);
      m.matrixAutoUpdate = false;
      f.push({ m, k, d: (k - 0.5) * 50 * D, tier: 2, i });
    } // pinions, hidden until they slide out
    for (let i = 0; i < 5; i++) {
      const k = i / 4,
        m = add(
          body,
          blade({
            R: w.R + 0.036 + (i % 2) * 0.01,
            end: lerp(34, 46, 1 - Math.abs(k - 0.5) * 2) * D,
            W: 0.155,
            T: 0.03,
            ridge: 0.03,
          }),
          M.feather,
        );
      m.matrixAutoUpdate = false;
      f.push({ m, k, d: (k - 0.5) * 50 * D, tier: 1, i });
    }
    // azimuths run the same way as the fan so feathers never cross
    const dir = Math.sign(w.to[1] - w.to[0]);
    f.forEach((q) => {
      q.d *= dir;
      q.to = lerp(w.to[0], w.to[1], q.k) * D;
    });
    // the seal, a red enamel boss on the middle covert
    const mid = f[NF + 8],
      disc = new THREE.Group();
    disc.matrixAutoUpdate = true;
    mid.m.add(disc);
    const th = 20 * D,
      r = w.R + 0.1;
    disc.position.set(Math.cos(th) * r, 0, Math.sin(th) * r);
    disc.rotation.set(0, PI / 2 - th, 0);
    const spin = new THREE.Group();
    spin.rotation.z = -w.phi * D;
    disc.add(spin);
    add(
      disc,
      turned(
        [
          [0.105, -0.05],
          [0.105, 0.01],
          [0.09, 0.022],
          [0.08, 0.012],
        ],
        48,
        'z',
      ),
      M.gilt,
    );
    const face = attrs(new THREE.CircleGeometry(0.082, 40)),
      mat = dress(
        new THREE.MeshPhysicalMaterial({
          map: canvasTex(256, 256, (c) => {
            c.fillStyle = '#a81c12';
            c.fillRect(0, 0, 256, 256);
            c.strokeStyle = '#f0d9b0';
            c.lineWidth = 5;
            c.beginPath();
            c.arc(128, 128, 104, 0, TAU);
            c.stroke();
            c.fillStyle = '#f7ead0';
            c.font = '118px UnifrakturMaguntia, serif';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.fillText(NUM[wi], 128, 134);
          }),
          roughness: 0.25,
          clearcoat: 1,
          clearcoatRoughness: 0.08,
          emissive: '#ff2a0a',
          emissiveIntensity: 0,
        }),
        'plain',
      );
    face.translate(0, 0, 0.014);
    add(spin, face, mat);
    return { ...w, f, mat, disc, ruffle: 0 };
  });
  progress(0.4);
  await rest();
  const muscle = new Tube(body, M.flesh, 14, 8, 6 * 6);
  // a short tail of neck vertebrae, hanging as if lifted from a body
  const tail = [];
  {
    const G = {};
    for (const [i, p] of ['core', 'side', 'cap'].entries()) {
      const q = mesh(p, VARIANTS.mid, step),
        g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(q.pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(q.nor, 3));
      g.setAttribute('ao', new THREE.BufferAttribute(q.ao, 1));
      g.setIndex(new THREE.BufferAttribute(q.index, 1));
      G[p] = attrs(g);
      progress(0.45 + i * 0.12);
      await rest();
    }
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      root.add(g);
      g.k = 0.37 * (1 - i * 0.085);
      g.scale.setScalar(g.k);
      add(g, G.core, M.metal);
      add(g, G.side, M.bone);
      add(g, G.side, M.bone).scale.x = -1;
      add(g, G.cap, M.bone);
      add(
        g,
        at(
          turned(
            [
              [0, -0.24],
              [0.5, -0.24],
              [0.56, -0.12],
              [0.5, 0],
              [0.56, 0.12],
              [0.5, 0.24],
              [0, 0.24],
            ],
            40,
          ),
          0,
          -0.52,
          -0.56,
        ),
        M.rubber,
      );
      tail.push(g);
    }
  }
  const cords = new Tube(root, M.rubber, 60, 8, 4),
    red = new Tube(root, M.red, 60, 8, 2);
  const outer = wheel(root, { R: 2.98, n: 12, words: ['Sanctus', 'Sanctus', 'Sanctus'], thorn: 0.2 });
  progress(0.9);
  await rest();
  const inner = wheel(root, { R: 2.5, n: 7, words: ['Rota in medio rotae'], r: 0.12, thorn: 0.1 });
  progress(1);

  const A = new THREE.Matrix4(),
    B = new THREE.Matrix4(),
    T1 = new THREE.Matrix4(),
    T2 = new THREE.Matrix4(),
    tmp = V(0, 0, 0),
    inv = new THREE.Matrix4(),
    Zp = V(0, 0, 1),
    ax = V(0, 0, 0);
  function look(w, target, rate, dt, wander, t) {
    inv.copy(w.g.matrixWorld).invert();
    const L = tmp.copy(target).applyMatrix4(inv).clone();
    for (const e of w.eyes) {
      const d = L.clone().sub(e.p).normalize();
      d.x += wander * 0.5 * Math.sin(t * 0.7 + e.seed * 3);
      d.y += wander * 0.5 * Math.cos(t * 0.53 + e.seed * 5);
      const an = Math.acos(cl(d.normalize().z, -1, 1)),
        lim = 36 * D;
      if (an > lim) {
        ax.set(-d.y, d.x, 0).normalize();
        d.copy(Zp).applyAxisAngle(ax, lim);
      }
      e.dir.lerp(d, 1 - Math.exp(-dt * rate)).normalize();
    }
  }
  /** S: time, dt, open[7] 0-1, ruffle[6], strain 0-1, tilt [inner x, inner y, outer x, outer y], spin [outer, inner], gaze Vector3, wander, rate, lids {outer[12], inner[7]}, pupil {outer, inner}, lit {outer, inner} */
  function set(S) {
    const t = S.time,
      seven = S.open[6];
    U.uT.value = t;
    const mean = S.open.slice(0, 6).reduce((a, b) => a + b, 0) / 6;
    U.uHeat.value = mean;
    U.uAwe.value = seven;
    root.position.y = 0.035 * Math.sin(t * 0.7) * (1 - seven);
    const pull = [];
    wings.forEach((w, wi) => {
      const o = S.open[wi],
        pop = ss(0, 0.14, o),
        br = 0.012 * Math.sin(t * 1.1 + wi) * o,
        rf = S.ruffle[wi];
      w.f.forEach((f) => {
        const lag = f.tier ? (0.1 * f.i) / 4 : 0.06 + (0.16 * f.i) / 6,
          e = backOut(ss(0.12 + lag, 0.72 + lag, o)),
          fan = ss(0.3 + lag * 0.6, 0.95, o),
          sl = ss(0.5, 1, o) * [lerp(20, 6, f.k), 0, lerp(46, 22, f.k)][f.tier];
        const shake = S.strain * 0.012 * Math.sin(t * 41 + f.i * 2.1 + wi) * (o < 0.05 ? 1 : 0),
          al =
            e * (w.a + [0, 5, -1][f.tier]) * D +
            br * (1 + f.k) +
            rf * (0.05 + 0.03 * Math.sin(t * 9 - f.i * 0.9)) * (f.tier === 1 ? 0.7 : 1) +
            shake,
          R = w.R;
        A.makeRotationZ(w.phi * D + f.d + (f.to - w.phi * D - f.d) * fan);
        T1.makeTranslation(R + 0.03 * pop, 0, 0);
        T2.makeTranslation(-R, 0, 0);
        f.m.matrix
          .copy(A)
          .multiply(T1)
          .multiply(B.makeRotationY(al))
          .multiply(T2)
          .multiply(B.makeRotationY(-sl * D));
        f.m.matrixWorldNeedsUpdate = true;
      });
      w.disc.position.z = Math.sin(20 * D) * (w.R + 0.1);
      w.mat.emissiveIntensity = ss(0.0, 0.08, o) * (1 - ss(0.1, 0.5, o)) * 2.2 + S.strain * (S.next === wi ? 0.5 : 0);
      w.disc.scale.z = 1;
      for (let s = 0; s < 6; s++) {
        const k = s / 5,
          f = w.f[Math.round(k * 6)],
          az = w.phi * D + (k - 0.5) * 46 * D * Math.sign(w.to[1] - w.to[0]),
          a = [Math.cos(az) * 0.74, Math.sin(az) * 0.74, 0.0],
          b = tmp
            .set(Math.cos(24 * D) * w.R * 0.985, 0, Math.sin(24 * D) * w.R * 0.985)
            .applyMatrix4(f.m.matrix)
            .toArray();
        pull.push([a, b, o]);
      }
    });
    pull.forEach(([a, b, o], c) =>
      muscle.set(
        c,
        (u) => {
          const h = Math.sin(u * PI) * (0.02 + 0.1 * o);
          return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u) + h];
        },
        (u) => 0.012 + 0.024 * Math.sin(cl(u, 0.02, 0.98) * PI) ** 0.8,
      ),
    );
    muscle.done();
    claws.forEach((h, i) => {
      const k = backOut(ss(0.1 + i * 0.03, 0.7 + i * 0.03, seven));
      h.position.set(0.0, 0, -0.06 * k);
      h.rotation.y = 0.5 * k;
    });
    coal.position.set(0, 0, 0.12 + 0.5 * ss(0.35, 1, seven));
    coal.scale.setScalar(1 + 0.22 * ss(0.4, 1, seven));
    coal.rotation.set(t * 0.05, t * 0.13, 0);
    fire.position.copy(coal.position).z += 0.25;
    fire.intensity = (1.4 + 1.1 * mean + 7 * seven) * (0.92 + 0.08 * Math.sin(t * 7) * Math.sin(t * 3.1));
    // tail: a hanging curve with a little sway
    const pt = (u) => {
      const y = -0.86 - u * 1.42;
      return [0.05 * Math.sin(t * 0.6 + u * 3) * u, y, -0.42 + 0.34 * Math.sin(u * 2.2) - 0.1 * u];
    };
    let u = 0.1;
    tail.forEach((g, i) => {
      const p = pt(u),
        q = pt(u + 0.05);
      g.position.set(...p);
      g.rotation.set(
        Math.atan2(q[2] - p[2], -(q[1] - p[1])) * -1,
        0.04 * Math.sin(t * 0.5 + i),
        Math.atan2(q[0] - p[0], p[1] - q[1]),
      );
      u += 0.175 * (1 - i * 0.07);
    });
    for (let c = 0; c < 4; c++)
      cords.set(
        c,
        (v) => {
          const p = pt(v * 1.12 - 0.06),
            s = c % 2 ? 1 : -1;
          return [
            p[0] + s * (0.1 + 0.05 * (c > 1)) * (1 - v * 0.5) + 0.06 * s * v * v * Math.sin(t * 0.8 + c),
            p[1],
            p[2] + 0.1 - 0.05 * (c > 1),
          ];
        },
        () => 0.019 - 0.003 * (c > 1),
      );
    cords.done();
    for (let c = 0; c < 2; c++)
      red.set(
        c,
        (v) => {
          const p = pt(v * 1.2 - 0.06),
            s = c ? 1 : -1;
          return [p[0] + s * 0.19 * (1 - v * 0.5) + 0.1 * s * v * v * v, p[1], p[2] + 0.04 + 0.02 * Math.sin(v * 20)];
        },
        () => 0.009,
      );
    red.done();
    outer.g.quaternion
      .setFromEuler(new THREE.Euler(S.tilt[2], S.tilt[3], 0))
      .multiply(new THREE.Quaternion().setFromAxisAngle(Zp, S.spin[0]));
    inner.g.quaternion
      .setFromEuler(new THREE.Euler(S.tilt[0], S.tilt[1], 0))
      .multiply(new THREE.Quaternion().setFromAxisAngle(Zp, S.spin[1]));
    root.updateMatrixWorld(true);
    look(outer, S.gaze, S.rate, S.dt, S.wander, t);
    look(inner, S.gaze, S.rate, S.dt, S.wander, t);
    for (const [w, k] of [
      [outer, 'outer'],
      [inner, 'inner'],
    ]) {
      w.eyes.forEach((e, i) => {
        e.open = S.lids[k][i];
        e.pupil = S.pupil[k][i];
        e.lit = S.lit[k][i];
      });
      w.commit();
    }
  }
  return {
    root,
    set,
    wings,
    coal,
    outer,
    inner,
    materials: all,
    eye: (w, i, out) => out.copy(w.eyes[i].p).applyMatrix4(w.g.matrixWorld),
    seal: (i, out) => wings[i].disc.getWorldPosition(out),
  };
}
