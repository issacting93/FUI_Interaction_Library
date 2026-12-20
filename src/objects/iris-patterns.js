/**
 * Iris texture generators. Each pattern draws a w x w layer (iris radius = 0.6 of the half-width) once per record;
 * the component composites it every frame, so animation stays cheap.
 * Patterns: fibre (layered wavy strands, crypts, frayed collarette), wisp (long wandering filaments),
 * burst (rays that run past the limbus), stroma (noise fibres).
 */
import { rng } from '../core/seed.js';
import { rgba } from '../core/theme.js';

/** Per-record fingerprint: sector density, twist, collarette harmonics, crypt sites, pupil ruff. */
export function buildModel(seedInt) {
  const r = rng(seedInt);
  const dk = [2 + (r() * 4 | 0), 5 + (r() * 6 | 0)], dp = [r() * 6.28, r() * 6.28], da = [.35 + r() * .35, .15 + r() * .3];
  const k = [3 + (r() * 5 | 0), 7 + (r() * 6 | 0)], ph = [r() * 6.28, r() * 6.28];
  const cr = [], m = 9 + (r() * 10 | 0);
  for (let q = 0; q < m; q++) cr.push({ a: r() * 6.28, u: .42 + r() * .45, s: .05 + r() * .07, e: .25 + r() * .35 });
  const ruff = [];
  for (let q = 0; q < 420; q++) ruff.push({ a: q / 420 * 6.28 + r() * .02, l: .04 + r() * .09, o: .25 + r() * .6, c: (r() - .5) * .08 });
  return { seed: seedInt, dk, dp, da, k, ph, cr, ruff, twist: (r() - .5) * .5, rot: r() * 6.28 };
}

function canvas(w) { const L = document.createElement('canvas'); L.width = L.height = w; return L; }

/** Draw strokes light inside the iris and in the hair colour beyond the limbus. */
function inkStrands(x, list, ri, F, H, dots) {
  x.save(); x.beginPath(); x.arc(0, 0, ri * .985, 0, 7); x.clip(); x.globalCompositeOperation = 'lighter';
  for (const s of list) { x.strokeStyle = F(Math.min(1, s.o * 1.4)); x.lineWidth = s.w; x.beginPath(); x.moveTo(s.p[0], s.p[1]); for (let k = 2; k < s.p.length; k += 2) x.lineTo(s.p[k], s.p[k + 1]); x.stroke(); }
  if (dots) for (const d of dots) { x.fillStyle = F(d.o); x.beginPath(); x.arc(d.x, d.y, d.r, 0, 7); x.fill(); }
  x.restore();
  x.save(); x.beginPath(); x.rect(-ri * 3, -ri * 3, ri * 6, ri * 6); x.moveTo(ri * .985, 0); x.arc(0, 0, ri * .985, 0, Math.PI * 2, true); x.closePath(); x.clip('evenodd');
  for (const s of list) { x.strokeStyle = H(Math.min(.9, s.o * 1.5)); x.lineWidth = s.w; x.beginPath(); x.moveTo(s.p[0], s.p[1]); for (let k = 2; k < s.p.length; k += 2) x.lineTo(s.p[k], s.p[k + 1]); x.stroke(); }
  if (dots) for (const d of dots) { x.fillStyle = H(d.o); x.beginPath(); x.arc(d.x, d.y, d.r, 0, 7); x.fill(); }
  x.restore();
}
function limbus(x, ri, G) {
  const g = x.createRadialGradient(0, 0, ri * .88, 0, 0, ri * 1.01); g.addColorStop(0, G(0)); g.addColorStop(1, G(.9));
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, ri * 1.01, 0, 7); x.fill();
}

