import { FuiElement, define, injectCSS } from '../core/base.js';
import { frame, still } from '../core/loop.js';
import { watchVisible } from '../core/svg.js';
import { SHEETS } from './sheet-notes.js';

const NAMES = Object.keys(SHEETS);
const load = {
  eye: () => import('../objects/eye.js'),
  spine: () => import('../objects/spine.js'),
  'plated-disc': () => import('../objects/plated-disc.js'),
  reliquary: () => import('../objects/reliquary.js'),
  'memory-rotor': () => import('../objects/memory-rotor.js'),
  'forge-gimbal': () => import('../objects/forge-gimbal.js'),
  aquarium: () => import('../objects/aquarium.js'),
  'armoured-rotor': () => import('../objects/armoured-rotor.js'),
  'brass-rotor': () => import('../objects/brass-rotor.js'),
  'clockwork-orb': () => import('../objects/clockwork-orb.js'),
  'hex-orb': () => import('../objects/hex-orb.js'),
};
const CSS = `
fui-sheet{display:block;position:relative;width:100%;background:var(--fui-surface);color:var(--fui-ink);overflow:hidden}
fui-sheet[paper=black]{--fui-surface:#000;--fui-ink:#fff;--fui-dim:rgba(255,255,255,.7);--fui-line:rgba(255,255,255,.4)}
fui-sheet[paper=blue]{--fui-surface:#0c2f63;--fui-ink:#eef5ff;--fui-dim:rgba(238,245,255,.78);--fui-line:rgba(238,245,255,.45)}
fui-sheet[paper=white]{--fui-surface:#f3f1ea;--fui-ink:#14171b;--fui-dim:rgba(20,23,27,.74);--fui-line:rgba(20,23,27,.45)}
fui-sheet>.box{position:absolute}
fui-sheet>.box>*{position:absolute;inset:0;width:100%;height:100%}
fui-sheet>.ink{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
fui-sheet>.box.round{clip-path:circle(50%)}
fui-sheet svg *{vector-effect:non-scaling-stroke}
fui-sheet .a,fui-sheet .b,fui-sheet .c,fui-sheet .chain,fui-sheet .dash{fill:none;stroke:var(--fui-ink);stroke-width:1}
fui-sheet .a{stroke-width:1.6}
fui-sheet .c{stroke:var(--fui-line)}
fui-sheet .chain{stroke:var(--fui-dim);stroke-dasharray:14 4 2 4}
fui-sheet .dash{stroke-dasharray:5 4}
fui-sheet .tip{fill:var(--fui-ink);stroke:none}
fui-sheet .over{fill:var(--fui-surface);stroke:var(--fui-ink);stroke-width:1}
fui-sheet text{fill:var(--fui-ink);font-family:var(--fui-font-mono);paint-order:stroke;stroke:var(--fui-surface);stroke-width:4;stroke-linejoin:round}
fui-sheet .name{font-family:var(--fui-font-display);font-weight:600;stroke:none}
fui-sheet .dim{fill:var(--fui-dim)}
`;
/* Two arrangements of the same drawing: one for a desk and one for a phone. Everything is in drawing units. */
const WIDE = {
  W: 1600,
  H: 1130,
  main: [700, 512, 744],
  text: 15,
  big: 40,
  detail: [196, 790, 138],
  section: [1228, 62, 330],
  side: [1228, 500, 330],
  axes: [186, 214, 104],
  strip: 996,
  labels: { left: [262, 484, 640], right: [1092, 170, 880] },
};
const TALL = {
  W: 1000,
  H: 1850,
  main: [500, 500, 836],
  text: 25,
  big: 54,
  detail: [252, 1346, 176],
  section: [560, 1170, 352],
  strip: 1628,
  list: 1034,
};
const M = 36;
const D = Math.PI / 180;
const f = (v) => v.toFixed(1);
const line = (x1, y1, x2, y2, c = 'b') => `<path class="${c}" d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}"/>`;
const text = (x, y, s, size, more = '') => `<text x="${f(x)}" y="${f(y)}" font-size="${size}" ${more}>${s}</text>`;
const tip = (x, y, a, s = 9) =>
  `M${f(x)} ${f(y)}L${f(x - Math.cos(a - 0.3) * s)} ${f(y - Math.sin(a - 0.3) * s)}L${f(x - Math.cos(a + 0.3) * s)} ${f(y - Math.sin(a + 0.3) * s)}Z`;

