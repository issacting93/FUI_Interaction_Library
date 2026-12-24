// A small rig: bones with a parent and a pivot where the drawing has it. At rest every bone is the identity, so parts are modelled in place.
import * as THREE from '../../vendor/three.module.min.js';
export const NB = 40,
  V = (x, y, z) => new THREE.Vector3(x, y, z),
  rad = Math.PI / 180;
const E = new THREE.Euler(),
  A = new THREE.Matrix4(),
  B = new THREE.Matrix4();
export class Rig {
  constructor(list) {
    this.names = {};
    this.list = list;
    this.m = Array.from({ length: NB }, () => new THREE.Matrix4());
    list.forEach((b, i) => {
      this.names[b[0]] = i;
    });
  }
  id(n) {
    return this.names[n];
  }
  pose(rot, root) {
    this.list.forEach(([n, par, o], i) => {
      if (!o) return;
      const [x = 0, y = 0, z = 0] = rot(n, i) || [],
        M = this.m[i];
      M.makeRotationFromEuler(E.set(x, y, z, 'YXZ')).setPosition(o[0], o[1], o[2]);
      M.multiply(A.makeTranslation(-o[0], -o[1], -o[2]));
      if (par) M.premultiply(this.m[this.names[par]]);
      else if (root) M.premultiply(root);
    });
  }
  at(n, p) {
    return V(...p).applyMatrix4(this.m[this.names[n]]);
  }
  dir(n, p) {
    return V(...p).transformDirection(this.m[this.names[n]]);
  }
}
const basis = (o, u, n, s, out) => {
  const w = V(0, 0, 0).crossVectors(u, n);
  out.makeBasis(u.clone().multiplyScalar(s), n.clone().multiplyScalar(s), w.multiplyScalar(s));
  return out.setPosition(o);
};
// lay a bone drawn from J to T (on the drawing's plane) along the line a to b, its face turned toward `face`
export function lay(M, J, T, a, b, face, s = 1) {
  const u = V(T[0] - J[0], 0, T[1] - J[1]).normalize(),
    u2 = b.clone().sub(a).normalize(),
    n2 = face.clone().addScaledVector(u2, -face.dot(u2)).normalize();
  basis(V(J[0], 0, J[1]), u, V(0, 1, 0), 1, A).invert();
  basis(a, u2, n2, s, B);
  M.multiplyMatrices(B, A);
}
export function knee(h, f, l1, l2, pole) {
  const d = f.clone().sub(h),
    D = Math.min(d.length(), (l1 + l2) * 0.998);
  d.normalize();
  const a = (l1 * l1 - l2 * l2 + D * D) / (2 * D),
    r = Math.sqrt(Math.max(0, l1 * l1 - a * a)),
    p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return h.clone().addScaledVector(d, a).addScaledVector(p, r);
}
// share a vertex between neighbouring bones of a chain, by where it falls between their knots
export const chain = (ids, knots, key) => (x, y, z) => {
  const s = key(x, y, z);
  let k = 0;
  while (k < ids.length - 2 && s > knots[k + 1]) k++;
  let t = (s - knots[k]) / (knots[k + 1] - knots[k]);
  t = Math.max(0, Math.min(1, t));
  return [ids[k], ids[k + 1], t * t * (3 - 2 * t)];
};
export const one = (i) => () => [i, i, 0];
