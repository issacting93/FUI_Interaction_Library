/* What the drawing does not show: the spine and ribs behind it, the core, the jewels, the joints and tendons that carry the limbs. */
import * as THREE from '../../vendor/three.module.min.js';
import { net } from '../net.js';
import { skin, VARIANTS } from '../vertebra.js';
import { plane, bulge, thick, mix, cl, wx, wy } from './form.js';
import { SHEET } from '../drawing.js';
const { PI, sin, cos, hypot, max } = Math, TAU = PI * 2, v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function merge(L) {
  let nv = 0, ni = 0; for (const g of L) { nv += g.attributes.position.count; ni += g.index.count; } const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), a = new Float32Array(nv), I = new Uint32Array(ni); let o = 0, q = 0;
  for (const g of L) { const c = g.attributes.position.count; p.set(g.attributes.position.array, o * 3); n.set(g.attributes.normal.array, o * 3); a.set(g.attributes.ao?.array ?? new Float32Array(c).fill(1), o); for (let i = 0; i < g.index.count; i++) I[q++] = g.index.getX(i) + o; o += c; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('ao', new THREE.BufferAttribute(a, 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
const put = (g, x, y, z, s = [1, 1, 1], r = [0, 0, 0]) => g.clone().applyMatrix4(new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), v3(...s)));
const flip = (g) => { const c = g.clone(), P = c.attributes.position.array, N = c.attributes.normal.array, I = c.index.array; for (let i = 0; i < P.length; i += 3) { P[i] *= -1; N[i] *= -1; } for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } return c; };
const both = (g) => merge([g, flip(g)]);
/** Tube through points. rad(u) is the radius, flat squashes it front to back. */
function tube(K, rad, n = 40, s = 10, flat = 1) {
  const c = new THREE.CatmullRomCurve3(K.map((k) => v3(...k)), false, 'centripetal'), P = [], N = [], I = [], A = []; let r = v3(.1, .2, 1).normalize();
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = c.getPoint(u), t = c.getTangent(u); r = r.sub(t.clone().multiplyScalar(r.dot(t))).normalize(); const b = t.clone().cross(r), R = max(rad(u), .002), dr = (rad(cl(u + .01)) - rad(cl(u - .01))) / .02 / c.getLength();
    for (let j = 0; j <= s; j++) { const a = j / s * TAU, d = r.clone().multiplyScalar(cos(a) * flat).addScaledVector(b, sin(a)), q = r.clone().multiplyScalar(cos(a)).addScaledVector(b, sin(a) * flat).normalize().addScaledVector(t, -dr).normalize(); P.push(p.x + d.x * R, p.y + d.y * R, p.z + d.z * R); N.push(q.x, q.y, q.z); A.push(1); if (i < n && j < s) { const k = i * (s + 1) + j, m = k + s + 1; I.push(k, k + 1, m, m, k + 1, m + 1); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(A), 1)); g.setIndex(I); return g;
}
const ball = (r) => new THREE.SphereGeometry(r, 28, 18), ring = (R, r) => new THREE.TorusGeometry(R, r, 10, 48);

export const CORE = { y: 880, z: -.02, r: [.66, .84, .58] };
/** Round spots in the drawing, [X, y, radius], set with glass. X = 0 sits on the mirror line. */
const JEWELS = [[0, 385, 13], [0, 662, 12], [0, 471, 9], [80, 735, 14], [177, 881, 8.5], [121, 1007, 10], [105, 1192, 10], [192.5, 1008, 7.5], [172, 428, 17]];