/** Keep only the circle that fits in a canvas. */
function disc(canvas) {
  const g = canvas.getContext('2d'),
    r = canvas.width / 2;
  g.globalCompositeOperation = 'destination-in';
  g.beginPath();
  g.arc(r, r, r, 0, 7);
  g.fill();
  g.globalCompositeOperation = 'source-over';
}

const pick = (t) => {
  const { fontFamily, fontWeight, fill, stroke } = getComputedStyle(t);
  return { family: fontFamily, weight: fontWeight, fill, halo: stroke };
};

export class FuiSheet extends FuiElement {
  /** The gallery wall shows this picture, so that it does not have to build a model. */
  static still = 'sheet';
  static meta = {
    tag: 'fui-sheet',
    category: 'scene',
    job: 'screen',
    summary:
      'An engineering drawing of a 3D piece, ruled live from the model: a main view you can turn, a section with the cut hatched, a side view, a magnified detail, part names, and dimensions measured as it moves.',
    example: '<fui-sheet piece="eye" paper="black"></fui-sheet>',
    props: {
      piece: { type: 'enum', options: NAMES, default: 'eye', summary: 'The 3D piece to draw.' },
      paper: {
        type: 'enum',
        options: ['black', 'blue', 'white', 'theme'],
        default: 'black',
        summary: 'Paper and ink. Theme takes both from the page.',
      },
      notes: { type: 'boolean', default: true, summary: 'Show part names, dimensions and degrees.' },
    },
  };
  mount() {
    injectCSS('sheet', CSS);
    if (!this.hasAttribute('paper')) this.setAttribute('paper', this.get('paper'));
    this._see = watchVisible(this);
    this._ro = new ResizeObserver(() => {
      if ((this.offsetWidth < 760 ? TALL : WIDE) !== this._L) this._build();
      this.invalidate();
    });
    this._build();
    this._ro.observe(this);
    this._un = frame(() => this._tick());
  }
  unmount() {
    this._un();
    this._ro.disconnect();
    this._see.stop();
    this.innerHTML = '';
    this._L = null;
  }
  propChanged(name) {
    if (!this._L) return;
    if (name === 'paper') this.piece3d?.themeChanged();
    this._build(name === 'paper' ? this.piece3d : null);
  }
  themeChanged() {
    this._all = true;
  }

  async _build(keep) {
    const id = SHEETS[this.get('piece')] ? this.get('piece') : 'eye',
      S = SHEETS[id],
      L = (this._L = this.offsetWidth < 760 ? TALL : WIDE),
      { W, H } = L,
      token = (this._token = {});
    this._S = S;
    this._n = 0;
    this._at = this._mm = this._size = null;
    this.style.aspectRatio = `${W}/${H}`;
    const box = (name, x, y, s) =>
      `<div class="box ${name}" style="left:${(x / W) * 100}%;top:${(y / H) * 100}%;width:${(s / W) * 100}%;height:${(s / H) * 100}%"></div>`;
    const [mx, my, ms] = L.main,
      [dx, dy, dr] = L.detail;
    const svg = (cls, body) => `<svg class="ink ${cls}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${body}</svg>`;
    this.innerHTML =
      svg('under', this._under(L)) +
      box(S.round ? 'main round' : 'main', mx - ms / 2, my - ms / 2, ms) +
      box('detail', dx - dr, dy - dr, dr * 2) +
      box('section', ...L.section) +
      (L.side ? box('side', ...L.side) : '') +
      svg('over', this._over(L, S, NAMES.indexOf(id)) + '<g data-live></g>');
    this._live = this.querySelector('[data-live]');
    for (const n of ['detail', 'section', 'side']) {
      const c = document.createElement('canvas');
      this.querySelector(`.${n}`)?.append(c);
      this[`_${n}`] = c;
    }
    let el = keep;
    if (!el) {
      await load[id]();
      if (token !== this._token || !this.isConnected) return;
      el = document.createElement(`fui-${id}`);
      for (const [k, v] of Object.entries({ finish: 'drawing', zoom: S.zoom || 0.86, detail: 'fine', ...S.attrs }))
        el.setAttribute(k, v);
      el.style.setProperty(`--fui-${id}-size`, '100%');
      // a piece that is ready before the page is looked at still has to fill its other views
      el.addEventListener('fui-ready', () => this.invalidate());
    }
    this.piece3d = el;
    this.querySelector('.main').append(el);
    this.invalidate();
  }