function fibre(w, M, p, c) {
  const L = canvas(w), x = L.getContext('2d'), R = w / 2, ri = R * .6, rp = ri * .15, r = rng(M.seed ^ 0x9e3779b9), S = w / 1000;
  const { F, H, G } = c;
  const dens = (a) => 1 + M.da[0] * Math.sin(a * M.dk[0] + M.dp[0]) + M.da[1] * Math.sin(a * M.dk[1] + M.dp[1]);
  const pickA = () => { for (;;) { const a = r() * 6.28; if (r() * 1.7 < dens(a)) return a; } };
  const collU = (a) => .3 + .028 * Math.sin(a * M.k[0] + M.ph[0]) + .014 * Math.sin(a * M.k[1] + M.ph[1]);
  x.translate(R, R); x.lineCap = 'round'; x.lineJoin = 'round';
  x.fillStyle = G(1); x.beginPath(); x.arc(0, 0, ri, 0, 7); x.fill();
  const strand = (a0, u0, u1, amp, fq, ph, sl) => {
    amp *= p.wave;
    const n = Math.max(6, (u1 - u0) * 40 | 0); x.beginPath();
    for (let s = 0; s <= n; s++) {
      const u = u0 + (u1 - u0) * s / n, rr = rp + (ri - rp) * u, a = a0 + sl * u + amp * Math.sin(u * fq + ph) + amp * .45 * Math.sin(u * fq * 2.3 + ph * 1.7);
      s ? x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    x.stroke();
  };
  for (let q = 0; q < 1500 * p.density; q++) { const a = pickA(), u0 = r() * .25, u1 = u0 + .35 + r() * .6; x.strokeStyle = F(.1 + r() * .2); x.lineWidth = (.5 + r() * .7) * S; strand(a, u0, Math.min(1.02, u1), .02 + r() * .05, 6 + r() * 10, r() * 6.28, M.twist); }
  for (let q = 0; q < 700 * p.density; q++) { const a = pickA(), sl = (r() < .5 ? -1 : 1) * (.18 + r() * .22), u0 = .28 + r() * .3; x.strokeStyle = F(.18 + r() * .3); x.lineWidth = (.6 + r() * .9) * S; strand(a, u0, Math.min(1, u0 + .2 + r() * .45), .015 + r() * .03, 8 + r() * 8, r() * 6.28, sl + M.twist); }
  for (const q of M.cr) {
    const rr = rp + (ri - rp) * q.u, lw = (ri - rp) * q.s; x.save(); x.rotate(q.a);
    x.fillStyle = G(.85); x.beginPath(); x.ellipse(rr, 0, lw, rr * q.s * q.e * 1.2, 0, 0, 7); x.fill();
    x.strokeStyle = F(.45); x.lineWidth = 1.1 * S; x.stroke();
    for (let s = 0; s < 5; s++) { x.strokeStyle = F(.2 + r() * .25); x.lineWidth = .7 * S; const yy = (r() - .5) * rr * q.s * q.e * 1.6; x.beginPath(); x.moveTo(rr - lw * 1.1, yy * .3); x.quadraticCurveTo(rr, yy, rr + lw * 1.1, yy * .2); x.stroke(); }
    x.restore();
  }
  for (let q = 0; q < 520 * p.density; q++) {
    const a0 = pickA(), u0 = r() * .2, u1 = Math.min(1.04, u0 + (.3 + r() * .7) * Math.min(1.4, p.length)), amp = .02 + r() * .06, fq = 5 + r() * 9, ph = r() * 6.28, o = .25 + r() * .5, w0 = (1 + r() * 1.8) * S;
    for (let seg = 0; seg < 3; seg++) { const a = u0 + (u1 - u0) * seg / 3, b = u0 + (u1 - u0) * (seg + 1) / 3 + .01; x.strokeStyle = F(Math.min(1, o * 1.15) * (1 - seg * .25)); x.lineWidth = w0 * (1 - seg * .3); strand(a0, a, b, amp, fq, ph, M.twist); }
  }
  for (let q = 0; q < 70; q++) {
    const j = (r() - .5) * .06, f2 = 4 + (r() * 9 | 0), p2 = r() * 6.28; x.strokeStyle = F(.05 + r() * .1); x.lineWidth = (.8 + r() * 1.8) * S; x.beginPath();
    for (let s = 0; s <= 240; s++) { const a = s / 240 * 6.28, u = collU(a) + j + .012 * Math.sin(a * f2 + p2), rr = rp + (ri - rp) * u; s ? x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    x.stroke();
  }
  for (let q = 0; q < 260 * p.density; q++) { const a = pickA(), u = collU(a); x.strokeStyle = F(.12 + r() * .28); x.lineWidth = (.6 + r() * 1.1) * S; strand(a, u - .06 - r() * .05, u + .04 + r() * .08, .04 + r() * .06, 14 + r() * 10, r() * 6.28, 0); }
  limbus(x, ri, G);
  x.strokeStyle = F(.35); x.lineWidth = S; x.beginPath(); x.arc(0, 0, ri * .955, 0, 7); x.stroke();
  for (let q = 0; q < 800 * p.density; q++) { const a = pickA(), u1 = 1.02 + Math.pow(r(), 1.8) * .4 * dens(a) * p.length, amp = .01 + r() * .04; x.strokeStyle = H(.22 + r() * .45); x.lineWidth = (.5 + r()) * S; strand(a, .93, u1, amp, 7 + r() * 9, r() * 6.28, M.twist); }
  return L;
}

function wisp(w, M, p, c) {
  const L = canvas(w), x = L.getContext('2d'), R = w / 2, ri = R * .6, S = w / 1000, r = rng(M.seed ^ 0x51ed), u = ri / 1.5;
  x.translate(R, R); x.lineCap = 'round'; x.lineJoin = 'round';
  x.fillStyle = c.G(1); x.beginPath(); x.arc(0, 0, ri, 0, 7); x.fill();
  const rp = .35 * u, rc = 1.0 * u, ro = 2.0 * u;
  const crypts = Array.from({ length: 4 + (r() * 5 | 0) }, () => ({ a: r() * 6.28, w: .14 + r() * .2 }));
  const inC = (a) => crypts.some((q) => Math.abs(Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a))) < q.w);
  const list = [], NW = 2200 * p.density | 0;
  for (let i = 0; i < NW; i++) {
    const a0 = i / NW * 6.28 + (r() - .5) * .05, long = r() > .38;
    if (long && inC(a0) && r() > .15) continue;
    const r0 = rp + r() * .1 * u, r1 = long ? rc + .18 * u + r() * (ro - rc) * p.length : rc - .06 * u + r() * .32 * u, amp = (r() - .5) * (long ? .38 : .2) * p.wave, fq = 1.5 + r() * 2.5, ph = r() * 6.28, b = .1 + Math.pow(r(), 2) * .5, pts = [];
    for (let s = 0; s <= 18; s++) { const t = s / 18, rr = r0 + (r1 - r0) * t, a = a0 + Math.sin(t * fq * Math.PI + ph) * amp * t; pts.push(Math.cos(a) * rr, Math.sin(a) * rr); }
    list.push({ p: pts, o: b, w: (.6 + r() * .8) * S });
  }
  inkStrands(x, list, ri, c.F, c.H);
  limbus(x, ri, c.G);
  x.strokeStyle = c.F(.28); x.lineWidth = 2 * S; x.beginPath(); x.arc(0, 0, rc, 0, 7); x.stroke();
  return L;
}

