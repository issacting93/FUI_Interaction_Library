/* Geometry and materials for the Forge gimbal. Units: 1 = 100 px of the Forge drawings. */
import { textArc } from '../../gen/stroke-font.js';
import * as T from '../../vendor/three.module.min.js';
export const PI = Math.PI,
  TAU = PI * 2,
  D = PI / 180;
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
export const P2 = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const V2 = (p) => new T.Vector2(p[0], p[1]);

/* ---------- solids ---------- */
export function extr(P, z0, z1, b = 0.02, holes = [], seg = 64) {
  const s = Array.isArray(P) ? new T.Shape(P.map(V2)) : P;
  for (const h of holes) s.holes.push(Array.isArray(h) ? new T.Path(h.map(V2)) : h);
  const g = new T.ExtrudeGeometry(s, {
    depth: z1 - z0 - 2 * b,
    bevelEnabled: b > 0,
    bevelSize: b,
    bevelThickness: b,
    bevelOffset: -b,
    bevelSegments: 1,
    curveSegments: seg,
  });
  g.translate(0, 0, z0 + b);
  return g;
}
export const circ = (r, n = 96) => Array.from({ length: n }, (_, i) => P2(r, (i / n) * TAU));
/** A ring with chamfered rims, revolved so it has no slivers: flat faces, smooth round the axis. */
export function annulus(ri, ro, z0, z1, b = 0.02, n = 144) {
  const Q = [
      [ri, z0 + b],
      [ri + b, z0],
      [ro - b, z0],
      [ro, z0 + b],
      [ro, z1 - b],
      [ro - b, z1],
      [ri + b, z1],
      [ri, z1 - b],
    ],
    pos = [],
    nor = [];
  Q.forEach((p, i) => {
    const q = Q[(i + 1) % 8],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
      nr = (q[1] - p[1]) / l,
      nz = (p[0] - q[0]) / l;
    for (let k = 0; k < n; k++) {
      const t = (k / n) * TAU,
        u = ((k + 1) / n) * TAU;
      for (const [c, a] of [
        [p, t],
        [p, u],
        [q, u],
        [p, t],
        [q, u],
        [q, t],
      ]) {
        pos.push(c[0] * Math.cos(a), c[0] * Math.sin(a), c[1]);
        nor.push(nr * Math.cos(a), nr * Math.sin(a), nz);
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  return g;
}
/** Feature lines. With max, longer lines are dropped: they are cap triangles, not edges, on wheels cut from many short sides. */
export function lines(g, max) {
  const e = new T.EdgesGeometry(g, 32);
  if (!max) return e;
  const a = e.attributes.position.array,
    o = [];
  for (let i = 0; i < a.length; i += 6)
    if (Math.hypot(a[i] - a[i + 3], a[i + 1] - a[i + 4], a[i + 2] - a[i + 5]) < max) o.push(...a.subarray(i, i + 6));
  const q = new T.BufferGeometry();
  q.setAttribute('position', new T.Float32BufferAttribute(o, 3));
  return q;
}
/** A slice of an annulus. */
export const sector = (ri, ro, a0, a1, z0, z1, b = 0.02, n = 20) =>
  extr(
    [
      ...Array.from({ length: n + 1 }, (_, i) => P2(ro, lerp(a0, a1, i / n))),
      ...Array.from({ length: n + 1 }, (_, i) => P2(ri, lerp(a1, a0, i / n))),
    ],
    z0,
    z1,
    b,
  );
export function cyl(r, z0, z1, x = 0, y = 0, n = 24, r2 = r) {
  const g = new T.CylinderGeometry(r2, r, z1 - z0, n);
  g.rotateX(PI / 2);
  g.translate(x, y, (z0 + z1) / 2);
  return g;
}
export function rod(r, x0, x1, y = 0, z = 0, n = 24) {
  const g = new T.CylinderGeometry(r, r, x1 - x0, n);
  g.rotateZ(-PI / 2);
  g.translate((x0 + x1) / 2, y, z);
  return g;
}
export function box(x0, x1, y0, y1, z0, z1, c = 0.04, b = 0.015) {
  return extr(
    [
      [x0 + c, y0],
      [x1 - c, y0],
      [x1, y0 + c],
      [x1, y1 - c],
      [x1 - c, y1],
      [x0 + c, y1],
      [x0, y1 - c],
      [x0, y0 + c],
    ],
    z0,
    z1,
    b,
  );
}
export const turn = (g, a) => (g.rotateZ(a), g);
export const lathe = (P, n = 144) => {
  const g = new T.LatheGeometry(P.map(V2), n);
  g.rotateX(PI / 2);
  return g;
};
export const tube = (pts, r) => {
  const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
  return [new T.TubeGeometry(c, 40, r, 12), c];
};

/** Gear outline, tooth 0 centred on angle 0. The module is shared by meshing wheels, as in the library's gear.js. */
export function teeth(n, r, inside = false) {
  const m = (2 * r) / n,
    p = TAU / n,
    q = inside ? -1 : 1,
    root = r - q * m * 1.05,
    tip = r + q * m * 0.85,
    o = [];
  for (let i = 0; i < n; i++) {
    const a = i * p;
    for (const [f, k] of [
      [-0.3, root],
      [-0.15, tip],
      [0.15, tip],
      [0.3, root],
    ])
      o.push(P2(k, a + f * p));
  }
  return o;
}
/** Flat bar along a polyline: engraved strokes. */
export function stroke(P, w, z0, z1) {
  const pos = [],
    q = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < P.length - 1; i++) {
    let [x0, y0] = P[i],
      [x1, y1] = P[i + 1];
    const l = Math.hypot(x1 - x0, y1 - y0);
    if (l < 1e-5) continue;
    const ux = (((x1 - x0) / l) * w) / 2,
      uy = (((y1 - y0) / l) * w) / 2;
    x0 -= ux;
    y0 -= uy;
    x1 += ux;
    y1 += uy;
    const A = [x0 - uy, y0 + ux],
      B = [x1 - uy, y1 + ux],
      C = [x1 + uy, y1 - ux],
      E = [x0 + uy, y0 - ux];
    q([...A, z1], [...E, z1], [...C, z1], [...B, z1]);
    q([...A, z0], [...A, z1], [...B, z1], [...B, z0]);
    q([...E, z0], [...C, z0], [...C, z1], [...E, z1]);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
/** Text around a circle in the library's stroke font, centred on a clock angle (0 at the top, clockwise). */
export function engrave(text, r, clock, size, w, z) {
  const px = size * 100,
    probe = textArc(text, { r: r * 100, from: 0, size: px }),
    pts = (d) =>
      d
        .split('M')
        .filter(Boolean)
        .map((s) =>
          s.split('L').map((q) => {
            const n = q.match(/-?[\d.]+/g).map(Number);
            return [n[0] / 100, -n[1] / 100];
          }),
        );
  const all = pts(probe)
      .flat()
      .map((p) => Math.atan2(p[0], p[1])),
    mid = (Math.min(...all) + Math.max(...all)) / 2;
  return pts(textArc(text, { r: r * 100, from: clock - mid / D, size: px })).map((P) => stroke(P, w, z, z + 0.012));
}

/* ---------- a body: geometry that moves together, merged by role ---------- */
export const bodies = [];
export class Body {
  constructor(parent) {
    this.g = new T.Group();
    this.b = {};
    parent.add(this.g);
    bodies.push(this);
  }
  add(role, ...gs) {
    for (let g of gs.flat()) {
      if (g.index) g = g.toNonIndexed();
      (this.b[role] ??= []).push(g);
    }
    return this;
  }
  bake() {
    this.m = {};
    for (const role in this.b) {
      const L = this.b[role],
        n = L.reduce((s, g) => s + g.attributes.position.count, 0),
        g = new T.BufferGeometry();
      for (const k of ['position', 'normal']) {
        const a = new Float32Array(n * 3);
        let o = 0;
        for (const q of L) {
          a.set(q.attributes[k].array, o);
          o += q.attributes[k].array.length;
        }
        g.setAttribute(k, new T.BufferAttribute(a, 3));
      }
      const h = new T.Mesh(g);
      h.userData.role = role;
      h.castShadow = h.receiveShadow = true;
      this.g.add(h);
      this.m[role] = h;
    }
    this.b = null;
  }
}

/* ---------- materials ---------- */
export const U = { coreInv: { value: new T.Matrix4() }, deep: { value: 1 } };
/** Metal with turned brush marks, worn edges, a little grime, and light that dies away down the tunnel. */
export function metal(
  color,
  metalness,
  roughness,
  { brush = 0.5, wear = 0.5, grime = 1, tunnel = 1, arc = null, ...o } = {},
) {
  const m = new T.MeshStandardMaterial({ color, metalness, roughness, ...o });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uCore: U.coreInv,
      uDeep: U.deep,
      uBrush: { value: brush },
      uWear: { value: wear },
      uGrime: { value: grime },
      uTun: { value: tunnel },
      uArc: { value: new T.Vector3(...(arc || [0, 0, 0])) },
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 uCore;varying vec3 vP,vN0;varying float vZ;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvP=position;vN0=normal;vZ=(uCore*modelMatrix*vec4(position,1.)).z;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uDeep,uBrush,uWear,uGrime,uTun;uniform vec3 uArc;varying vec3 vP,vN0;varying float vZ;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
float rr=length(vP.xy),an=atan(abs(vP.y),vP.x);float br=n2(vec2(rr*70.,an*rr*1.6))*.6+n2(vec2(rr*170.,an*rr*3.))*.4;br=mix(.5,br,1.-smoothstep(.004,.02,fwidth(rr)));
float grime=n2(vP.xy*1.7+3.)*.6+n2(vP.xy*6.+vP.z*4.)*.4;
roughnessFactor=clamp(roughnessFactor+(br-.5)*.34*uBrush+(grime-.5)*.22*uGrime,.05,1.);
diffuseColor.rgb*=1.+(br-.5)*.28*uBrush-(1.-smoothstep(.25,.6,grime))*.22*uGrime;
float edge=smoothstep(.3,.5,abs(vN0.z))*(1.-smoothstep(.85,.97,abs(vN0.z)))*uWear*smoothstep(.32,.62,n2(vP.xy*9.+vP.z*7.)*.7+n2(vP.xy*38.)*.3);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.77,.74),edge*.75);
// shutter blades: bright along the leading edge, falling into the shadow of the blade that covers them
if(uArc.z>0.){float k=length(vP.xy-uArc.xy)-uArc.z;diffuseColor.rgb*=mix(1.15,.12,smoothstep(.02,.95,k));}`,
      )
      .replace(
        '#include <opaque_fragment>',
        'outgoingLight*=mix(1.,mix(.3,1.,smoothstep(-2.3,-.2,vZ)),uDeep*uTun);\n#include <opaque_fragment>',
      );
  };
  return m;
}