  /** What lies under the drawing: the frame with its zones, the degree ring and the centre lines. */
  _under({ W, H, main: [x, y, s], text: t }) {
    let o = `<rect class="a" x="${M}" y="${M}" width="${W - 2 * M}" height="${H - 2 * M}"/>`;
    const nx = W > 1200 ? 8 : 4,
      ny = W > 1200 ? 6 : 8,
      small = t * 0.8;
    for (let i = 0; i < nx; i++) {
      const p = M + ((W - 2 * M) / nx) * i;
      if (i) o += line(p, 14, p, M) + line(p, H - M, p, H - 14);
      for (const q of [M - 10, H - 12])
        o += text(p + (W - 2 * M) / nx / 2, q, i + 1, small, 'text-anchor="middle" class="dim"');
    }
    for (let i = 0; i < ny; i++) {
      const p = M + ((H - 2 * M) / ny) * i;
      if (i) o += line(14, p, M, p) + line(W - M, p, W - 14, p);
      for (const q of [18, W - 18])
        o += text(q, p + (H - 2 * M) / ny / 2 + small / 3, 'ABCDEFGH'[i], small, 'text-anchor="middle" class="dim"');
    }
    const r = s / 2;
    o += `<circle class="c" cx="${x}" cy="${y}" r="${r}"/>`;
    let ticks = '';
    for (let a = 0; a < 360; a += 5) {
      const q = r - (a % 30 ? (a % 10 ? 4 : 8) : 15),
        c = Math.cos(a * D),
        n = Math.sin(a * D);
      ticks += `M${f(x + c * r)} ${f(y + n * r)}L${f(x + c * q)} ${f(y + n * q)}`;
    }
    return `${o}<path class="c" d="${ticks}"/>${line(x - r - 18, y, x + r + 18, y, 'chain')}`;
  }

  /** What is written once: captions, the title strip and the marks round the section line. */
  _over(L, S, n) {
    const { W, H, main, text: t, big, detail, section, side, axes, strip, list } = L,
      [x, y, s] = main,
      r = s / 2,
      cap = (cx, cy, a, b) =>
        text(cx, cy, a, t, 'text-anchor="middle" font-weight="500"') +
        text(cx, cy + t * 1.35, b, t, 'text-anchor="middle" class="dim"');
    // the cutting plane: a chain line with an arrow at each end, showing which way the section looks
    let o = line(x, y - r - 26, x, y + r + 26, 'chain');
    for (const q of [y - r - 24, y + r + 24])
      o +=
        line(x, q - 11, x, q + 11, 'a') +
        line(x, q, x - 34, q) +
        `<path class="tip" d="${tip(x - 38, q, Math.PI, 12)}"/>` +
        text(x - 46, q + t * 0.36, 'A', t * 1.25, 'text-anchor="end" font-weight="500"');
    o += cap(section[0] + section[2] / 2, section[1] + section[2] + t * 1.7, 'SECTION A-A', S.cut);
    o += cap(
      detail[0],
      detail[1] + detail[2] + t * 1.7,
      `DETAIL B, ${((s / (S.detail[3] * s)) * ((detail[2] * 2) / s)).toFixed(1)} : 1`,
      S.detail[0],
    );
    o += `<circle class="a" cx="${detail[0]}" cy="${detail[1]}" r="${detail[2]}"/>`;
    if (side) {
      o += cap(side[0] + side[2] / 2, side[1] + side[2] + t * 1.7, 'SIDE VIEW', 'Same piece, a quarter turn');
      o += cap(axes[0], axes[1] + axes[2] + t * 2.2, 'VIEW', 'Drag the piece to turn it');
    }
    if (list && this.get('notes'))
      S.parts.forEach(([name], i) => {
        const px = i % 2 ? 520 : 76,
          py = list + 14 + Math.floor(i / 2) * 44;
        o += `<circle class="b" cx="${px}" cy="${py}" r="16"/>${text(px, py + 7, i + 1, 20, 'text-anchor="middle"')}${text(px + 28, py + 8, name, name.length > 20 ? 21 : 24)}`;
      });
    // the title strip
    const h = H - M - strip,
      ref = `${String(n + 1).padStart(2, '0')} / ${NAMES.length}`,
      cells = [
        ['Height', `${S.tall} mm`],
        ['Projection', 'Perspective'],
        ['Sheet', ref],
      ];
    o += line(M, strip, W - M, strip, 'a');
    if (W > 1200) {
      o += text(M + 24, strip + h * 0.62, S.name, big, 'class="name"');
      o +=
        line(620, strip, 620, H - M) +
        text(644, strip + 30, 'Description', t * 0.85, 'class="dim"') +
        text(644, strip + 62, S.kind, 18);
      cells.forEach(([a, b], i) => {
        const cx = 1100 + i * 156;
        o +=
          line(cx, strip, cx, H - M) +
          text(cx + 18, strip + 30, a, t * 0.85, 'class="dim"') +
          text(cx + 18, strip + 62, b, 18);
      });
    } else {
      o += text(M + 26, strip + 62, S.name, big, 'class="name"') + text(M + 26, strip + 102, S.kind, 25, 'class="dim"');
      o += line(M, strip + 122, W - M, strip + 122);
      cells.forEach(([a, b], i) => {
        const cx = M + i * 310;
        o += (i ? line(cx, strip + 122, cx, H - M) : '') + text(cx + 26, strip + 158, i === 1 ? b : `${a} ${b}`, 25);
      });
    }
    return o;
  }