function burst(w, M, p, c) {
  const L = canvas(w), x = L.getContext('2d'), R = w / 2, ri = R * .6, S = w / 1000, r = rng(M.seed ^ 0xb0b), u = ri / 1.7;
  x.translate(R, R); x.lineCap = 'round';
  x.fillStyle = c.G(1); x.beginPath(); x.arc(0, 0, ri, 0, 7); x.fill();
  const rp = .3 * u, rC = 1.05 * u, rM = 2.5 * u, list = [], dots = [];
  for (let i = 0; i < 1400 * p.density; i++) { const a = r() * 6.28, r0 = rp + r() * .08 * u, r1 = rC - .05 * u + r() * .14 * u, tw = (r() - .5) * .06 * p.wave * 2; list.push({ p: [Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a + tw) * r1, Math.sin(a + tw) * r1], o: .14 + r() * .4, w: (.6 + r() * .7) * S }); }
  const n = (600 + (r() * 240 | 0)) * p.density | 0;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.28 + (r() - .5) * .015, r0 = rC - .05 * u + r() * .1 * u, r1 = rC + .32 * u + Math.pow(r(), .72) * (rM - rC - .32 * u) * p.length, x1 = Math.cos(a) * r1, y1 = Math.sin(a) * r1;
    list.push({ p: [Math.cos(a) * r0, Math.sin(a) * r0, x1, y1], o: .2 + r() * .4, w: (.7 + r() * .6) * S }); dots.push({ x: x1, y: y1, r: (1.6 + r() * 1.6) * S, o: .55 + r() * .4 });
  }
  inkStrands(x, list, ri, c.F, c.H, dots);
  limbus(x, ri, c.G);
  x.strokeStyle = c.F(.4); x.lineWidth = 1.4 * S; x.beginPath(); x.arc(0, 0, rC, 0, 7); x.stroke();
  return L;
}

