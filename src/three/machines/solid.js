// From closed drawings to solids: a slab with a chamfered edge that lies on a curved surface, and lofted tubes.
// Space: x across, y up, z from nose to tail. A drawing's (x, y) in kit units becomes (x, z).
import * as THREE from '../../vendor/three.module.min.js';
import { toCreasedNormals } from '../koi/creased.js';
export const CZ = 0;
export const toXZ = (flat, mirror = 1) => {
  const r = [];
  for (let i = 0; i < flat.length; i += 2) r.push([(flat[i] / 1000) * mirror, flat[i + 1] / 1000 - CZ]);
  return r;
};

// round a traced outline's small corners and keep its real points (a turn sharper than `keep` radians)
const thin = (P, tol) => {
  if (P.length < 3) return P;
  const a = P[0],
    b = P[P.length - 1],
    L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
  let m = 0,
    k = 0;
  for (let i = 1; i < P.length - 1; i++) {
    const d = Math.abs((b[0] - a[0]) * (P[i][1] - a[1]) - (b[1] - a[1]) * (P[i][0] - a[0])) / L;
    if (d > m) {
      m = d;
      k = i;
    }
  }
  return m <= tol ? [a, b] : [...thin(P.slice(0, k + 1), tol).slice(0, -1), ...thin(P.slice(k), tol)];
};
export function soften(poly, times = 3, keep = 1.25) {
  if (poly.length > 30) {
    let far = 0,
      m = 0;
    poly.forEach((p, i) => {
      const d = Math.hypot(p[0] - poly[0][0], p[1] - poly[0][1]);
      if (d > m) {
        m = d;
        far = i;
      }
    });
    poly = [
      ...thin(poly.slice(0, far + 1), 0.011).slice(0, -1),
      ...thin([...poly.slice(far), poly[0]], 0.011).slice(0, -1),
    ];
  } // drop the tracing's jitter first
  for (let t = 0; t < times; t++) {
    const out = [],
      n = poly.length;
    for (let i = 0; i < n; i++) {
      const a = poly[(i + n - 1) % n],
        b = poly[i],
        c = poly[(i + 1) % n],
        u = Math.atan2(b[1] - a[1], b[0] - a[0]),
        v = Math.atan2(c[1] - b[1], c[0] - b[0]);
      let w = Math.abs(v - u);
      if (w > Math.PI) w = 2 * Math.PI - w;
      if (w > keep) out.push(b);
      else
        out.push(
          [b[0] + (a[0] - b[0]) * 0.25, b[1] + (a[1] - b[1]) * 0.25],
          [b[0] + (c[0] - b[0]) * 0.25, b[1] + (c[1] - b[1]) * 0.25],
        );
    }
    poly = out;
  }
  return poly;
}
export function resample(poly, step) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-5) continue;
    const n = Math.max(1, Math.round(L / step));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}
export const inside = (p, loops) => {
  let c = false;
  for (const L of loops)
    for (let i = 0, j = L.length - 1; i < L.length; j = i++)
      if (
        L[i][1] > p[1] !== L[j][1] > p[1] &&
        p[0] < ((L[j][0] - L[i][0]) * (p[1] - L[i][1])) / (L[j][1] - L[i][1]) + L[i][0]
      )
        c = !c;
  return c;
};
export function edgeDist(p, loops) {
  let m = 1e9;
  for (const L of loops)
    for (let i = 0, j = L.length - 1; i < L.length; j = i++) {
      const ax = L[j][0],
        ay = L[j][1],
        dx = L[i][0] - ax,
        dy = L[i][1] - ay,
        q = dx * dx + dy * dy || 1e-9;
      let t = ((p[0] - ax) * dx + (p[1] - ay) * dy) / q;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = p[0] - ax - t * dx,
        ey = p[1] - ay - t * dy,
        e = ex * ex + ey * ey;
      if (e < m) m = e;
    }
  return Math.sqrt(m);
}
const area = (L) => {
  let a = 0;
  for (let i = 0, j = L.length - 1; i < L.length; j = i++) a += L[j][0] * L[i][1] - L[i][0] * L[j][1];
  return a / 2;
};

