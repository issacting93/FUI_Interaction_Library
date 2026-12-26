import { FuiElement, define, injectCSS } from '../core/base.js';
import { METAL } from '../core/metal.js';

const CSS = `
fui-bezel{display:block;position:relative;${METAL};padding:var(--fui-bezel-margin,28px);color:var(--fui-ink)}
fui-bezel>svg.bz{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}
fui-bezel .o{fill:var(--m1);stroke:var(--m3)}fui-bezel .r{fill:var(--m0);stroke:var(--m0)}fui-bezel .b{fill:var(--m1);stroke:var(--m3)}
fui-bezel .g0{stop-color:var(--m3)}fui-bezel .g1{stop-color:var(--m1)}fui-bezel .g2{stop-color:var(--m0)}
fui-bezel .rib{fill:var(--m2);stroke:var(--m0)}fui-bezel .live{fill:var(--fui-signal);stroke:var(--m0)}fui-bezel .t{fill:none;stroke:var(--m4)}
fui-bezel .e{fill:none;stroke:var(--m0)}
fui-bezel>.in{position:relative;height:100%}
`;
let uid = 0;
/** The border path is rebuilt from the element's size, so corners never stretch. Ported from the Memory Archive's machined frame. */
export class FuiBezel extends FuiElement {
  static meta = {
    tag: 'fui-bezel',
    category: 'mark',
    job: 'frame',
    summary:
      'A machined metal border with chamfered corners, ribs and side bolts. The corners keep their shape at any size. Put a whole page or one panel inside.',
    example: '<fui-bezel style="width:320px;height:200px"><p style="margin:12px">Content</p></fui-bezel>',
    props: {
      margin: { type: 'number', min: 16, max: 60, step: 1, default: 28, summary: 'Border thickness in px.' },
      live: { type: 'boolean', default: true, summary: 'Light the right-hand bolt in the signal colour.' },
    },
  };
  mount() {
    injectCSS('bezel', CSS);
    if (!this.querySelector(':scope>.in')) {
      const d = document.createElement('div');
      d.className = 'in';
      d.append(...this.childNodes);
      this.append(d);
    }
    this._id = 'bz' + ++uid;
    this._ro = new ResizeObserver(() => this.invalidate());
    this._ro.observe(this);
  }
  unmount() {
    this._ro?.disconnect();
  }
  update() {
    const m = this.get('margin'),
      W = this.offsetWidth,
      H = this.offsetHeight;
    if (!W || !H) return;
    this.style.setProperty('--fui-bezel-margin', m + 'px');
    const f = (n) => n.toFixed(1),
      mid = H / 2,
      k = m / 114,
      sw = (v) => `stroke-width="${f(Math.max(0.6, v * k))}"`,
      poly = (p) => 'M' + p.map((q) => q.map(f).join(' ')).join('L') + 'Z';
    const oct = (i, c) =>
      poly([
        [i + c, i],
        [W - i - c, i],
        [W - i, i + c],
        [W - i, H - i - c],
        [W - i - c, H - i],
        [i + c, H - i],
        [i, H - i - c],
        [i, i + c],
      ]);
    const c = 0.67 * m,
      cut = 0.41 * m,
      notch = 0.165 * m,
      soft = 0.1 * m,
      half = Math.min(0.104 * H, mid - c - cut - soft);
    const plate = poly([
      [c + cut, c],
      [W - c - cut, c],
      [W - c, c + cut],
      [W - c, mid - half - soft],
      [W - c - notch, mid - half],
      [W - c - notch, mid + half],
      [W - c, mid + half + soft],
      [W - c, H - c - cut],
      [W - c - cut, H - c],
      [c + cut, H - c],
      [c, H - c - cut],
      [c, mid + half + soft],
      [c + notch, mid + half],
      [c + notch, mid - half],
      [c, mid - half - soft],
      [c, c + cut],
    ]);
    const hole = oct(m, 0.32 * m),
      t = 0.387 * m,
      tri = 0.314 * m,
      corners = [
        [t, t, 1, 1],
        [W - t, t, -1, 1],
        [t, H - t, 1, -1],
        [W - t, H - t, -1, -1],
      ];
    const rib = (x, y, w, h) =>
        `<rect class="rib" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(0.026 * m)}" ${sw(1)}/>`,
      r = 0.342 * m,
      rh = 0.105 * m;
    const bolt = (x, on) =>
      `<circle class="b" cx="${f(x)}" cy="${f(mid)}" r="${f(0.3 * m)}" ${sw(1.7)}/><circle class="r" cx="${f(x)}" cy="${f(mid)}" r="${f(0.2 * m)}"/><circle class="${on ? 'live' : 'rib'}" cx="${f(x)}" cy="${f(mid)}" r="${f(0.094 * m)}" ${sw(1)}/>`;
    const id = this._id;
    this.querySelector(':scope>svg.bz')?.remove();
    this.insertAdjacentHTML(
      'afterbegin',
      `<svg class="bz" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>
      <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop class="g0" offset="0"/><stop class="g1" offset=".32"/><stop class="g2" offset="1"/></linearGradient>
      <mask id="${id}m"><rect width="${W}" height="${H}" fill="white"/><path d="${hole}" fill="black"/>${corners
        .map(
          ([x, y, a, b]) =>
            `<path d="${poly([
              [x, y],
              [x + a * tri, y],
              [x, y + b * tri],
            ])}" fill="black"/>`,
        )
        .join('')}</mask></defs>
      <g mask="url(#${id}m)"><rect class="o" width="${W}" height="${H}" style="fill:url(#${id}g)" ${sw(1.7)}/><path class="r" d="${oct(0.5 * m, 0.24 * m)}" ${sw(2)}/><path class="b" d="${plate}" style="fill:url(#${id}g)" ${sw(1.5)}/>
      ${rib(0.254 * W, r, 0.492 * W, rh)}${rib(0.254 * W, H - r - rh, 0.492 * W, rh)}${[0.174, 0.617].map((y) => rib(r, y * H, rh, 0.208 * H) + rib(W - r - rh, y * H, rh, 0.208 * H)).join('')}${bolt(t, false)}${bolt(W - t, this.get('live'))}</g>
      ${corners
        .map(
          ([x, y, a, b]) =>
            `<path class="t" d="${poly([
              [x, y],
              [x + a * tri, y],
              [x, y + b * tri],
            ])}" ${sw(1.7)} stroke-linejoin="round"/>`,
        )
        .join('')}<path class="e" d="${hole}" ${sw(2.6)}/></svg>`,
    );
  }
}
define(FuiBezel);
