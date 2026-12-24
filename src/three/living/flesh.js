/* What sits under the armour. Machine: box beams, pistons, rotary joints, a jointed spine, frame ribs, hoses, cameras. Living: a few muscles, tendons, vessels and the heart. */
import * as THREE from '../../vendor/three.module.min.js';
import { net } from '../net.js';
import { plane, bulge, dome, girth, spineZ, mix, cl, ss, wx, wy, rnd } from './form.js';
import { SHEET } from '../drawing.js';
const { PI, sin, cos, max, min, abs } = Math, TAU = PI * 2, v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const ATT = { position: 3, normal: 3, ao: 1, uvf: 2, aMu: 4, aC: 4 };
export function merge(L) {
  let nv = 0, ni = 0; for (const g of L) { nv += g.attributes.position.count; ni += g.index.count; } const I = new Uint32Array(ni), out = {}; for (const k in ATT) out[k] = new Float32Array(nv * ATT[k]).fill(k === 'ao' ? 1 : 0); let o = 0, q = 0;
  for (const g of L) { const c = g.attributes.position.count; for (const k in ATT) if (g.attributes[k]) out[k].set(g.attributes[k].array, o * ATT[k]); for (let i = 0; i < g.index.count; i++) I[q++] = g.index.getX(i) + o; o += c; }
  const g = new THREE.BufferGeometry(); for (const k in ATT) g.setAttribute(k, new THREE.BufferAttribute(out[k], ATT[k])); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
const put = (g, x, y, z, s = [1, 1, 1], r = [0, 0, 0]) => g.clone().applyMatrix4(new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), v3(...s)));
const flip = (g) => { const c = g.clone(), I = c.index.array; for (const k of ['position', 'normal', 'aC']) { const A = c.attributes[k]; if (A) for (let i = 0; i < A.array.length; i += A.itemSize) A.array[i] *= -1; } for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } return c; };
const both = (g) => merge([g, flip(g)]);
/** Tube along points. rad(u) is its radius. belly(u) is how much it swells when it pulls. */
function tube(K, rad, n = 40, s = 10, { flat = 1, belly = null, ph = 0, id = 0 } = {}) {
  const c = K.isCurve ? K : new THREE.CatmullRomCurve3(K.map((k) => k.isVector3 ? k : v3(...k)), false, 'centripetal'), P = [], N = [], I = [], F = [], M = []; let r = v3(.13, .2, 1).normalize(); const len = c.getLength();
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = c.getPoint(u), t = c.getTangent(u); r = r.sub(t.clone().multiplyScalar(r.dot(t))).normalize(); const b = t.clone().cross(r), R = max(rad(u), .002), dr = (rad(cl(u + .01)) - rad(cl(u - .01))) / .02 / len;
    for (let j = 0; j <= s; j++) { const a = j / s * TAU, d = r.clone().multiplyScalar(cos(a) * flat).addScaledVector(b, sin(a)), q = r.clone().multiplyScalar(cos(a)).addScaledVector(b, sin(a) * flat).normalize().addScaledVector(t, -dr).normalize(); P.push(p.x + d.x * R, p.y + d.y * R, p.z + d.z * R); N.push(q.x, q.y, q.z); F.push(u, j / s); M.push(belly ? belly(u) * R : 0, ph, id, len); if (i < n && j < s) { const k = i * (s + 1) + j, m = k + s + 1; I.push(k, k + 1, m, m, k + 1, m + 1); } }
  }
  const g = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', P, 3], ['normal', N, 3], ['uvf', F, 2], ['aMu', M, 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), z)); g.setIndex(I); return g;
}
/** Square bar along points, with hard edges. w and h are half sizes; face is the way its broad side looks. */
function bar(K, w, h, n = 24, { face = [0, 0, 1], cap = true } = {}) {
  const c = new THREE.CatmullRomCurve3(K.map((k) => k.isVector3 ? k : v3(...k)), false, 'centripetal'), P = [], I = [], f = v3(...face), R = []; for (let i = 0; i <= n; i++) { const u = i / n, p = c.getPoint(u), t = c.getTangent(u), s = f.clone().cross(t).normalize(), q = t.clone().cross(s), W = w(u), H = h(u), e = .3; R.push([[1, 1 - e], [1 - e, 1], [e - 1, 1], [-1, 1 - e], [-1, e - 1], [e - 1, -1], [1 - e, -1], [1, e - 1]].map(([a, b]) => p.clone().addScaledVector(s, a * W).addScaledVector(q, b * H))); }
  const quad = (a, b, d, e) => { const k = P.length / 3; for (const v of [a, b, d, e]) P.push(v.x, v.y, v.z); I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); };
  for (let j = 0; j < 8; j++) { const k = P.length / 3; for (let i = 0; i <= n; i++) for (const v of [R[i][j], R[i][(j + 1) % 8]]) P.push(v.x, v.y, v.z); for (let i = 0; i < n; i++) { const a = k + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
  if (cap) for (const [r, o] of [[R[0], 1], [R[n], 0]]) { const k = P.length / 3; for (const v of r) P.push(v.x, v.y, v.z); for (let j = 1; j < 7; j++) o ? I.push(k, k + j + 1, k + j) : I.push(k, k + j, k + j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Turned part on the z axis: [radius, z] pairs, every step a hard corner. */
function turned(pts, n = 32) { const L = []; for (let i = 0; i < pts.length - 1; i++) { const g = new THREE.LatheGeometry([new THREE.Vector2(...pts[i]), new THREE.Vector2(...pts[i + 1])], n); g.rotateX(PI / 2); L.push(g); } return merge(L); }
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
/** Moves a part built along z so it runs from a to b. */
const aim = (g, a, b) => g.clone().applyMatrix4(new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), b.clone().sub(a).normalize()), v3(1, 1, 1)));
const ball = (r, a = 28, b = 18) => new THREE.SphereGeometry(r, a, b), ring = (R, r) => new THREE.TorusGeometry(R, r, 10, 40);
export const HEART = { y: 885, z: .02 };
/** The round spots in the drawing become cameras: [X, y, radius]. */
const EYES = [[0, 385, 14], [0, 662, 13], [0, 471, 10], [80, 735, 17], [177, 881, 11], [121, 1007, 12], [105, 1192, 12], [192.5, 1008, 9], [172, 428, 21]];
/** Middle lines of the limbs, read off the drawing. */
const LIMBS = [
  { p: [[122, 293], [171, 312], [231, 285], [234, 235], [262, 190], [306, 150], [366, 108], [420, 66], [456, 24]], j: [0, .3, .62, 1] },
  { p: [[92, 610], [132, 590], [160, 520], [215, 480], [280, 478], [330, 460], [388, 440], [436, 472], [480, 468], [520, 415], [548, 385], [556, 450], [575, 520], [610, 578]], j: [0, .2, .45, .66, .84, 1] },
  { p: [[130, 880], [165, 858], [210, 835], [250, 812], [310, 812], [376, 816], [446, 846]], j: [0, .4, 1] },
  { p: [[105, 600], [118, 500], [100, 425], [132, 385], [184, 340]], j: [0, .5, 1] },
  { p: [[120, 650], [158, 660], [196, 688], [234, 724]], j: [0, 1] },
  { p: [[150, 960], [172, 1040], [195, 1095], [232, 1135], [228, 1172], [290, 1200], [366, 1248]], j: [0, .3, .56, 1] },
  { p: [[112, 1120], [138, 1185], [158, 1230], [150, 1290], [180, 1350], [226, 1410], [280, 1488]], j: [0, .36, .66, 1] },
];
/** Where rotary joints show through the armour: [X, y, radius] in px. */
export function joints(F) { const out = []; LIMBS.forEach((L, li) => { const c = new THREE.CatmullRomCurve3(L.p.map(([X, y]) => v3(X, y, 0)), false, 'centripetal'); for (const j of L.j.slice(1, -1)) { const p = c.getPoint(j), M = min(F.M(SHEET.axis - p.x, p.y), F.D(SHEET.axis - p.x, p.y) + 5); if (M > 9) out.push([p.x, p.y, cl(M * .52, 6, 19), li]); } }); return out; }
const ROOTS = [[134, 588], [160, 858], [168, 1040], [138, 1185]];
export function build(F) {
  const rand = rnd(21), D = (X, y) => F.D(SHEET.axis - X, y), M = (X, y) => F.M(SHEET.axis - X, y), top = (X, y) => plane(X, y) + bulge(X, y) + dome(max(D(X, y), 0), M(X, y)), o = { muscle: [], bone: [], steel: [], chrome: [], frame: [], rotor: [], hose: [], eye: [] };
  const fus = (v, e = .24) => e + (1 - e) * sin(PI * cl(v)) ** .85, bel = (v) => sin(PI * cl(v)) ** 2;

  /* limbs: a box beam, pistons along it, and a few living bellies on the underside */
  LIMBS.forEach((L, li) => {
    const base = new THREE.CatmullRomCurve3(L.p.map(([X, y]) => v3(X, y, 0)), false, 'centripetal'), n = 60, R = []; for (let i = 0; i <= n; i++) { const p = base.getPoint(i / n); R.push(cl(min(M(p.x, p.y), D(p.x, p.y) * 1.25 + 4), 5, 44) / 100); } const Rs = R.map((_, i) => { let s = 0, w = 0; for (let k = -3; k <= 3; k++) { const v = R[cl(i + k, 0, n)]; s += v; w++; } return s / w; }), rad = (u) => { u = cl(u) * n; const i = min(n - 1, u | 0); return mix(Rs[i], Rs[i + 1], u - i); };
    const mid = (u) => { const p = base.getPoint(cl(u)); return v3(wx(p.x), wy(p.y), plane(p.x, p.y) + bulge(p.x, p.y) * .55); }, side = (u) => { const a = mid(cl(u - .01)), b = mid(cl(u + .01)), t = b.sub(a).normalize(); return v3(-t.y, t.x, 0).normalize(); };
    const line = (f, a, b, k) => { const q = []; for (let i = 0; i <= k; i++) q.push(f(mix(a, b, i / k))); return q; };
    o.frame.push(both(bar(line(mid, .01, .96, 30), (u) => rad(u * .97) * .40 * (1 - .6 * ss(.8, 1, u)), (u) => rad(u * .97) * .26 * (1 - .6 * ss(.8, 1, u)), 60)));
    for (let u = .05; u < .93; u += .034) { const p = mid(u), t = mid(u + .01).sub(mid(u - .01)).normalize(), r = rad(u); o.steel.push(both(bar([p.clone().addScaledVector(t, -.014), p.clone().addScaledVector(t, .014)], () => r * .5, () => r * .34, 1))); }        // ribs of the beam
    // pistons: barrel, bright rod, eye at each end
    for (let q = 0; q < L.j.length - 1; q++) for (const [sd, zz] of [[1, .42], [-1, .42], [1, -.55], [-1, -.55]]) { const at = (u) => mid(u).addScaledVector(side(u), sd * rad(u) * .56).add(v3(0, 0, rad(u) * zz)), a = at(mix(L.j[q], L.j[q + 1], .12)), b = at(mix(L.j[q], L.j[q + 1], .88)), l = a.distanceTo(b), r = cl(rad((L.j[q] + L.j[q + 1]) / 2) * .17, .016, .06); if (l < .2) continue;
      o.steel.push(both(aim(turned([[0, 0], [r, 0], [r, l * .1], [r * .86, l * .1], [r * .86, l * .5], [r * 1.12, l * .5], [r * 1.12, l * .57], [r * .5, l * .57]], 14), a, b))); o.chrome.push(both(aim(turned([[r * .46, l * .56], [r * .46, l * .95], [r * .8, l * .95], [r * .8, l], [0, l]], 12), a, b))); }
    for (let q = 0; q < L.j.length - 1; q++) { const a = max(0, L.j[q] - .07), b = min(.985, L.j[q + 1] + .07), N = 7; for (const k of [3, 4, 5, 6]) {
      const ph = PI + (k - 2.5) / 4 * PI, a1 = a + rand() * .03, b1 = b - rand() * .05, f = (u) => { const v = (u - a1) / (b1 - a1), w = ph + (v - .5) * .9, r = rad(u) * mix(.34, .56, fus(v, 0)); return mid(u).addScaledVector(side(u), cos(w) * r * 1.02).add(v3(0, 0, sin(w) * r * 1.0)); };
      o.muscle.push(both(tube(line(f, a1, b1, 12), (v) => rad(mix(a1, b1, v)) * .27 * fus(v, .2), 34, 9, { belly: bel, ph: li * 1.7 + (k % 2) * PI + q, id: .1 + .9 * rand() }))); } }
  });
  // arm spurs
  for (const K of [[[330, 480], [325, 540], [290, 565]], [[415, 455], [440, 500], [480, 490]], [[356, 445], [360, 420], [372, 402]]]) o.muscle.push(both(tube(K.map(([X, y]) => [wx(X), wy(y), plane(X, y)]), (u) => .11 * (1 - .75 * u), 24, 9, { belly: bel, ph: rand() * 6, id: rand() })));

  // stalks and tendons that hold the loose pieces of the drawing
  for (const [X, y, X2, y2, r] of [[192, 1008, 160, 1000, .06], [240, 768, 170, 800, .035], [262, 776, 215, 832, .035], [340, 760, 300, 800, .04], [395, 766, 335, 806, .035], [190, 775, 172, 850, .05]]) for (let k = 0; k < 3; k++) { const f = (v) => { const a = mix(X, X2, v), b = mix(y, y2, v); return [wx(a) + .03 * (k - 1), wy(b) + .03 * sin(k * 2 + v * 3), plane(a, b) + bulge(a, b) * .8 - .05 - .06 * sin(v * PI) - .02 * k]; }; o.muscle.push(both(tube([f(0), f(.33), f(.66), f(1)], (v) => r * fus(v, .45), 20, 7, { belly: bel, ph: k, id: rand() }))); }

  /* front of the trunk: long strands that part over the heart when the chest opens */
  for (let layer = 1; layer < 2; layer++) for (let i = 0; i < 10; i += 2) {
    const s0 = layer ? cl((i + 1.8) / 10) : (i + .45) / 9.6, s1 = layer ? cl((i - .4) / 10, .02) : s0, y0 = 560 + 34 * sin(i * 2.1) + i * 7, y1 = 1230 - i * 20 + 26 * sin(i * 1.3), K = []; for (let k = 0; k <= 14; k++) { const v = k / 14, y = mix(y0, y1, v), X = max(14, 100 * girth(y) * .98 * mix(s0, s1, v) * mix(1, .86, abs(v - .5))); K.push([wx(X), wy(y), plane(X, y) + bulge(X, y) - (layer ? .30 : .19)]); }
    o.muscle.push(both(tube(K, (v) => .105 * fus(v, .3) * (.86 + .22 * sin(v * 24 + i)), 90, 9, { belly: (v) => .6 * bel(v), ph: i * .4 + layer * 2, id: .1 + .9 * rand() }))); }
  // trunk frame: hoops that stand just under the armour, tied by long rails
  for (let i = 0; i < 8; i++) { const y = 610 + i * 82, w = girth(y) * 100, K = []; for (let k = 0; k <= 9; k++) { const X = w * mix(.52, 1.0, k / 9); K.push([wx(X), wy(y), plane(X, y) + bulge(X, y) - .13]); } o.frame.push(both(bar(K, () => .055, () => .035, 18))); }
  for (const s of [.56, .80]) { const K = []; for (let k = 0; k <= 12; k++) { const y = 590 + k * 50, X = girth(y) * 100 * s; K.push([wx(X), wy(y), plane(X, y) + bulge(X, y) - .16]); } o.frame.push(both(bar(K, () => .04, () => .045, 40))); }
  for (const [X, y, X2, y2] of [[118, 640, 128, 800], [150, 850, 140, 1010], [84, 1040, 96, 1170], [70, 620, 60, 730]]) { const P = (a, b) => v3(wx(a), wy(b), plane(a, b) + bulge(a, b) - .24), a = P(X, y), b = P(X2, y2), l = a.distanceTo(b), r = .06; o.steel.push(both(aim(turned([[0, 0], [r, 0], [r, l * .5], [r * 1.15, l * .5], [r * 1.15, l * .57], [r * .5, l * .57]], 18), a, b))); o.chrome.push(both(aim(turned([[r * .5, l * .56], [r * .5, l], [0, l]], 14), a, b))); }
  for (const [s, r] of [[.12, .05], [.33, .038], [.40, .03], [.70, .05], [.9, .036]]) { const K = []; for (let k = 0; k <= 12; k++) { const y = 575 + k * 54, X = max(13, girth(y) * 100 * (s + .05 * sin(k * .8 + s * 20))); K.push([wx(X), wy(y), plane(X, y) + bulge(X, y) - .30]); } o.hose.push(both(tube(K, (u) => r * (1 + .10 * sin(u * 420)), 220, 8, { id: .5 }))); }
  /* back: fans from the spine to the root of each limb */
  for (const [X, y] of ROOTS) for (let i = 1; i < 6; i += 2) { const ys = y + (i - 2.5) * 42 - 20, zs = spineZ(ys) + .02, zr = plane(X, y) - .12, K = []; for (let k = 0; k <= 5; k++) { const v = k / 5; K.push([mix(.12, wx(X) + .03 * (i - 2), v), mix(wy(ys), wy(y) + (2.5 - i) * .035, v), mix(zs, zr, v) - .30 * sin(v * PI) - .02 * i]); } o.muscle.push(both(tube(K, (v) => .088 * fus(v, .22), 34, 9, { belly: bel, ph: i * .5 + y, id: .1 + .9 * rand(), flat: .75 }))); }
  // cords beside the spine
  for (const [x, r] of [[.29, .045]]) { const K = []; for (let k = 0; k <= 16; k++) { const y = 500 + k * 61; K.push([x * mix(1.15, .5, k / 16), wy(y), spineZ(y) - .09 + x * .5]); } o.muscle.push(both(tube(K, (v) => r * (1 - .5 * v) * (.8 + .2 * sin(v * 60)), 120, 8, { belly: () => .3, ph: x * 20, id: rand() }))); }
  // tail
  for (let i = 0; i < 9; i += 2) { const a = i / 9 * TAU, K = []; for (let k = 0; k <= 12; k++) { const y = 1180 + k * 47, r = mix(.24, .1, ss(1180, 1420, y)) + .16 * ss(1500, 1600, y) * ss(1745, 1640, y); K.push([cos(a + k * .14) * r, wy(y), plane(0, y) + bulge(0, y) * .35 + sin(a + k * .14) * r * .8]); } o.muscle.push(tube(K, (v) => .072 * (1 - .4 * v), 80, 8, { belly: () => .4, ph: i, id: .1 + .9 * rand() })); }

  /* spine and ribs */
  for (let y = 505, i = 0; y < 1500; i++) { const u = (y - 505) / 1000, s = .40 + .2 * sin(cl(u * 1.25) * PI) - .12 * u, dz = (spineZ(y + 10) - spineZ(y - 10)) / .2, set = (g, k) => o[k].push(g.clone().applyMatrix4(new THREE.Matrix4().compose(v3(0, wy(y), spineZ(y)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan(dz), 0, 0)), v3(s, s, s)))), up = (g) => g.rotateX(-PI / 2);
    set(up(turned([[0, -.29], [.44, -.29], [.5, -.23], [.5, -.12], [.42, -.12], [.42, .12], [.5, .12], [.5, .23], [.44, .29], [0, .29]], 24)), 'steel'); set(up(turned([[.34, .28], [.34, .5]], 20)), 'chrome');
    set(bar([[0, .06, -.4], [0, -.02, -.8], [0, -.16, -1.12]], (t) => .13 - .05 * t, (t) => .24 - .1 * t, 6, { face: [0, 1, 0] }), 'bone'); for (const q of [1, -1]) { set(bar([[q * .4, 0, -.1], [q * .78, .04, -.2], [q * 1.12, .14, -.3]], () => .15, (t) => .12 - .05 * t, 6, { face: [0, 1, 0] }), 'bone'); set(put(up(turned([[0, -.12], [.09, -.12], [.09, .12], [0, .12]], 14)), q * 1.06, .12, -.29), 'steel'); }
    y += s * 80; }
  for (let i = 0; i < 9; i++) { const y = 640 + i * 66, w = min(1.7, 1.1 + .24 * i, 1.8 - .18 * max(0, i - 4)), z0 = spineZ(y) - .02, X1 = w * 100, y1 = y + 30, z1 = plane(X1, y1) + bulge(X1, y1) - .16, deep = min(z0, z1) - .08; o.bone.push(both(bar([[.16, wy(y), z0], [w * .5, wy(y - 10), deep - .1], [w * .9, wy(y + 6), mix(deep, z1, .3)], [w * .99, wy(y1), z1]], (u) => .075 + .045 * (u > .2 && u < .75 ? 1 : 0), () => .04, 30, { face: [.3, 0, -1] }))); const a = v3(.2, wy(y + 26), z0 + .02), b = v3(w * .86, wy(y + 34), mix(deep, z1, .25) + .02), l = a.distanceTo(b); if (i % 2) { o.steel.push(both(aim(turned([[0, 0], [.045, 0], [.045, l * .55], [.02, l * .55]], 12), a, b))); o.chrome.push(both(aim(turned([[.02, l * .5], [.02, l]], 10), a, b))); } }
  // back armour: two overlapping lames a side on every rib, with the living parts showing in the gaps
  for (let i = 0; i < 9; i++) { const y = 625 + i * 66, w = min(1.7, 1.1 + .24 * i, 1.8 - .18 * max(0, i - 4)), z0 = spineZ(y) - .10, X1 = w * 100, z1 = plane(X1, y) + bulge(X1, y) - .24, deep = min(z0, z1) - .20, C = new THREE.CatmullRomCurve3([v3(.26, wy(y - 12), z0 - .02), v3(w * .5, wy(y - 6), deep - .06), v3(w * .86, wy(y + 12), mix(deep, z1, .35)), v3(w * 1.02, wy(y + 34), z1)], false, 'centripetal');
    const lame = (a, b, h0, h1, off, k) => { const K = []; for (let j = 0; j <= 6; j++) { const p = C.getPoint(mix(a, b, j / 6)); p.z -= off; K.push(p); } o[k].push(both(bar(K, (u) => mix(h0, h1, u) * min(1, .62 + u * 3.2, .55 + (1 - u) * 3.2), () => .026, 26, { face: [.25, 0, -1] }))); for (const u of [.12, .88]) { const p = C.getPoint(mix(a, b, u)); o.steel.push(both(put(turned([[.024, 0], [.024, .022], [0, .022]], 6), p.x, p.y, p.z - off - .022, [1, 1, 1], [0, PI, 0]))); } };
    lame(.0, .52, .15, .25, .05, 'bone'); lame(.47, 1, .24, .13, .0, i % 3 === 1 ? 'bone' : 'frame'); if (i % 2 === 0) lame(.12, .40, .07, .11, .10, 'frame'); }
  // the crown horns hang on two neck arms
  const arm = (K, r, k = 'muscle', s = 12) => o[k].push(both(tube(K, r, 44, s, { belly: bel, ph: 1, id: rand() })));
  o.bone.push(both(bar([[.07, wy(520), spineZ(520)], [.45, wy(430), -.55], [.75, wy(330), -.45], [1.22, wy(293), plane(122, 293)], [1.7, wy(312), plane(171, 312)]], (u) => .12 - .05 * sin(u * PI), (u) => .09 - .03 * sin(u * PI), 40))); for (let i = 0; i < 4; i += 1) arm([[.1 + i * .04, wy(560 - i * 14), spineZ(560) + .05], [.5 + i * .05, wy(440 + i * 8), -.62 + i * .07], [.82, wy(345 + i * 9), -.52 + i * .06], [1.3 + i * .08, wy(302 + i * 4), plane(130, 305) - .05 + i * .03]], (u) => i % 2 ? .05 * fus(u, .3) : .024, i % 2 ? 'muscle' : 'hose', 8);

  /* machined parts: ball joints, collars, pistons and ribbed hoses */
  for (const [X, y] of ROOTS) { const z = plane(X, y) - .16; o.steel.push(both(put(ball(.17), wx(X), wy(y), z)), both(put(ring(.19, .035), wx(X), wy(y), z, [1, 1, 1], [.5, .6, 0])), both(put(ring(.12, .022), wx(X), wy(y), z - .125))); }
  LIMBS.forEach((L, li) => { if (li === 3 || li === 4) return; const base = new THREE.CatmullRomCurve3(L.p.map(([X, y]) => v3(X, y, 0)), false, 'centripetal'), P = (u, k) => { const p = base.getPoint(cl(u)), r = min(M(p.x, p.y), 40) / 100; return v3(wx(p.x), wy(p.y), plane(p.x, p.y) + bulge(p.x, p.y) * .4 - r * k); };
    const K = []; for (let i = 0; i <= 12; i++) K.push(P(.04 + i * .056, .95)); o.hose.push(both(tube(K, (u) => .034 * (1 - .4 * u) * (1 + .13 * sin(u * 260)), 150, 7))); const a = P(.12, 1.05), b = P(.36, 1.02), c = a.clone().lerp(b, .55); o.steel.push(both(tube([a, a.clone().lerp(b, .5), b], () => .017, 6, 8))); o.hose.push(both(tube([a, a.clone().lerp(c, .5), c], () => .034, 6, 10))); });

  /* rotary joints, seated in the holes cut through the armour. The face turns, the housing does not. */
  for (const [X, y, r0] of joints(F)) { const r = r0 / 100 * .93, z = plane(X, y) + bulge(X, y) + dome(r0 / .52, r0 / .52) + .045, at = (g) => put(g, wx(X), wy(y), z), spin = (g) => { const n = g.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) c.set([wx(X), wy(y), z, 1 + (X * 7 + y) % 5], i * 4); g.setAttribute('aC', new THREE.BufferAttribute(c, 4)); return g; };
    for (const f of [1, -1]) { const Q = (g) => f > 0 ? at(g) : put(g, wx(X), wy(y), z - r * 4.2, [1, 1, 1], [0, PI, 0]); o.steel.push(both(Q(turned([[r * .7, -r * 1.9], [r, -r * 1.9], [r, .0], [r * .93, .02], [r * .8, .02], [r * .8, -.03], [r * .2, -.03]], 36)))); if (f < 0) continue;
      const L = [turned([[r * .74, -.05], [r * .74, .012], [r * .66, .028], [r * .42, .028], [r * .42, -.004], [r * .26, -.004]], 30), turned([[r * .26, -.03], [r * .26, .04], [r * .2, .05], [0, .05]], 6)]; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; L.push(put(turned([[r * .07, 0], [r * .07, .045], [0, .045]], 8), cos(a) * r * .55, sin(a) * r * .55, 0)); } L.push(put(box(r * .1, r * .3, .012), 0, r * .56, .03)); o.rotor.push(both(spin(at(merge(L))))); } }

  /* heart: four lobes and vessels to the neck and the spine */
  const lobes = []; for (const [x, y, z, r] of [[.17, .16, .06, .44], [-.2, .12, .04, .47], [.05, -.26, .1, .43], [-.06, .4, -.06, .3], [.2, .44, .02, .2]]) lobes.push([x, y, z, r]); const sm = (a, b, k) => { const q = max(k - abs(a - b), 0) / k; return min(a, b) - q * q * k * .25; };
  { const m = net((x, y, z) => { let d = 9; for (const [a, b, c, r] of lobes) d = sm(d, Math.hypot(x - a, y - b, z - c) - r, .16); return d + .012 * sin(x * 17 + sin(y * 9)) * sin(y * 13 + z * 11); }, [-.9, -.95, -.7, .9, .95, .75], .036), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3)); g.setAttribute('ao', new THREE.BufferAttribute(m.ao, 1)); g.setIndex(new THREE.BufferAttribute(m.index, 1)); o.heart = g; }
  // the heart hangs in a machined cage
  { const h = wy(HEART.y); for (const [y, r] of [[.78, .5], [-.72, .46]]) o.steel.push(put(ring(r, .035), 0, h + y, .02, [1, 1, 1], [PI / 2, 0, 0])); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .52; o.steel.push(bar([[cos(a) * .5, h + .78, .02 + sin(a) * .5], [cos(a) * .74, h + .4, .02 + sin(a) * .74], [cos(a) * .74, h - .36, .02 + sin(a) * .74], [cos(a) * .46, h - .72, .02 + sin(a) * .46]], () => .03, () => .022, 20, { face: [cos(a), 0, sin(a)] })); } }
  const hy = wy(HEART.y); for (const K of [[[-.08, hy + .5, 0], [-.2, hy + 1.1, .1], [-.05, hy + 1.8, .15], [0, hy + 2.6, .2]], [[.2, hy + .5, 0], [.36, hy + .9, -.1], [.3, hy + 1.3, -.4], [.1, hy + 1.5, -.75]], [[.45, hy + .1, 0], [.8, hy + .3, .1], [1.2, hy + .2, .1], [1.55, hy + .25, 0]], [[-.55, hy + .1, 0], [-.85, hy - .1, .1], [-1.25, hy + .2, .1], [-1.55, hy + .2, 0]], [[0, hy - .6, 0], [.1, hy - 1.1, .05], [-.05, hy - 1.7, -.05], [0, hy - 2.6, -.1]], [[.3, hy - .4, .1], [.7, hy - .8, .2], [1.0, hy - 1.4, .15], [1.3, hy - 2, -.05]], [[-.3, hy - .4, .1], [-.7, hy - .9, .2], [-1.0, hy - 1.4, .15], [-1.3, hy - 2, -.05]]]) o.muscle.push(tube(K, (u) => .085 * (1 - .45 * u), 40, 10, { belly: () => .5, ph: 0, id: 0 }));

  /* cameras in turned housings */
  EYES.forEach(([X, y, r], i) => { const q = r / 100, z = top(X, y) + q * .12, L = (g) => X ? both(g) : g, e = put(ball(q, 36, 26), wx(X), wy(y), z), n = e.attributes.position.count, c = new Float32Array(n * 4); for (let k = 0; k < n; k++) c.set([wx(X), wy(y), z, q + i], k * 4); e.setAttribute('aC', new THREE.BufferAttribute(c, 4)); o.eye.push(L(e)); const seat = (g, k) => o[k].push(L(put(g, wx(X), wy(y), z))); seat(turned([[q * 1.02, q * .30], [q * 1.10, q * .46], [q * 1.22, q * .46], [q * 1.30, q * .34], [q * 1.30, -q * .1], [q * 1.62, -q * .22], [q * 1.62, -q * .9], [q * 1.0, -q * .9]], 40), 'steel'); for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU; seat(put(turned([[q * .1, -q * .3], [q * .1, -q * .08], [0, -q * .08]], 8), cos(a) * q * 1.46, sin(a) * q * 1.46, 0), 'chrome'); } });
  const R = {}; for (const k of ['muscle', 'bone', 'frame', 'steel', 'chrome', 'rotor', 'hose', 'eye']) R[k] = merge(o[k]); R.heart = merge([o.heart]); return R;
}
