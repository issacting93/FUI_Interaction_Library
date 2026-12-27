import { FuiElement, define, injectCSS } from '../core/base.js';
import { play, halt, sample } from '../core/play.js';
import { TOP } from '../gen/select-motion.js';

const CSS = `
fui-top-bar{container-type:inline-size;box-sizing:border-box;padding:0 5px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;width:100%;color:var(--fui-ink);font:400 13px/1.2 var(--fui-font-mono);text-transform:uppercase}
fui-top-bar span{justify-self:start;padding:11px 14px;background:var(--fui-panel);letter-spacing:.06em;position:relative}
fui-top-bar span::before{content:"";position:absolute;inset:0 auto 0 -5px;width:1px;background:var(--fui-ink)}
fui-top-bar span:last-child{justify-self:end;letter-spacing:.14em}
fui-top-bar span:last-child::before{inset:0 -5px 0 auto}
fui-top-bar b{display:flex;align-items:center;gap:clamp(10px,3cqw,54px);font:700 clamp(15px,1.3em + .4vw,24px)/1.1 var(--fui-font-display);letter-spacing:.2em;text-align:center}
fui-top-bar b::before,fui-top-bar b::after{content:"";width:28px;height:1px;background:linear-gradient(to left,var(--fui-ink),transparent)}
fui-top-bar b::after{background:linear-gradient(to right,var(--fui-ink),transparent)}
fui-top-bar span:empty{visibility:hidden}
@container (max-width:640px){fui-top-bar span{padding:8px;font-size:11px;letter-spacing:.04em}fui-top-bar b::before,fui-top-bar b::after{display:none}fui-top-bar b{font-size:14px;letter-spacing:.08em}}
`;
export class FuiTopBar extends FuiElement {
  static meta = {
    tag: 'fui-top-bar',
    category: 'mark',
    job: 'frame',
    summary: 'The top edge of a screen: a spaced heading between two fading lines, with a boxed label at each end.',
    example: '<fui-top-bar heading="Pick your ride" start="Lobby" end="Wallet"></fui-top-bar>',
    props: {
      heading: { type: 'string', default: 'Heading', summary: 'The words in the middle.' },
      start: { type: 'string', default: '', summary: 'The label at the left. Empty hides it.' },
      end: { type: 'string', default: '', summary: 'The label at the right. Empty hides it.' },
    },
  };
  mount() {
    injectCSS('top-bar', CSS);
  }
  unmount() {
    halt(this);
  }
  update() {
    const [start, heading, end] = ['span', 'b', 'span'].map((t) => document.createElement(t));
    start.textContent = this.get('start');
    heading.textContent = this.get('heading');
    end.textContent = this.get('end');
    this.replaceChildren(start, heading, end);
  }
  /** Drop in from the top edge. */
  arrive() {
    return play(this, TOP.length - 1, (f) => {
      const y = sample(TOP, f);
      this.style.transform = y ? `translateY(${y}px)` : '';
    });
  }
}
define(FuiTopBar);