// a flat mesh of a region: its rim, rings set in from the rim, and a grid. Returns points, their distance to the rim, triangles, rim loops
export function mesh(loops, { step = 0.02, rings = [0.02], grid = 0.06 }) {
  loops = loops.map((L) => resample(L, step)).filter((L) => L.length > 2);
  const pts = [],
    d = [],
    rim = [];
  for (const L of loops) {
    const r = [];
    for (const p of L) {
      r.push(pts.length);
      pts.push(p);
      d.push(0);
    }
    rim.push(r);
  }
  for (const c of rings)
    for (const L of loops)
      for (let i = 0; i < L.length; i++) {
        const a = L[(i + L.length - 1) % L.length],
          b = L[(i + 1) % L.length];
        let nx = -(b[1] - a[1]),
          ny = b[0] - a[0];
        const q = Math.hypot(nx, ny) || 1;
        nx /= q;
        ny /= q;
        for (const s of [1, -1]) {
          const p = [L[i][0] + nx * c * s, L[i][1] + ny * c * s];
          if (!inside(p, loops)) continue;
          const e = edgeDist(p, loops);
          if (e > c * 0.93) {
            pts.push(p);
            d.push(e);
          }
        }
      }
  const last = rings.length ? rings[rings.length - 1] : 0;
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  for (const L of loops)
    for (const p of L) {
      x0 = Math.min(x0, p[0]);
      x1 = Math.max(x1, p[0]);
      y0 = Math.min(y0, p[1]);
      y1 = Math.max(y1, p[1]);
    }
  let row = 0;
  for (let y = y0; y <= y1; y += grid * 0.866, row++)
    for (let x = x0 + ((row % 2) * grid) / 2; x <= x1; x += grid) {
      const p = [x, y];
      if (!inside(p, loops)) continue;
      const e = edgeDist(p, loops);
      if (e > last + grid * 0.45) {
        pts.push(p);
        d.push(e);
      }
    }
  const D = window.Delaunator.from(pts),
    tri = [];
  for (let t = 0; t < D.triangles.length; t += 3) {
    const [a, b, c] = [D.triangles[t], D.triangles[t + 1], D.triangles[t + 2]];
    if (!inside([(pts[a][0] + pts[b][0] + pts[c][0]) / 3, (pts[a][1] + pts[b][1] + pts[c][1]) / 3], loops)) continue;
    const s = (pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[c][0] - pts[a][0]) * (pts[b][1] - pts[a][1]);
    if (Math.abs(s) < 1e-9) continue;
    s > 0 ? tri.push(a, c, b) : tri.push(a, b, c);
  }
  return { pts, d, tri, rim, loops };
}
const geo = (pos, e, idx, w) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 1));
  g.setAttribute('aW', new THREE.Float32BufferAttribute(w || new Float32Array(e.length), 1));
  g.setIndex(idx);
  return g;
};

