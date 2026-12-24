/* The ladder: counts on a log scale, built as a cone where one mark is one thing.
   const L = createLadder(scene, LEVELS); L.set({ progress, state, intensity }); L.tick(seconds)
   progress 0..1 runs along the log scale, state is 'standby' | 'reading' | 'locked', intensity 0..1 is how alive it looks.
   Radius grows with the square root of the count and height follows radius, so every step looks alike at its own scale. */
import * as THREE from '../../vendor/three.module.min.js';
const TAU = Math.PI * 2,
  GOLD = Math.PI * (3 - Math.sqrt(5)),
  K = 0.78,
  TWIST = 0.85,
  SIZE = 2.6,
  REACH = 1.12;
export const SLOPE = K;
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
const RED = new THREE.Color('#d8261c').convertSRGBToLinear();
/** Where mark i of a level sits, in the ladder's own units. Small sets stand in a ring, large ones spiral out from the middle. */
export function spot(N, i) {
  if (N < 40) {
    const a = (i / N) * TAU,
      r = Math.sqrt(N) * 0.84;
    return [r * Math.sin(a), r * Math.cos(a), a];
  }
  const r = Math.sqrt(i + 0.5) * 0.985,
    a = i * GOLD;
  return [r * Math.sin(a), r * Math.cos(a), a];
}

const NOISE =
  'float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}';
const hook = (m, U, vHead, vBody, fHead, fBody, key) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + vHead)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vBody);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + fHead);
    for (const [a, b] of fBody) s.fragmentShader = s.fragmentShader.replace(a, a + '\n' + b);
  };
  m.customProgramCacheKey = () => key;
  return m;
};

/* Marks grow in from the middle outwards, lift under the pointer, and carry a slow wave. All of it runs on the graphics card. */
const RISE = 'attribute float aI;uniform float uE,uWave,uT,uR,uPick;uniform vec3 uPt;varying float vHot;';
const RISEB = `float g=clamp(uE*1.6-aI*.6,0.,1.);g=g*g*(3.-2.*g);transformed*=g;vec2 c=vec2(instanceMatrix[3].x,instanceMatrix[3].z);float rr=length(c)/uR,dd=length(c-uPt.xy)/uR;
float near=exp(-dd*dd*70.)*uPt.z,wv=pow(.5+.5*sin(rr*11.-uT*1.7),6.)*uWave;vHot=step(abs(float(gl_InstanceID)-uPick),.5)*uPt.z;
transformed*=1.+near*.35+vHot*.5;transformed.y+=(1.-g)*2.2+(near*.055+vHot*.05+wv*.016)*uR;`;
function marks(L, U, i) {
  const n = L.n,
    r = Math.sqrt(n);
  let g, m;
  if (i === 0) {
    g = new THREE.LatheGeometry(
      Array.from({ length: 41 }, (_, k) => {
        const t = k / 40,
          e = Math.sqrt(Math.max(0, Math.min(1, t / 0.13, (1 - t) / 0.1) * (2 - Math.min(1, t / 0.13, (1 - t) / 0.1))));
        return new THREE.Vector2(
          e * (0.145 + 0.15 * Math.exp(-(((t - 0.1) / 0.15) ** 2)) + 0.12 * Math.exp(-(((t - 0.92) / 0.12) ** 2))),
          (t - 0.5) * 1.35,
        );
      }),
      28,
    );
    g.scale(1.12, 1, 0.9);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.3, 0);
    m = new THREE.MeshPhysicalMaterial({ color: '#e4dfd6', roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  } else if (i === 1) {
    g = new THREE.CylinderGeometry(0.27, 0.33, 0.46, 6);
    g.translate(0, 0.24, 0);
    m = new THREE.MeshStandardMaterial({ color: '#8f9296', metalness: 0.95, roughness: 0.3, flatShading: true });
  } else if (i === 2) {
    g = new THREE.BoxGeometry(1, 1.3, 0.1);
    g.translate(0, 0.7, 0);
    m = new THREE.MeshStandardMaterial({ color: '#f1eee7', roughness: 0.62 });
  } else if (i === 3) {
    g = new THREE.CapsuleGeometry(0.36, 0.9, 2, 6);
    g.translate(0, 0.85, 0);
    m = new THREE.MeshStandardMaterial({ color: '#2b2a29', roughness: 0.42, metalness: 0.2 });
  } else {
    g = new THREE.OctahedronGeometry(0.62, 0);
    g.translate(0, 0.6, 0);
    m = new THREE.MeshStandardMaterial({ color: '#3a3836', roughness: 0.6 });
  }
  const a = new Float32Array(n),
    mesh = new THREE.InstancedMesh(g, m, n),
    M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    Y = new THREE.Vector3(0, 1, 0),
    one = new THREE.Vector3(1, 1, 1),
    p = new THREE.Vector3();
  for (let k = 0; k < n; k++) {
    const [x, z, t] = spot(n, k);
    a[k] = n < 40 ? k / n : k / n;
    q.setFromAxisAngle(Y, t + (i === 2 ? 0.5 : 0));
    M.compose(p.set(x, -K * r, z), q, one);
    mesh.setMatrixAt(k, M);
  }
  g.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 1));
  hook(
    m,
    U,
    RISE,
    RISEB,
    'uniform vec3 uRed;varying float vHot;',
    [
      ['#include <color_fragment>', 'diffuseColor.rgb=mix(diffuseColor.rgb,uRed,clamp(vHot,0.,1.));'],
      ['#include <emissivemap_fragment>', 'totalEmissiveRadiance+=uRed*vHot*.7;'],
    ],
    'mark',
  );
  mesh.customDepthMaterial = hook(
    new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }),
    U,
    RISE,
    RISEB,
    'varying float vHot;',
    [],
    'markd',
  );
  mesh.castShadow = i < 4;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

