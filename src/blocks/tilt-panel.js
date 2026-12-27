import { FuiElement, define, injectCSS } from '../core/base.js';
import { play, halt, sample, ramp } from '../core/play.js';
import * as M from '../gen/select-motion.js';

const CSS = `
fui-tilt-panel{display:block;position:relative;color:var(--fui-ink)}
fui-tilt-panel>.face{position:relative;box-sizing:border-box;width:100%;height:100%;padding:var(--fui-tilt-pad,clamp(18px,13%,58px));transform-origin:0 0}
fui-tilt-panel>.face::before{content:"";position:absolute;inset:0;z-index:-1;border:1px solid var(--fui-dim);border-radius:4px;background:color-mix(in srgb,var(--fui-panel) 72%,transparent);-webkit-backdrop-filter:blur(22px);backdrop-filter:blur(22px)}
fui-tilt-panel>.face>.edge{position:absolute;inset:29% auto auto -17px;width:2px;height:29%;background:var(--fui-signal)}
fui-tilt-panel>.face>.edge::before{content:"";position:absolute;width:3px;height:38px;background:radial-gradient(circle at 1.5px 1.5px,var(--fui-ink) 1.3px,transparent 1.7px) 0 0/3px 17.4px}
fui-tilt-panel>.face>.edge::before{left:2px;bottom:calc(100% + 40px)}
fui-tilt-panel[side=right]>.face>.edge{inset:29% -17px auto auto}
fui-tilt-panel[bare]:not([bare=false])>.face>.edge{display:none}
`;

/** The matrix that lays a flat box on a shape with upright sides: left and right edge, and how far each is lowered at the top. */
function lay(w, h, l, r, a, b) {
  const left = h - 2 * a;
  const right = h - 2 * b;
  const g = left / right - 1;
  const n = (v) => +v.toFixed(7);
  return `matrix3d(${n((r - l + g * r) / w)},${n((b - a + g * b) / w)},0,${n(g / w)},0,${n(left / h)},0,0,0,0,1,0,${n(l)},${n(a)},0,1)`;
}
export class FuiTiltPanel extends FuiElement {
  static drive = { prop: 'tilt', from: 0, to: 1 };
  static meta = {
    tag: 'fui-tilt-panel',
    category: 'block',
    job: 'frame',
    summary:
      'A glass panel turned a little toward the middle of the screen. It slides in flat, then settles into its tilt. Put any content in it.',
    example:
      '<fui-tilt-panel style="width:260px;height:200px"><p style="margin:0">Slides in flat, then turns.</p></fui-tilt-panel>',
    props: {
      side: {
        type: 'enum',
        options: ['left', 'right'],
        default: 'left',
        summary: 'Which side of the screen it stands on. It comes in from there.',
      },
      tilt: { type: 'number', min: 0, max: 1, step: 0.05, default: 1, summary: 'How far it is turned. 0 is flat.' },
      bare: { type: 'boolean', default: false, summary: 'Leave off the marks along its outer edge.' },
      reach: {
        type: 'number',
        min: 0,
        max: 2000,
        step: 10,
        default: 0,
        summary: 'How far it slides to be out of sight, in px. 0 works it out from the edge of the window.',
      },
    },
  };
  mount() {
    injectCSS('tilt-panel', CSS);
    if (!this.querySelector(':scope>.face')) {
      const face = document.createElement('div');
      face.className = 'face';
      face.append(...this.childNodes);
      const edge = document.createElement('i');
      edge.className = 'edge';
      edge.setAttribute('aria-hidden', 'true');
      face.append(edge);
      this.append(face);
    }
    this._ro = new ResizeObserver(() => this._pose(this._at));
    this._ro.observe(this);
  }
  unmount() {
    this._ro?.disconnect();
    halt(this);
    this._at = undefined;
  }
  /** The element that holds the content. */
  get face() {
    return this.querySelector(':scope>.face');
  }
  update() {
    this._pose(this._at);
  }
  /** off: how far out it is, 1 is just out of sight. turn: 0 to 8, how far it has settled. grow: near the eye as it leaves. */
  _pose(at) {
    this._at = at;
    const { off = 0, turn = 8, grow = false, show = 1 } = at || {};
    const w = this.offsetWidth;
    const h = this.offsetHeight;
    if (!w || !h || !this.face) return;
    const k = this.get('tilt');
    const mid = h * (grow ? 1 + 0.1 * off : 1);
    const wide = w * (1 + (sample(M.TILT_WIDTH, turn) - 1) * k) * (grow ? 1 + 0.2 * off : 1);
    // the inner edge stays where the settled panel has it
    const r = w * (1 - 0.004 * k * (turn / 8)) - off * this._away;
    const near = (h - mid) / 2 - mid * sample(M.TILT_NEAR, turn) * k;
    const far = (h - mid) / 2 + mid * sample(M.TILT_FAR, turn) * k;
    this.face.style.transform =
      this.get('side') === 'left' ? lay(w, h, r - wide, r, near, far) : lay(w, h, w - r, w - r + wide, far, near);
    this.style.opacity = show < 1 ? show : '';
    this.style.visibility = off > 1.05 ? 'hidden' : '';
  }
  get _away() {
    const own = this.get('reach');
    if (own) return own;
    const b = this.getBoundingClientRect();
    return this.get('side') === 'left' ? b.right : innerWidth - b.left;
  }
  /** Slide in and settle. */
  arrive() {
    return play(this, 17, (f) =>
      this._pose(f >= 17 ? undefined : { off: sample(M.PANEL_ARRIVE, f - 5), turn: ramp(f, 8, 16) * 8 }),
    );
  }
  /** Leave, call change() while out of sight, and come back flat before turning. */
  swap(change) {
    let changed = false;
    return play(this, M.SWAP, (f) => {
      if (f >= M.CHANGE && !changed) {
        changed = true;
        change?.();
      }
      if (f >= M.SWAP) this._pose();
      else if (f < 8) this._pose({ off: sample(M.PANEL_LEAVE, f), grow: true });
      else
        this._pose({ off: sample(M.PANEL_RETURN, f - 8), turn: ramp(f, 18, 26) * 8, show: 0.2 + 0.8 * ramp(f, 8, 10) });
    });
  }
}
define(FuiTiltPanel);