export function build(F) {
  const top = (X, y) => plane(X, y) + bulge(X, y) + thick(max(F.D(SHEET.axis - X, y), .5), F.M(SHEET.axis - X, y)), out = { bone: [], steel: [], copper: [], cable: [], glass: [] };
  // spine: runs down the back, well behind the shell, and meets the tail
  const back = (y) => plane(0, y) - mix(.95, .3, cl((y - 1080) / 330)) * cl((y - 430) / 190, .35, 1);
  { const v = VARIANTS.mid, m = net((x, y, z) => skin(x, y, z, v), [-1.15, -.6, -1.15, 1.15, .5, 1.3], .062), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3)); g.setAttribute('ao', new THREE.BufferAttribute(m.ao, 1)); g.setIndex(new THREE.BufferAttribute(m.index, 1));
    for (let y = 500; y < 1500;) { const u = (y - 500) / 1000, s = .36 + .2 * sin(cl(u * 1.25) * PI) - .1 * u, dz = (back(y + 10) - back(y - 10)) / .2; out.bone.push(put(g, 0, wy(y), back(y), [s, s, s * 1.05], [-Math.atan(dz), PI, 0])); y += s * 72; } }
  // ribs: from the spine round to the edge of the shell, like hands around the core
  for (let i = 0; i < 11; i++) { const y = 610 + i * 62, w = Math.min(1.75, 1.05 + .24 * i, 1.85 - .16 * max(0, i - 5)) , z0 = back(y) + .12, X1 = w * 100, y1 = y + 46 - i * 3, z1 = plane(X1, y1) + bulge(X1, y1) - .1, deep = Math.min(z0, z1) - .12 ;
    out.bone.push(both(tube([[.1, wy(y), z0], [w * .45, wy(y - 16), deep - .16], [w * .92, wy(y + 6), mix(deep, z1, .25)], [w * 1.02, wy(y1), z1]], (u) => .035 + .055 * sin(PI * (.18 + .8 * u)) ** 1.4 , 36, 10, .62)));
    out.copper.push(both(put(ring(.075, .018), .19, wy(y - 5), z0 - .06, [1, 1, 1], [0, PI / 2 - .5, 0]))); }
  // core cage: three rings
  const [a, b, c] = CORE.r; out.cage = [[a * 1.13, 0, 0], [a * 1.2, PI / 2.6, .5], [a * 1.27, -PI / 3, -.4]].map(([R, rx, ry]) => put(ring(R, .016), 0, 0, 0, [1, 1.2, .82], [rx, ry, 0]));
  // jewels in turned copper seats
  for (const [X, y, r] of JEWELS) { const q = r / 100, z = top(X, y) - q * .1, L = (g) => X ? both(g) : g; out.glass.push(L(put(ball(q), wx(X), wy(y), z, [1, 1, .62]))); out.copper.push(L(put(ring(q * 1.08, q * .17), wx(X), wy(y), z + q * .08))); }
  // limbs: a ball joint behind each root, two tendons and a cable along the back
  const behind = (X, y, k = .75, e = .05) => plane(X, y) + bulge(X, y) - thick(max(F.D(SHEET.axis - X, y), .5), F.M(SHEET.axis - X, y)) * k - e;
  const LIMBS = [[[150, 560], [205, 505], [265, 478], [330, 500], [385, 455], [430, 455], [470, 465], [530, 400]], [[165, 860], [215, 835], [262, 800], [310, 805], [345, 830], [400, 830]], [[165, 1060], [190, 1100], [225, 1130], [250, 1170], [300, 1200], [340, 1225]], [[120, 1175], [155, 1215], [170, 1270], [185, 1330], [215, 1390], [255, 1440]]];
  for (const K of LIMBS) {
    const [X0, y0] = K[0], z0 = behind(X0, y0, .75, .14); out.steel.push(both(put(ball(.17), wx(X0), wy(y0), z0))); out.steel.push(both(put(ring(.185, .035), wx(X0), wy(y0), z0, [1, 1, 1], [.5, .6, 0]))); out.copper.push(both(put(ring(.12, .02), wx(X0), wy(y0), z0 - .125)));
    out.steel.push(both(tube([[wx(X0), wy(y0), z0], [wx(X0) * .55, wy(y0 + 6), mix(z0, back(y0), .75)], [.08, wy(y0 + 10), back(y0)]], () => .055, 16)));
    for (const [o, r, k] of [[-5, .03, 'cable'], [4, .022, 'copper'], [10, .017, 'cable']]) out[k].push(both(tube(K.map(([X, y], i) => [wx(X + o * .6), wy(y + o), i ? behind(X, y, .72, .02) : z0]), (u) => r * (1 - .55 * u), 60, 7)));
    for (let i = 1; i < K.length - 1; i++) { const [X, y] = K[i], [X2, y2] = K[i + 1], t = Math.atan2(-(y2 - y), X2 - X); out.steel.push(both(put(ring(.085, .02), wx(X + 2), wy(y + 3), behind(X, y, .72, .03), [1, 1.2, 1.2], [0, PI / 2, t].map((q, i) => i === 1 ? PI / 2 : i ? t : 0)))); }
  }
  // the crown blades float in the drawing; arms behind carry them, and pins hold the other loose pieces
  const arm = (P, r, k = 'bone', fl = 1) => out[k].push(both(tube(P, r, 44, 12, fl)));
  arm([[.07, wy(520), back(520)], [.45, wy(430), -.55], [.75, wy(330), -.45], [1.18, wy(292), plane(118, 292) - .02], [1.75, wy(300), behind(175, 300, .5, 0)]], (u) => .11 - .06 * sin(u * PI) + .015);
  arm([[.05, wy(500), back(500) - .1], [.6, wy(395), -.75], [1.2, wy(330), -.75], [1.9, wy(305), behind(190, 305, .7, .03)], [2.4, wy(250), behind(240, 250, .7, .03)], [2.75, wy(170), behind(275, 170, .7, .03)]], (u) => .03 * (1 - .4 * u), 'cable');
  out.copper.push(both(put(ring(.13, .03), 1.02, wy(302), -.5, [1, 1, 1], [0, PI / 2.4, 0])));
  const zc = (X, y) => plane(X, y) + bulge(X, y) - .05;
  out.steel.push(tube([[0, wy(500), zc(0, 500)], [0, wy(430), zc(0, 430)], [0, wy(345), zc(0, 345)]], () => .035, 20, 10)); out.steel.push(tube([[-.42, wy(368), zc(42, 368)], [0, wy(372), zc(0, 372) - .04], [.42, wy(368), zc(42, 368)]], () => .028, 20, 10));
  for (const [X, y, X2, y2] of [[240, 765, 165, 740], [235, 775, 190, 830], [362, 766, 318, 785], [192.5, 1008, 165, 1008], [190, 775, 140, 770]]) out.steel.push(both(tube([[wx(X), wy(y), zc(X, y)], [wx((X + X2) / 2), wy((y + y2) / 2), zc((X + X2) / 2, (y + y2) / 2) - .07], [wx(X2), wy(y2), zc(X2, y2)]], () => .022, 12, 8)));
  // filigree: a fan of thin bones behind the shoulders, each ending in a scroll
  for (let i = 0; i < 9; i++) { const t = -.42 + i * .2, L = 2.35 - .13 * Math.abs(i - 3), dx = cos(t), dy = sin(t), y0 = 730 + i * 9, o = [.32 + .1 * dx, wy(y0), back(y0) - .12], P = [o]; for (const k of [.35, .7, 1]) P.push([o[0] + dx * L * k, o[1] + dy * L * k, o[2] - .25 * sin(k * 2.4) - .12 * k]); const e = P[3]; for (let j = 1; j <= 9; j++) { const a = j * .72, r = .2 * (1 - j / 11); const cx = e[0] - dy * .2, cy = e[1] + dx * .2; P.push([cx + (dy * cos(a) + dx * sin(a)) * r, cy + (-dx * cos(a) + dy * sin(a)) * r, e[2] - .02 * j]); }
    out.bone.push(both(tube(P, (u) => u < .62 ? mix(.055, .026, u / .62) : mix(.026, .062, sin((u - .62) / .38 * PI) ** .8) * (u > .97 ? .6 : 1), 90, 8, .7))); }
  const R = {}; for (const k of ['bone', 'steel', 'copper', 'cable', 'glass']) R[k] = merge(out[k]); R.cage = out.cage.map((g) => merge([g])); return R;
}
