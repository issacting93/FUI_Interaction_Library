import { FuiElement, define, injectCSS } from '../core/base.js';
import { METAL } from '../core/metal.js';

const CSS = `
fui-key{display:inline-block;${METAL}}
fui-key button{all:unset;box-sizing:border-box;cursor:pointer;position:relative;display:flex;align-items:center;justify-content:center;gap:10px;min-height:44px;padding:0 18px;border-radius:5px;background:linear-gradient(var(--m3),var(--m1));color:var(--m5);font:600 14px/1 var(--fui-font-display);box-shadow:inset 0 1px 0 var(--m4),0 0 0 1px var(--m0),0 4px 0 var(--m0);transition:transform .08s,box-shadow .08s}
fui-key button:active{transform:translateY(3px);box-shadow:inset 0 1px 0 var(--m3),0 0 0 1px var(--m0),0 1px 0 var(--m0)}
fui-key button:focus-visible{outline:2px solid var(--fui-signal);outline-offset:4px}
fui-key[shape=round] button{width:52px;height:52px;padding:0;border-radius:50%;background:radial-gradient(circle at 35% 28%,var(--m3),var(--m1) 70%)}
fui-key[shape=round] b{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
fui-key i{width:10px;height:10px;border-radius:50%;background:color-mix(in srgb,var(--fui-signal) 28%,var(--m0));box-shadow:0 0 0 1px var(--m0)}
fui-key[lit]:not([lit=false]) i{background:var(--fui-signal);box-shadow:0 0 0 1px var(--m0),0 0 9px 2px color-mix(in srgb,var(--fui-signal) 70%,transparent)}
fui-key b{font-weight:inherit}
`;
/** Fires fui-press. */
export class FuiKey extends FuiElement {
  static meta = {
    tag: 'fui-key',
    category: 'instrument',
    job: 'choose',
    summary: 'A metal push key with travel and a small lamp. Round keys keep their label for screen readers only.',
    example: '<fui-key label="Open record" lit></fui-key>',
    props: {
      label: { type: 'string', default: 'Go', summary: 'Text on the key.' },
      lit: { type: 'boolean', default: false, summary: 'Light the lamp.' },
      shape: {
        type: 'enum',
        options: ['bar', 'round'],
        default: 'bar',
        summary: 'Bar with a label, or a round key with only the lamp.',
      },
    },
  };
  mount() {
    injectCSS('key', CSS);
    this.innerHTML = '<button type="button"><i></i><b></b></button>';
    this.firstElementChild.addEventListener('click', () => this.emit('fui-press'));
  }
  update() {
    this.querySelector('b').textContent = this.get('label');
  }
}
define(FuiKey);