function stroma(w, M, p, c) {
  const N = Math.min(560, w), L = canvas(N), x = L.getContext('2d'), img = x.createImageData(N, N), d = img.data, sd = (M.seed % 997) * .37;
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + sd) * 43758.5453; return s - Math.floor(s); };
  const ns = (px, py) => { const i = Math.floor(px), j = Math.floor(py); let fx = px - i, fy = py - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const a = h(i, j), b = h(i + 1, j), cc = h(i, j + 1), e = h(i + 1, j + 1); return a + (b - a) * fx + (cc - a) * fy + (a - b - cc + e) * fx * fy; };
  const fbm = (px, py) => { let v = 0, a = .5; for (let k = 0; k < 5; k++) { v += a * ns(px, py); px *= 2.05; py *= 2.05; a *= .5; } return v; };
  const ss = (e0, e1, v) => { const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const k = 2 / (.6 * N) * .9, gr = c.ground, fb = c.fibreRGB;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const vx = (i - N / 2) * k * 1.04, vy = (j - N / 2) * k * 1.04, r = Math.hypot(vx, vy), o = (j * N + i) * 4;
    if (r > .98) { d[o + 3] = 0; continue; }
    if (r < .12) { d[o] = gr[0]; d[o + 1] = gr[1]; d[o + 2] = gr[2]; d[o + 3] = 255; continue; }
    const a = Math.atan2(vy, vx), wp = fbm(Math.cos(a) * 2.5 + r * 3, Math.sin(a) * 2.5 + r * 3), fi = fbm(a * 16 * p.density + wp * 1.4 * p.wave, r * 14 / p.length), ri2 = ss(.42, .78, fbm(a * 5 + wp * 2.2 * p.wave, r * 6.5 / p.length));
    const v = Math.min(1, fi * .85 + ri2 * .55), edge = ss(.98, .955, r), t = Math.min(1, .45 * ss(.18, .62, v) + .55 * ss(.62, .98, v)) * (ss(.98, .72, r) * .8 + .2);
    d[o] = gr[0] + (fb[0] - gr[0]) * t; d[o + 1] = gr[1] + (fb[1] - gr[1]) * t; d[o + 2] = gr[2] + (fb[2] - gr[2]) * t; d[o + 3] = 255 * edge;
  }
  x.putImageData(img, 0, 0);
  if (N === w) return L;
  const B = canvas(w), bx = B.getContext('2d'); bx.imageSmoothingQuality = 'high'; bx.drawImage(L, 0, 0, w, w); return B;
}

export const PATTERNS = { fibre, wisp, burst, stroma };

/** colours: { fibre, hair, ground } as [r,g,b,a]. */
export function makeLayer(pattern, w, M, p, colours) {
  const c = {
    F: (a) => rgba(colours.fibre, a), H: (a) => rgba(colours.hair, a), G: (a) => rgba(colours.ground, a),
    ground: colours.ground, fibreRGB: colours.fibre,
  };
  return (PATTERNS[pattern] || fibre)(w, M, p, c);
}
