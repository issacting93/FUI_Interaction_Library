/* Materials, and the small machined and soft parts. Bone, steel, rubber and muscle match the Spine piece, so the two sit together. */
import * as THREE from '../../vendor/three.module.min.js';
export const PI = Math.PI,
  TAU = PI * 2,
  cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const G = { time: { value: 0 }, live: { value: 0 }, hot: { value: new THREE.Color(1, 0.1, 0.02) } };
export const NOISE = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
/** Adds baked occlusion, a per-copy glow (attribute aLit) and surface detail to a standard material. */
export function dress(m, { detail = '', key = 'plain', uv = false, lit = false } = {}) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uT: G.time, uLive: G.live, uHot: G.hot });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute float ao;varying float vAo;varying vec3 vP,vO;${uv ? 'attribute vec2 uvf;varying vec2 vF;' : ''}${lit ? 'attribute float aLit;varying float vLit;' : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvAo=ao;vP=position;vO=normal;${uv ? 'vF=uvf;' : ''}${lit ? 'vLit=aLit;' : ''}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying float vAo;varying vec3 vP,vO;uniform float uT,uLive;uniform vec3 uHot;${uv ? 'varying vec2 vF;' : ''}${lit ? 'varying float vLit;' : ''}\n${NOISE}`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat aoB=vAo;' + detail)
      .replace(
        '#include <aomap_fragment>',
        'reflectedLight.indirectDiffuse*=aoB;reflectedLight.directDiffuse*=mix(.55,1.,aoB);reflectedLight.indirectSpecular*=mix(aoB*aoB,1.,.12);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n' + (lit ? 'totalEmissiveRadiance+=uHot*vLit;' : ''),
      );
  };
  m.customProgramCacheKey = () => key + uv + lit;
  return m;
}
const BONE = `
float mott=n3(vP*7.)*.6+n3(vP*23.)*.4,pore=smoothstep(.74,.9,n3(vP*95.))*(1.-smoothstep(.004,.014,fwidth(vP.x)+fwidth(vP.y)+fwidth(vP.z)));
diffuseColor.rgb*=mix(vec3(.93,.905,.86),vec3(1.02,1.01,1.),mott);diffuseColor.rgb*=1.-pore*.16;
float dirt=smoothstep(.95,.35,vAo);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.55,.45),dirt*.75);
float crz=abs(n3(vP*6.+3.)-.5);diffuseColor.rgb*=1.-.13*smoothstep(.012,.0,crz)*step(.45,mott);
roughnessFactor=clamp(roughnessFactor+(mott-.5)*.22+pore*.3+dirt*.25,.12,1.);`;
const SEAM = `vec3 gp=vP+vec3(0.,.02*sin(vP.x*9.),0.);float g1=abs(gp.z-.02-.35*gp.y-.12*sin(vP.x*4.)),fw=fwidth(vP.z)+fwidth(vP.x);diffuseColor.rgb*=1.-.6*smoothstep(.0065+fw*.6,.002,g1)*step(.2,abs(vP.x))*step(abs(vP.x),.72);`;
const METAL = `float br=n3(vec3(vP.x*4.,vP.y*130.,vP.z*4.)),gr=n3(vP*8.);diffuseColor.rgb*=.78+.4*br;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.12,.07),smoothstep(.62,.85,gr)*.35*(1.-vAo*.6));roughnessFactor=clamp(roughnessFactor+(br-.5)*.25+(gr-.5)*.2,.14,1.);`;
const bone = (detail, key, o = {}) =>
  dress(
    new THREE.MeshPhysicalMaterial({
      color: '#e4dfd6',
      roughness: 0.42,
      clearcoat: 0.55,
      clearcoatRoughness: 0.24,
      sheen: 0.25,
      sheenColor: new THREE.Color('#ffcfa8'),
      sheenRoughness: 0.6,
      side: THREE.DoubleSide,
      ...o,
    }),
    { detail, key },
  );
export const mat = {
  bone: bone(BONE, 'bone'),
  shell: bone(BONE + SEAM, 'shell'),
  metal: dress(new THREE.MeshStandardMaterial({ color: '#a9abae', roughness: 0.4, metalness: 0.95 }), {
    detail: METAL,
    key: 'metal',
  }),
  dark: dress(new THREE.MeshStandardMaterial({ color: '#4b4d50', roughness: 0.42, metalness: 0.9 }), {
    detail: METAL,
    key: 'metal',
  }),
  steel: dress(new THREE.MeshStandardMaterial({ color: '#c9cac8', roughness: 0.2, metalness: 1 }), {
    detail: METAL,
    key: 'metal',
  }),
  rubber: dress(
    new THREE.MeshPhysicalMaterial({ color: '#1b1b1d', roughness: 0.52, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
  ),
  red: dress(new THREE.MeshPhysicalMaterial({ color: '#c2280f', roughness: 0.35, clearcoat: 0.6 })),
  lamp: dress(new THREE.MeshStandardMaterial({ color: '#2a0d06', roughness: 0.3 }), { key: 'lamp', lit: true }),
  flesh: dress(
    new THREE.MeshPhysicalMaterial({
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
      uv: true,
      detail:
        'float st=n3(vec3(vF.x*4.,vF.y*26.,1.))*.6+n3(vec3(vF.x*9.,vF.y*60.,4.))*.4;diffuseColor.rgb*=.45+1.*st;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.69,.61),smoothstep(.24,.5,abs(vF.x-.5))*(.7+.3*st));roughnessFactor+=.2*(st-.5);',
    },
  ),
  cord: dress(
    new THREE.MeshPhysicalMaterial({ color: '#cfc7ba', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 }),
    {
      key: 'cord',
      uv: true,
      detail:
        'float w=fract(vF.x*2.6-uT*.55+floor(vF.y/1.37)*.29),pu=smoothstep(.8,1.,w)*step(w,.999)*uLive;diffuseColor.rgb*=1.-.93*pu;',
    },
  ),
};
{
  const b = mat.cord.onBeforeCompile;
  mat.cord.onBeforeCompile = (s) => {
    b(s);
    s.fragmentShader = s.fragmentShader
      .replace('#include <aomap_fragment>', '')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uHot*(.05*uLive+1.5*pu);',
      );
  };
}

/* ---------- geometry helpers ---------- */
export const withAO = (g, a = 1) => {
  g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(a), 1));
  return g;
};
export const fromNet = (m) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3));
  g.setAttribute('ao', new THREE.BufferAttribute(m.ao, 1));
  g.setIndex(new THREE.BufferAttribute(m.index, 1));
  return g;
};
export const mirrored = (s) => {
  const g = new THREE.BufferGeometry(),
    P = s.attributes.position.array.slice(),
    Q = s.attributes.normal.array.slice(),
    I = s.index.array.slice();
  for (let i = 0; i < P.length; i += 3) {
    P[i] *= -1;
    Q[i] *= -1;
  }
  for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Q, 3));
  g.setAttribute('ao', s.attributes.ao);
  g.setIndex(new THREE.BufferAttribute(I, 1));
  return g;
};
export const lathe = (pts, n = 48, axis = 'y') => {
  const g = new THREE.LatheGeometry(
    pts.map((p) => new THREE.Vector2(p[0], p[1])),
    n,
  );
  if (axis === 'z') g.rotateX(PI / 2);
  if (axis === 'x') g.rotateZ(-PI / 2);
  return withAO(g);
};
export function merge(L) {
  let nv = 0,
    ni = 0;
  for (const g of L) {
    nv += g.attributes.position.count;
    ni += g.index.count;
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
    for (let i = 0; i < g.index.count; i++) I[q++] = g.index.getX(i) + o;
    o += c;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('ao', new THREE.BufferAttribute(a, 1));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  return g;
}
/** Lathe profile with hard corners. */
export const turned = (pts, n = 48, axis = 'y') => merge(pts.slice(1).map((p, i) => lathe([pts[i], p], n, axis)));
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
export const bolt = (r) =>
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
/** Soft tubes whose ends move. pts(u) gives a point, rad(u) the radius. */
export class Tube {
  constructor(parent, m, n, s, count = 1) {
    this.n = n;
    this.s = s;
    const g = (this.g = new THREE.BufferGeometry()),
      I = [],
      V = (this.V = (n + 1) * (s + 1));
    for (let c = 0; c < count; c++)
      for (let i = 0; i < n; i++)
        for (let j = 0; j < s; j++) {
          const a = c * V + i * (s + 1) + j,
            b = a + s + 1;
          I.push(a, a + 1, b, b, a + 1, b + 1);
        }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * count * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(V * count * 3), 3));
    withAO(g);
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
    parent.add(this.mesh);
  }
  set(c, pts, rad, flat = 1) {
    const { n, s, V } = this,
      P = this.g.attributes.position.array,
      Q = this.g.attributes.normal.array,
      q = [];
    for (let i = 0; i <= n; i++) q.push(pts(i / n));
    let o = c * V * 3,
      rx = 0.31,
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
        const an = (j / s) * TAU,
          ca = Math.cos(an),
          sa = Math.sin(an) * flat,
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
export const catmull = (K) => {
  const c = new THREE.CatmullRomCurve3(
      K.map((k) => v3(...k)),
      false,
      'centripetal',
    ),
    o = v3(0, 0, 0);
  return (u) => {
    c.getPoint(cl(u), o);
    return [o.x, o.y, o.z];
  };
};