// one plate: chamfered rim, slightly crowned top, a wall and an underside; `at(x, z)` is the surface it lies on
export function slab(loops, o) {
  const {
    T = 0.05,
    chamfer = 0.018,
    crown = 0.5,
    at = () => 0,
    step = 0.02,
    grid = 0.05,
    wall = 0.4,
    belly = 0.13,
    relax = 7,
    crease = 0.72,
  } = o;
  loops = loops.map((l) => soften(l));
  const M = mesh(loops, { step, rings: [chamfer, chamfer * 2.2], grid }),
    n = M.pts.length,
    pos = [],
    e = [],
    idx = [],
    w = M.pts.map((p) => {
      let m = 0;
      for (let i = 0; i < n; i++)
        if (M.d[i] > m && Math.abs(M.pts[i][0] - p[0]) < 0.17 && Math.abs(M.pts[i][1] - p[1]) < 0.17) m = M.d[i];
      return m;
    });
  const top = (i) => {
    const d = M.d[i],
      c = Math.min(1, d / chamfer);
    return (
      T * (wall + (1 - wall) * c) +
      T * crown * Math.sqrt(1 - Math.pow(1 - Math.min(1, Math.max(0, d - chamfer) / belly), 2))
    );
  };
  // the crowned top follows the distance to the rim, which has creases down the middle of every limb: relax them away
  let hs = M.pts.map((_, i) => top(i));
  {
    const nb = M.pts.map(() => new Set());
    for (let t = 0; t < M.tri.length; t += 3)
      for (let k = 0; k < 3; k++) {
        const a = M.tri[t + k],
          b = M.tri[t + ((k + 1) % 3)];
        nb[a].add(b);
        nb[b].add(a);
      }
    for (let r = 0; r < relax; r++)
      hs = hs.map((v, i) => {
        if (M.d[i] < chamfer * 1.4) return v;
        let q = 0,
          c = 0;
        for (const j of nb[i]) {
          q += hs[j];
          c++;
        }
        return v * 0.35 + (0.65 * q) / c;
      });
  }
  M.pts.forEach((p, i) => {
    pos.push(p[0], at(p[0], p[1]) + hs[i], p[1]);
    e.push(M.d[i]);
  });
  M.pts.forEach((p) => {
    pos.push(p[0], at(p[0], p[1]), p[1]);
    e.push(-1);
  });
  for (let t = 0; t < M.tri.length; t += 3) {
    const [a, b, c] = [M.tri[t], M.tri[t + 1], M.tri[t + 2]];
    idx.push(a, b, c, a + n, c + n, b + n);
  }
  for (const r of M.rim) {
    const L = r.map((i) => M.pts[i]),
      hole =
        M.rim.indexOf(r) > 0 &&
        inside(
          L[0].map((v, k) => v + 1e-5 * (k + 1)),
          M.loops.filter((q) => q !== M.loops[M.rim.indexOf(r)]),
        ),
      ccw = area(L) > 0 !== hole;
    for (let k = 0; k < r.length; k++) {
      const a = r[k],
        b = r[(k + 1) % r.length];
      ccw ? idx.push(a, b, b + n, a, b + n, a + n) : idx.push(b, a, a + n, b, a + n, b + n);
    }
  }
  return toCreasedNormals(geo(pos, e, idx, [...w, ...w]), crease);
}
// a closed skin over a region: top and bottom heights from h(x, z, d)
export function skin(loops, o) {
  const M = mesh(loops, { step: 0.05, rings: [0.03, 0.08], grid: o.grid || 0.075 }),
    n = M.pts.length,
    build = (s) => {
      const pos = [],
        e = [];
      M.pts.forEach((p, i) => {
        pos.push(p[0], s > 0 ? o.top(p[0], p[1], M.d[i]) : o.bottom(p[0], p[1], M.d[i]), p[1]);
        e.push(M.d[i]);
      });
      const idx = [];
      for (let t = 0; t < M.tri.length; t += 3)
        s > 0 ? idx.push(M.tri[t], M.tri[t + 1], M.tri[t + 2]) : idx.push(M.tri[t], M.tri[t + 2], M.tri[t + 1]);
      const g = geo(pos, e, idx);
      g.computeVertexNormals();
      return g.toNonIndexed();
    };
  return { top: build(1), bottom: build(-1), n };
}
// a round tube along points with a radius at each share of its length; `prof(t)` swells it (joints, ribs)
export function tube(points, r, { seg = 40, sides = 10, flat = 1 } = {}) {
  const C = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
      false,
      'centripetal',
    ),
    F = C.computeFrenetFrames(seg, false),
    pos = [],
    nor = [],
    e = [],
    idx = [],
    P = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0),
    A = new THREE.Vector3(),
    B = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    C.getPointAt(t, P);
    const R = typeof r === 'function' ? r(t) : r,
      T = F.tangents[i];
    A.crossVectors(up, T);
    if (A.lengthSq() < 1e-4) A.set(1, 0, 0);
    A.normalize();
    B.crossVectors(T, A).normalize();
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a),
        nx = A.x * c + B.x * s,
        ny = A.y * c + B.y * s,
        nz = A.z * c + B.z * s;
      pos.push(
        P.x + (A.x * c + B.x * s * flat) * R,
        P.y + (A.y * c + B.y * s * flat) * R,
        P.z + (A.z * c + B.z * s * flat) * R,
      );
      nor.push(nx, ny, nz);
      e.push(t);
    }
  }
  const w = sides + 1;
  for (let i = 0; i < seg; i++)
    for (let k = 0; k < sides; k++) {
      const a = i * w + k,
        b = a + 1,
        c = a + w,
        d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  const g = geo(pos, e, idx);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g.toNonIndexed();
}
// a turned part: profile [[radius, along], ...] about an axis ('z' along the body, 'y' upright), sharp where the profile turns
export function turned(profile, { axis = 'y', x = 0, y = 0, z = 0, seg = 40 } = {}) {
  let ar = 0;
  profile.forEach((a, i) => {
    const b = profile[(i + 1) % profile.length];
    ar += a[0] * b[1] - b[0] * a[1];
  });
  if (ar < 0) profile = profile.slice().reverse(); // so its faces look outward
  let g = new THREE.LatheGeometry(
    profile.map((p) => new THREE.Vector2(p[0], p[1])),
    seg,
  );
  g.deleteAttribute('uv');
  g = toCreasedNormals(g, 0.5);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  if (axis === 'x') g.rotateZ(Math.PI / 2);
  g.translate(x, y, z);
  for (const k of ['aE', 'aW'])
    g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1));
  return g;
}
export function box(w, h, d, x, y, z, ry = 0, rz = 0) {
  let g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.deleteAttribute('uv');
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  for (const k of ['aE', 'aW'])
    g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1));
  return g;
}
export function merge(list) {
  let n = 0;
  for (const g of list) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const [k, s] of [
    ['position', 3],
    ['normal', 3],
    ['aE', 1],
    ['aW', 1],
  ]) {
    const A = new Float32Array(n * s);
    let o = 0;
    for (const g of list) {
      A.set(g.attributes[k].array, o);
      o += g.attributes[k].array.length;
    }
    out.setAttribute(k, new THREE.BufferAttribute(A, s));
  }
  return out;
}
