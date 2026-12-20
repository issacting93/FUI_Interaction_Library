import { FuiElement, define, injectCSS } from '../core/base.js';
import './orb.js';

const CSS = `
fui-emblem-orb{display:block;position:relative;width:var(--fui-emblem-size,min(80vw,520px));aspect-ratio:1;--fui-orb-size:100%}
fui-emblem-orb .ring{position:absolute;inset:0;pointer-events:none;background:var(--fui-ink);-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat;transition:transform 1.1s var(--fui-ease,cubic-bezier(.2,.7,.2,1)),opacity .5s}
fui-emblem-orb .ring.glow{background:var(--fui-signal);filter:blur(6px);opacity:.22}
fui-emblem-orb fui-orb{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:var(--s);height:var(--s);--fui-orb-size:var(--s);transition:width .6s,height .6s}
@media (prefers-reduced-motion:reduce){fui-emblem-orb .ring{transition:none}}
`;
const SIZE = { wreath: '58%', crown: '60%', housing: '40%' };

export class FuiEmblemOrb extends FuiElement {
  static meta = {
    tag: 'fui-emblem-orb', category: 'object',
    summary: 'A glass orb inside the line emblem: bent into a wreath, a turning crown, or straight as a housing. The emblem is a CSS mask, so it takes the theme ink.',
    example: '<fui-emblem-orb form="wreath" seed="AROMA"></fui-emblem-orb>',
    props: {
      form: { type: 'enum', options: ['wreath', 'crown', 'housing'], default: 'wreath', summary: 'How the emblem wraps the orb.' },
      art: { type: 'string', default: '../assets/art/', summary: 'Folder holding wreath.png, crown.png and housing.png.' },
      seed: { type: 'string', default: 'FUI', summary: 'Record code on the orb plate.' },
      turn: { type: 'number', min: -3600, max: 3600, step: 1, default: 0, summary: 'Degrees the crown has turned. Step it by 360/n for each record.' },
      glow: { type: 'boolean', default: true, summary: 'A soft signal-colour halo behind the emblem.' },
    },
  };
  mount() { injectCSS('emblem-orb', CSS); this._build(); }
  propChanged(n) { if (!this.isConnected || !this._ring) return; if (n === 'seed') this.querySelector('fui-orb').setAttribute('seed', this.get('seed')); else if (n === 'art' || n === 'glow') this._build(); else this._place(); }
  _build() {
    const art = this.get('art'), f = this.get('form'); this.innerHTML = '';
    this._glow = document.createElement('div'); this._glow.className = 'ring glow'; this._ring = document.createElement('div'); this._ring.className = 'ring';
    for (const el of [this._glow, this._ring]) { el.style.setProperty('--m', `url(${art}${f}.png)`); }
    const o = document.createElement('fui-orb'); o.setAttribute('seed', this.get('seed'));
    this.append(...(this.get('glow') ? [this._glow] : []), this._ring, o); this._place();
  }
  _place() {
    const f = this.get('form'); this.querySelector('fui-orb').style.setProperty('--s', SIZE[f]);
    for (const el of this.querySelectorAll('.ring')) { el.style.setProperty('--m', `url(${this.get('art')}${f}.png)`); el.style.inset = f === 'housing' ? '-6% 12%' : ''; el.style.transform = f === 'crown' ? `rotate(${this.get('turn')}deg)` : f === 'wreath' ? `rotate(${(this.get('turn') % 2 ? 4 : -4)}deg)` : ''; }
  }
}
define(FuiEmblemOrb);
