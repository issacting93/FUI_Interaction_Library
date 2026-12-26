import { FuiElement, define, injectCSS } from '../core/base.js';

const CSS = `fui-clock{display:inline-flex;gap:.6em;align-items:baseline;font:400 11px var(--fui-font-mono);letter-spacing:.16em;text-transform:uppercase;color:var(--fui-dim)}
fui-clock b{font-weight:500;color:var(--fui-ink);font-variant-numeric:tabular-nums}`;
export class FuiClock extends FuiElement {
  static meta = {
    tag: 'fui-clock',
    category: 'instrument',
    job: 'read',
    summary: 'Live clock for a time zone, ticking once a second.',
    example: '<fui-clock tz="America/New_York" label="NYC"></fui-clock>',
    props: {
      tz: { type: 'string', default: 'America/New_York', summary: 'IANA time zone.' },
      label: { type: 'string', default: 'NYC', summary: 'Short place label.' },
    },
  };
  mount() {
    injectCSS('clock', CSS);
    this._t = setInterval(() => this.update(), 1000);
  }
  unmount() {
    clearInterval(this._t);
  }
  update() {
    let s;
    try {
      s = new Intl.DateTimeFormat('en-GB', {
        timeZone: this.get('tz'),
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(new Date());
    } catch {
      s = '--:--:--';
    }
    this.innerHTML = `<span>${this.get('label')}</span><b>${s}</b>`;
  }
  propChanged() {
    this.invalidate();
  }
}
define(FuiClock);