/* Bone: ribs that wind down the cone as logarithmic spirals, thickening at each rung like joints. */
function rib(j, r0, r1, joints) {
  const S = 620,
    Q = 12,
    pos = [],
    idx = [],
    c = [],
    t0 = Math.log(r0),
    t1 = Math.log(r1),
    at = (t) => {
      const r = Math.exp(t) * 1.035,
        a = (j / 8) * TAU + TWIST * t;
      return new THREE.Vector3(r * Math.sin(a), -K * Math.exp(t), r * Math.cos(a));
    },
    T = new THREE.Vector3(),
    U = new THREE.Vector3(),
    W = new THREE.Vector3();
  for (let i = 0; i <= S; i++) {
    const t = lerp(t0, t1, i / S),
      p = at(t),
      r = Math.exp(t);
    T.copy(at(t + 0.002))
      .sub(at(t - 0.002))
      .normalize();
    U.set(p.x, r * 0.9, p.z).normalize();
    W.crossVectors(T, U).normalize();
    U.crossVectors(W, T);
    const seg = ((t / 0.46 + 0.5) % 1) - 0.5;
    let w =
      0.0165 + 0.0095 * Math.exp(-((seg / 0.13) ** 2)) - 0.003 * Math.exp(-(((Math.abs(seg) - 0.012) / 0.02) ** 2));
    for (const q of joints) w += 0.017 * Math.exp(-(((t - q) / 0.06) ** 2));
    const end = Math.min(1, i / 8, (S - i) / 8);
    for (let k = 0; k <= Q; k++) {
      const b = (k / Q) * TAU,
        cu = Math.cos(b),
        su = Math.sin(b),
        e = Math.sqrt(end);
      c.push(r);
      pos.push(
        p.x + (U.x * cu * 1.5 + W.x * su) * w * r * e,
        p.y + (U.y * cu * 1.5 + W.y * su) * w * r * e,
        p.z + (U.z * cu * 1.5 + W.z * su) * w * r * e,
      );
    }
  }
  for (let i = 0; i < S; i++)
    for (let k = 0; k < Q; k++) {
      const a = i * (Q + 1) + k,
        b = a + Q + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aR', new THREE.Float32BufferAttribute(c, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const CUT = [['#include <clipping_planes_fragment>', 'if(vR>uLim)discard;']];
const BONE = `float t=log(vR);vec3 q=vP/vR;float mo=n3(q*22.+t*5.)*.6+n3(q*70.)*.4;diffuseColor.rgb*=mix(vec3(.86,.82,.75),vec3(1.03,1.02,1.),mo);diffuseColor.rgb=mix(diffuseColor.rgb,uRed,smoothstep(.012,.004,abs(log(vR/uLim)+.02))*.9);`;

export function createLadder(scene, LEVELS) {
  const root = new THREE.Group(),
    lo = Math.log(LEVELS[0].n),
    hi = Math.log(LEVELS.at(-1).n),
    at = LEVELS.map((l) => (Math.log(l.n) - lo) / (hi - lo));
  scene.add(root);
  const G = { uT: { value: 0 }, uWave: { value: 0 }, uRed: { value: RED }, uLim: { value: 1 } };
  const lv = LEVELS.map((l, i) => {
    const U = {
        ...G,
        uE: { value: 0 },
        uR: { value: Math.sqrt(l.n) },
        uPick: { value: -1 },
        uPt: { value: new THREE.Vector3() },
      },
      m = marks(l, U, i);
    root.add(m);
    return { U, m, r: Math.sqrt(l.n), n: l.n };
  });
  const joints = lv.map((l) => Math.log(l.r)),
    bone = hook(
      new THREE.MeshPhysicalMaterial({ color: '#e4dfd6', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.28 }),
      G,
      'attribute float aR;varying float vR;varying vec3 vP;',
      'vR=aR;vP=position;',
      'varying float vR;varying vec3 vP;uniform float uLim;uniform vec3 uRed;' + NOISE,
      [...CUT, ['#include <color_fragment>', BONE]],
      'bone',
    );
  const boneD = hook(
    new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }),
    G,
    'attribute float aR;varying float vR;',
    'vR=aR;',
    'varying float vR;uniform float uLim;',
    CUT,
    'boned',
  );
  for (let j = 0; j < 8; j++) {
    const m = new THREE.Mesh(rib(j, 1.2, 352, joints), bone);
    m.customDepthMaterial = boneD;
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    root.add(m);
  }
  // rungs: a ring for every line on a log scale, heavier at the powers of ten
  const steel = new THREE.MeshStandardMaterial({ color: '#77797c', metalness: 0.95, roughness: 0.3 }),
    dark = new THREE.MeshStandardMaterial({ color: '#232221', metalness: 0.4, roughness: 0.5 }),
    rings = [];
  const ring = (n, w, mat) => {
    const r = Math.sqrt(n),
      m = new THREE.Mesh(new THREE.TorusGeometry(r * 1.03, w * r, 8, 160).rotateX(Math.PI / 2), mat);
    m.position.y = -K * r;
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    rings.push({ m, r });
    return m;
  };
  for (let e = 0; e < 5; e++)
    for (let k = 1; k < 10; k++)
      if (k * 10 ** e >= 2) ring(k * 10 ** e, k === 1 ? 0.0075 : 0.0028, k === 1 ? steel : dark);
  ring(1e5, 0.0075, steel);
  lv.forEach((l) => {
    l.mat = new THREE.MeshPhysicalMaterial({
      color: '#e4dfd6',
      roughness: 0.4,
      clearcoat: 0.5,
      emissive: RED,
      emissiveIntensity: 0,
    });
    l.ring = ring(l.n, 0.0135, l.mat);
    l.base = l.mat.color.clone();
  });
  const S = { progress: 0, state: 'standby', intensity: 0 };
  let heat = 0,
    wave = 0;
  const api = {
    root,
    levels: lv,
    at,
    floorY: -K * SIZE * 0.3,
    /** The count under the index at this progress, and the nearest level. */
    count: (p = S.progress) => Math.exp(lerp(lo, hi, p)),
    nearest: (p = S.progress) => at.reduce((b, v, i) => (Math.abs(v - p) < Math.abs(at[b] - p) ? i : b), 0),
    set(o) {
      Object.assign(S, o);
      const R = Math.sqrt(api.count()),
        k = SIZE / R;
      root.scale.setScalar(k);
      root.position.y = K * SIZE;
      root.rotation.y = -TWIST * Math.log(R) + 0.25;
      G.uLim.value = R * REACH;
      lv.forEach((l, i) => {
        const gap = i ? at[i] - at[i - 1] : 0.1;
        l.U.uE.value = i ? ss(at[i] - gap * 0.5, at[i] - gap * 0.04, S.progress) : 1;
        l.m.visible = l.U.uE.value > 0;
        const f = 1 - cl(Math.abs(S.progress - at[i]) / 0.02);
        l.on = f;
      });
      for (const q of rings) q.m.visible = q.r < R * REACH && q.r > R * 0.012;
      return api;
    },
    /** Point at a mark: level, position in ladder units, index. Null lets go. */
    point(i, x, z, k) {
      lv.forEach((l, j) => {
        l.want = j === i ? 1 : 0;
        if (j === i) {
          const u = l.U.uPt.value;
          if (u.z < 0.02) {
            u.x = x;
            u.y = z;
          }
          l.px = x;
          l.pz = z;
          l.U.uPick.value = k;
        }
      });
      return api;
    },
    tick(t, still) {
      const e = still ? 1 : 0.16;
      G.uT.value = still ? 0 : t;
      wave += ((S.state === 'standby' ? 0 : S.intensity) - wave) * e;
      G.uWave.value = still ? 0 : wave;
      heat += ((S.state === 'locked' ? 1 : 0) - heat) * e;
      for (const l of lv) {
        const u = l.U.uPt.value;
        u.z += ((l.want || 0) - u.z) * e;
        if (l.want) {
          u.x += (l.px - u.x) * e * 1.4;
          u.y += (l.pz - u.y) * e * 1.4;
        }
        const h = heat * l.on;
        l.mat.color.copy(l.base).lerp(RED, h);
        l.mat.emissiveIntensity = h * (0.25 + 0.45 * S.intensity);
      }
    },
  };
  return api.set({});
}
