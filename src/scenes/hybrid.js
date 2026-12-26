import { FuiElement, define, injectCSS } from '../core/base.js';
import './archive-hero.js';
import './fragments-ladder.js';

const CSS = `
fui-hybrid{display:block;background:var(--fui-surface);color:var(--fui-ink)}
fui-hybrid fui-archive-hero{min-height:100vh}
fui-hybrid .seam{display:flex;justify-content:space-between;padding:10px clamp(16px,3vw,40px);border-top:1px solid var(--fui-line);font:400 10px var(--fui-font-mono);letter-spacing:.16em;text-transform:uppercase;color:var(--fui-dim)}
`;
export class FuiHybrid extends FuiElement {
  static meta = {
    tag: 'fui-hybrid',
    category: 'scene',
    job: 'screen',
    summary:
      'The Hybrid page: a reticle-framed orb for the hero projects, then the Fragments ladder for the secondary ones. One records file feeds both.',
    example: '<fui-hybrid src="../records/all.json"></fui-hybrid>',
    props: {
      records: {
        type: 'json',
        default: [],
        summary: 'A JSON array, or a #selector of a JSON script, holding both tiers.',
      },
      src: { type: 'string', default: '', summary: 'URL of a records JSON file with tier hero and secondary.' },
      object: { type: 'enum', options: ['orb', 'eye'], default: 'orb', summary: 'The object in the ladder.' },
      frame: {
        type: 'enum',
        options: ['dial', 'reticle'],
        default: 'reticle',
        summary: 'Instrument round the hero orb.',
      },
      texture: { type: 'enum', options: ['glyph', 'emblem'], default: 'glyph', summary: 'Hero orb surface.' },
      emblem: { type: 'string', default: '', summary: 'Emblem URL for texture="emblem".' },
    },
  };
  mount() {
    injectCSS('hybrid', CSS);
    this._build();
  }
  propChanged() {
    if (!this.isConnected || !this._built) return;
    clearTimeout(this._rb);
    this._rb = setTimeout(() => this._build(), 0);
  }
  _build() {
    this._built = true;
    this.innerHTML = '';
    const pass = (el) => {
      const src = this.get('src'),
        rec = this.getAttribute('records');
      if (src) el.setAttribute('src', src);
      else if (rec) el.setAttribute('records', rec);
      else if (this.get('records')?.length) el.records = this.get('records');
    };
    const hero = document.createElement('fui-archive-hero');
    pass(hero);
    hero.setAttribute('filter', 'tier:hero');
    hero.setAttribute('frame', this.get('frame'));
    hero.setAttribute('texture', this.get('texture'));
    if (this.get('emblem')) hero.setAttribute('emblem', this.get('emblem'));
    const seam = document.createElement('div');
    seam.className = 'seam';
    seam.innerHTML = '<span>Main memories above</span><span>Fragments below</span>';
    const lad = document.createElement('fui-fragments-ladder');
    pass(lad);
    lad.setAttribute('filter', 'tier:secondary');
    lad.setAttribute('object', this.get('object'));
    this.append(hero, seam, lad);
  }
}
define(FuiHybrid);