  /** The place on the sheet of a point in the model. */
  _put(p) {
    const e = this.piece3d.seen.toScreen.elements,
      [x, y, s] = this._L.main,
      w = e[3] * p.x + e[7] * p.y + e[11] * p.z + e[15];
    return [
      x + ((e[0] * p.x + e[4] * p.y + e[8] * p.z + e[12]) / w) * (s / 2),
      y - ((e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13]) / w) * (s / 2),
    ];
  }
  /** Find how big the drawing is by looking at it: the edges of the ink, from 0 to 1. */
  _measure() {
    const N = 200,
      g = (this._look ||= Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d', {
        willReadFrequently: true,
      }));
    g.clearRect(0, 0, N, N);
    g.drawImage(this.piece3d._cv, 0, 0, N, N);
    const px = g.getImageData(0, 0, N, N).data,
      b = [N, N, 0, 0];
    for (let i = 3; i < px.length; i += 4)
      if (px[i] > 40) {
        const n = (i - 3) / 4,
          x = n % N,
          y = (n / N) | 0;
        b[0] = Math.min(b[0], x);
        b[1] = Math.min(b[1], y);
        b[2] = Math.max(b[2], x + 1);
        b[3] = Math.max(b[3], y + 1);
      }
    if (b[2]) this._size = b.map((v) => v / N);
  }
  /** Draw one of the other views of the piece. */
  _view(canvas, more, round) {
    const el = this.piece3d,
      w = canvas.offsetWidth;
    if (!w) return null;
    const N = Math.round(w * (this.pixelRatio || Math.min(devicePixelRatio || 1, 2)));
    let info = null;
    el._kit.paint(canvas, N, N, (R) => {
      info = el._trace(R, N, N, { px: N / w, ...more });
    });
    if (round) disc(canvas);
    return info;
  }
  _tick() {
    if (still() || (this._see.on && !this._held)) this._ink();
  }
  update() {
    this._ink(true);
  }
  /** Bring every view and note up to date. The main view moves on its own; the others take turns, so a sheet costs about two pieces. */
  _ink(all = this._all) {
    const el = this.piece3d,
      S = this._S;
    if (!el?._live || !el.seen) {
      // with reduced motion nothing else would ask again
      if (still() && el) setTimeout(() => this.isConnected && this.invalidate(), 200);
      return;
    }
    this._all = false;
    const n = this._n++,
      z = S.zoom || 0.86,
      on = (v) => 0.5 + (v - 0.5) * z;
    if (!this._at) {
      const spots = [...S.parts, S.detail].map(([, x, y]) => [on(x), on(y)]);
      this._at = this._view(this._detail, { probe: spots }).points;
      all = true;
    }
    const [mx, my, ms] = this._L.main,
      B = this._put(this._at.at(-1)),
      size = S.detail[3] * z,
      aside = { view: { x: 0.5, y: 0.5, size: S.across || 0.8 }, weight: 0.72, tone: 0.6 };
    if (all || n % 2 === 0)
      this._view(
        this._detail,
        { view: { x: 0.5 + (B[0] - mx) / ms, y: 0.5 + (B[1] - my) / ms, size }, weight: 1.15 },
        true,
      );
    if (all || n % 8 === 1) this._view(this._section, { ...aside, look: { yaw: (S.from ?? 90) * D }, cut: true });
    if (this._side && (all || n % 8 === 5)) this._view(this._side, { ...aside, look: { yaw: 90 * D } });
    if (all || n % 20 === 3) this._measure();
    this._live.innerHTML = this._marks(B, (size * ms) / 2);
  }

  /** What moves: leaders to the parts, the ring round the detail, the dimensions and the three axes. */
  _marks([bx, by], br) {
    const L = this._L,
      S = this._S,
      { main, text: t, detail, axes, labels } = L,
      [x, y, s] = main,
      r = s / 2,
      V = this.piece3d._V,
      note = this.get('notes');
    // the detail, ringed where it is and tied to its enlargement
    const a = Math.atan2(detail[1] - by, detail[0] - bx),
      ca = Math.cos(a),
      sa = Math.sin(a);
    let o = `<circle class="b" cx="${f(bx)}" cy="${f(by)}" r="${f(br)}"/>${line(bx + ca * br, by + sa * br, detail[0] - ca * detail[2], detail[1] - sa * detail[2], 'dash')}`;
    o += text(bx + br * 0.75 + 6, by - br * 0.75, 'B', t * 1.25, 'font-weight="500"');
    if (axes) o += this._axes(axes, V, t);
    if (!note) return o;

    const spots = S.parts.map(([name], i) => ({ name, i, p: this._put(this._at[i]) }));
    if (labels)
      for (const [side, dir] of [
        ['left', -1],
        ['right', 1],
      ]) {
        const [lx, from, to] = labels[side],
          room = to - from,
          mine = this._sides(spots, side).sort((p, q) => p.p[1] - q.p[1]);
        let last = from - 99;
        mine.forEach((m, k) => {
          const left = mine.length - 1 - k,
            ly = Math.min(to - left * 44, Math.max(last + 44, from, Math.min(from + room, m.p[1])));
          last = ly;
          o += `<path class="b" d="M${lx} ${f(ly)}h${-dir * 18}L${f(m.p[0])} ${f(m.p[1])}"/><circle class="tip" cx="${f(m.p[0])}" cy="${f(m.p[1])}" r="3.2"/>`;
          const words = m.name.split(', ');
          words.forEach((w, j) => {
            o += text(lx + dir * 7, ly + 5 + j * 19, w, t, dir < 0 ? 'text-anchor="end"' : '');
          });
        });
      }
    else
      for (const { i, p } of spots) {
        // out from the middle, and in again if that would leave the ring
        const b = Math.atan2(p[1] - y, p[0] - x) || -1,
          far = Math.hypot(p[0] - x, p[1] - y),
          q = far > r - 70 ? far - 62 : far + 62,
          cx = x + Math.cos(b) * q,
          cy = y + Math.sin(b) * q;
        o += `${line(p[0], p[1], cx, cy)}<circle class="tip" cx="${f(p[0])}" cy="${f(p[1])}" r="4"/><circle class="over" cx="${f(cx)}" cy="${f(cy)}" r="17"/>${text(cx, cy + 7, i + 1, 21, 'text-anchor="middle" stroke="none"')}`;
      }
    return o + this._dims(t);
  }
  /** Which side each label goes to. Settled once, so a label never jumps across while the piece turns. */
  _sides(spots, side) {
    if (!this._home || this._home.of !== this._at) {
      const row = [...spots].sort((p, q) => p.p[0] - q.p[0]);
      this._home = { of: this._at, left: new Set(row.slice(0, Math.floor(row.length / 2)).map((m) => m.i)) };
    }
    return spots.filter((m) => this._home.left.has(m.i) === (side === 'left'));
  }
  /** Width and height of what is drawn, measured from the ink. */
  _dims(t) {
    if (!this._size || this._S.round) return '';
    const [x, y, s] = this._L.main,
      { unit } = this.piece3d.seen,
      [l, u, r, d] = this._size.map((v, i) => (i % 2 ? y : x) - s / 2 + v * s);
    this._mm ||= this._S.tall / ((d - u) * unit);
    const mm = (v) => Math.round(v * unit * this._mm),
      by = y + s / 2 + (this._L.labels ? 52 : 62),
      mid = l + (r - l) * 0.72;
    let o =
      line(l, Math.min(by - 22, y + s * 0.3), l, by + 8, 'c') + line(r, Math.min(by - 22, y + s * 0.3), r, by + 8, 'c');
    o += line(l, by, r, by) + `<path class="tip" d="${tip(l, by, Math.PI)}${tip(r, by, 0)}"/>`;
    o += text(mid, by + t * 0.36, mm(r - l), t * 1.1, 'text-anchor="middle"');
    return o;
  }
  /** Three rings for yaw, pitch and roll, standing as the piece stands, with its angles. */
  _axes([cx, cy, r], V, t) {
    const yaw = V.yaw + 0.6,
      pit = V.pit + 0.35,
      cyw = Math.cos(yaw),
      syw = Math.sin(yaw),
      cp = Math.cos(pit),
      sp = Math.sin(pit);
    const to = (a, b, c) => {
      const X = a * cyw - c * syw,
        Z = a * syw + c * cyw;
      return [cx + X * r, cy - (b * cp - Z * sp) * r, b * sp + Z * cp];
    };
    let o = '';
    const ring = (at) => {
      let near = '',
        far = '',
        was = null;
      for (let i = 0; i <= 48; i++) {
        const [x, y, z] = at((i / 48) * 2 * Math.PI);
        if (was) {
          const seg = `M${f(was[0])} ${f(was[1])}L${f(x)} ${f(y)}`;
          if (z + was[2] >= 0) near += seg;
          else if (i % 2) far += seg;
        }
        was = [x, y, z];
      }
      o += `<path class="b" d="${near}"/><path class="c" d="${far}"/>`;
    };
    const q = 0.72;
    ring((a) => to(Math.cos(a) * q, 0, Math.sin(a) * q));
    ring((a) => to(0, Math.cos(a) * q, Math.sin(a) * q));
    ring((a) => to(Math.cos(a) * q, Math.sin(a) * q, 0));
    for (const [v, name] of [
      [[0, 1, 0], 'YAW'],
      [[1, 0, 0], 'PITCH'],
      [[0, 0, 1], 'ROLL'],
    ]) {
      const e = to(...v),
        b = to(...v.map((k) => -k));
      o += line(b[0], b[1], e[0], e[1], 'chain');
      if (Math.hypot(e[0] - cx, e[1] - cy) > 12)
        o += `<path class="tip" d="${tip(e[0], e[1], Math.atan2(e[1] - cy, e[0] - cx))}"/>`;
      o += text(
        e[0] + (e[0] < cx ? -8 : 8),
        e[1] + (name === 'YAW' ? -8 : 5),
        name,
        t * 0.9,
        e[0] < cx ? 'text-anchor="end"' : '',
      );
    }
    const deg = (v) => `${v < -0.5 ? '−' : ''}${Math.abs(Math.round(v))}°`;
    return (
      o +
      text(
        cx,
        cy + r + t * 5.2,
        `yaw ${deg(((((V.yaw / D + 180) % 360) + 360) % 360) - 180)}  pitch ${deg(V.pit / D)}`,
        t,
        'text-anchor="middle"',
      )
    );
  }
  /** Stop or restart every view, leaving the last picture. */
  hold(on = true) {
    this._held = on;
    this.piece3d?.hold(on);
  }
  /** The sheet as a canvas this many pixels wide. Every view is drawn again at that size, so nothing is enlarged. */
  async picture(width = 3200) {
    const el = this.piece3d,
      was = this._held;
    if (!el?._live) return null;
    const { toCanvas } = await import('../core/export.js'),
      scale = width / this.offsetWidth,
      size = (ratio) => {
        this.pixelRatio = el.pixelRatio = ratio;
        el.render(0);
        if (ratio && this._S.round) disc(el._cv);
        this._ink(true);
      };
    this.hold();
    size(Math.min(scale, 2000 / el.offsetWidth));
    // an exported drawing cannot reach the page's fonts, so the words are set on the canvas afterwards
    const words = [...this.querySelectorAll('svg text')].map((t) => ({
      t,
      up: t.parentNode,
      next: t.nextSibling,
      css: pick(t),
    }));
    for (const { t } of words) t.remove();
    let c;
    try {
      c = await toCanvas(this, { scale });
    } finally {
      for (const { t, up, next } of words.reverse()) up.insertBefore(t, next);
      size(0);
      this.hold(!!was);
    }
    const g = c.getContext('2d'),
      k = c.width / this._L.W;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.lineJoin = 'round';
    for (const { t, css } of words.reverse()) {
      g.font = `${css.weight} ${t.getAttribute('font-size')}px ${css.family}`;
      g.textAlign = { middle: 'center', end: 'right' }[t.getAttribute('text-anchor')] || 'left';
      const at = [t.textContent, +t.getAttribute('x'), +t.getAttribute('y')];
      if (css.halo !== 'none') {
        g.strokeStyle = css.halo;
        g.lineWidth = 4;
        g.strokeText(...at);
      }
      g.fillStyle = css.fill;
      g.fillText(...at);
    }
    return c;
  }
}
define(FuiSheet);
