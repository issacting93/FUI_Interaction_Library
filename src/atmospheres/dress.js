import { FuiElement, define, injectCSS } from '../core/base.js';
import { drawDress } from '../gen/dress.js';

const CSS = `
fui-dress{position:absolute;inset:0;display:block;pointer-events:none;z-index:0;color:var(--fui-ink)}
fui-dress svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
fui-dress :is(.k,.kh,.hv,.tr,.bk,.bd,.cb,.ck){fill:none;stroke:currentColor}
fui-dress .k{stroke-width:var(--fui-stroke-hair);stroke-opacity:.62}
fui-dress .kh{stroke-width:var(--fui-stroke-regular)}
fui-dress .hv{stroke-width:var(--fui-stroke-heavy);stroke-linecap:butt;stroke-linejoin:miter}
fui-dress .tr{stroke-width:var(--fui-stroke-heavy);stroke-linejoin:round}
fui-dress .ck{stroke:var(--fui-surface)}
fui-dress .tb{stroke-width:calc(var(--fui-stroke-heavy) + 1px);stroke-dasharray:1.4 10;opacity:.65}
fui-dress .bd{stroke-opacity:var(--fui-plate);stroke-linejoin:miter}
fui-dress .cb{stroke-width:5;stroke-dasharray:4 2;stroke-opacity:.55}
fui-dress .kf{fill:currentColor}fui-dress .pf{fill:currentColor;fill-opacity:var(--fui-plate)}fui-dress .sf{fill:var(--fui-surface)}
fui-dress .bk{stroke:var(--fui-signal-2);stroke-width:2}fui-dress .bk.th{stroke-width:1.5}
fui-dress .bf{fill:var(--fui-signal-2);fill-opacity:1}fui-dress .cf{fill:var(--fui-signal-3)}
fui-dress .t{fill:currentColor;fill-opacity:.7;font-family:var(--fui-font-mono);letter-spacing:.16em;text-transform:uppercase}
`;
export class FuiDress extends FuiElement {
  static meta = {
    tag: 'fui-dress',
    category: 'atmosphere',
    job: 'mood',
    summary:
      'The structure behind a screen. It measures its siblings and draws to fit them: a toned plate with heavy corners behind every [data-fui-panel], a beaded trace and capsules round the [data-fui-hero], leaders from each panel to the hero, and field detail only where there is empty room. Mark top and bottom bars with data-fui-bar. Detail 1 draws nothing.',
    example:
      '<div style="position:relative;height:300px;background:var(--fui-surface)"><fui-dress seed="ARC-01"></fui-dress><div data-fui-hero="round" style="position:absolute;left:50%;top:50%;width:150px;height:150px;transform:translate(-50%,-50%)"></div><div data-fui-panel="Log" style="position:absolute;left:12px;top:70px;width:110px;height:160px"></div></div>',
    props: {
      seed: {
        type: 'string',
        default: 'DRESS-01',
        summary: 'Any text. The same seed and layout draw the same dressing.',
      },
      detail: {
        type: 'number',
        min: 1,
        max: 3,
        step: 1,
        default: 3,
        summary: '1 off, 2 plates, trace and leaders, 3 adds field detail in the empty areas.',
      },
      pad: {
        type: 'number',
        min: 0,
        max: 40,
        step: 1,
        default: 0,
        summary: 'Extra room in px between a panel and its plate.',
      },
    },
  };
  mount() {
    injectCSS('dress', CSS);
    this.setAttribute('aria-hidden', 'true');
    this._ro = new ResizeObserver(() => this.invalidate());
    this._ro.observe(this);
    this.parentElement
      ?.querySelectorAll('[data-fui-panel],[data-fui-hero],[data-fui-bar]')
      .forEach((e) => this._ro.observe(e));
  }
  unmount() {
    this._ro?.disconnect();
  }
  /** Rectangles of the marked siblings, in this element's own pixels (a CSS transform on a parent is divided out). */
  measure() {
    const o = this.getBoundingClientRect(),
      k = (this.offsetWidth || 1) / (o.width || 1),
      pad = this.get('pad'),
      host = this.parentElement;
    const rect = (e, m = 0) => {
      const b = e.getBoundingClientRect();
      return {
        x: (b.left - o.left) * k - m,
        y: (b.top - o.top) * k - m,
        w: b.width * k + 2 * m,
        h: b.height * k + 2 * m,
      };
    };
    const seen = (b) => b.w > 4 && b.h > 4,
      H = host.querySelector('[data-fui-hero]');
    return {
      w: this.offsetWidth,
      h: this.offsetHeight,
      hero: H ? { ...rect(H), round: H.dataset.fuiHero !== 'flat' } : null,
      panels: [...host.querySelectorAll('[data-fui-panel]')]
        .map((e) => ({ ...rect(e, pad), label: (e.dataset.fuiPanel || '').replace(/[<>&"]/g, '') }))
        .filter(seen),
      bars: [...host.querySelectorAll('[data-fui-bar]')].map((e) => rect(e)).filter(seen),
    };
  }
  update() {
    const m = this.measure();
    if (!m.w || !m.h) return;
    const key = JSON.stringify([m, this.get('seed'), this.get('detail')], (_, v) =>
      typeof v === 'number' ? Math.round(v) : v,
    );
    if (key === this._key) return;
    this._key = key;
    this.innerHTML = `<svg viewBox="0 0 ${m.w} ${m.h}">${drawDress(m, { seed: this.get('seed'), detail: this.get('detail') })}</svg>`;
  }
}
define(FuiDress);
