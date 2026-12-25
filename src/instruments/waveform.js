import { define } from '../core/base.js';
import { FuiPlot, f } from '../core/plot.js';
import { seed, hash } from '../core/seed.js';
import { TAU } from '../core/svg.js';

export class FuiWaveform extends FuiPlot {
  static drive = { prop: 'gain', from: 0, to: 1 };
  static meta = {
    tag: 'fui-waveform',
    category: 'instrument',
    job: 'read',
    summary:
      'Signals as pictures: weave (crossing envelopes with stems), terrain (a mirrored ridge with a fringe of light), comb (a pulse of fine bars) and trace (one clean line). live makes it run.',
    example: '<fui-waveform kind="weave" live style="width:min(84vw,560px);height:120px"></fui-waveform>',
    props: {
      kind: {
        type: 'enum',
        options: ['weave', 'terrain', 'comb', 'trace'],
        default: 'weave',
        summary: 'How it is drawn.',
      },
      seed: { type: 'string', default: 'W1', summary: 'The shape of the signal.' },
      gain: { type: 'number', min: 0, max: 1, step: 0.01, default: 0.85, summary: 'Height of the signal.' },
      phase: { type: 'number', min: 0, max: 10, step: 0.01, default: 0, summary: 'Where it is in time.' },
      live: { type: 'boolean', default: false, summary: 'Let it run.' },
    },
  };
  drawn() {
    this.runWhile(
      this.get('live'),
      (t) => {
        this._t = t / 4000;
        this.update();
      },
      20,
    );
  }
  propChanged(n) {
    if (n === 'live' && !this.get('live')) this._t = 0;
  }
  plot(w, h) {
    const k = this.get('kind'),
      sd = this.get('seed'),
      t = this.get('phase') + (this._t || 0),
      g = this.get('gain'),
      m = h / 2,
      r = seed(sd),
      F = Array.from({ length: 6 }, (_, i) => ({
        q: (i + 1) * (1.4 + r() * 2.2),
        p: r() * TAU,
        a: 1 / (1 + i * 0.55),
      }));
    const sum = F.reduce((q, o) => q + o.a, 0),
      sig = (x) => F.reduce((q, o) => q + o.a * Math.sin(o.q * x * TAU + o.p + t * TAU * (0.3 + o.q * 0.06)), 0) / sum,
      jag = (i) => (hash(sd + i) % 1000) / 1000;
    if (k === 'weave') {
      const N = Math.round(w / 3),
        cyc = 2 + Math.floor(r() * 2) + 0.5,
        env = (x, o) => Math.sin(x * Math.PI * cyc + t * 2 + o) * Math.sin(x * Math.PI) ** 0.7 * m * g;
      let a = '',
        b = '',
        st = '',
        dt = '';
      for (let i = 0; i <= N; i++) {
        const x = i / N;
        a += `${i ? 'L' : 'M'}${f(x * w)} ${f(m - env(x, 0))}`;
        b += `${i ? 'L' : 'M'}${f(x * w)} ${f(m + env(x, 0))}`;
      }
      for (let x = 6; x < w; x += 6) {
        const e = Math.abs(env(x / w, 0));
        if (e > 1.5) st += `M${f(x)} ${f(m - e)}V${f(m + e)}`;
        if (Math.round(x / 6) % 4 === 0 && e > 4)
          dt += `M${f(x - 1.2)} ${f(m - e - 1.2)}h2.4v2.4h-2.4ZM${f(x - 1.2)} ${f(m + e - 1.2)}h2.4v2.4h-2.4Z`;
      }
      return `<path class="k" opacity=".32" d="${st}"/><path class="k" d="${a}${b}"/><path class="c" opacity=".8" d="M0 ${m}H${w}"/><path class="cf" d="${dt}"/>`;
    }
    if (k === 'terrain') {
      const N = Math.round(w / 2.5),
        top = [],
        bot = [];
      for (let i = 0; i <= N; i++) {
        const x = i / N,
          e = Math.sin(x * Math.PI) ** 0.8,
          v = Math.abs(sig(x)) ** 0.8 * e * g;
        top.push([x * w, v * m * 1.3 * (0.72 + jag(i) * 0.28)]);
        bot.push([x * w, v * m * (0.35 + jag(i + 'b') ** 2 * 1.1)]);
      }
      const L = (q, z) => q.map(([x, y]) => `${f(x)} ${f(m + z * Math.min(m, y))}`).join('L');
      let fr = '',
        hot = '';
      bot.forEach(([x, y], i) => {
        const d = `M${f(x)} ${f(m + 1)}V${f(m + Math.min(m, y))}`;
        if (jag(i + 'h') < 0.22) hot += d;
        else fr += d;
      });
      return `<path class="kf" opacity=".28" d="M0 ${m}L${L(top, -1)}L${w} ${m}Z"/><path class="kf" opacity=".4" d="M0 ${m}L${L(
        top.map(([x, y], i) => [x, y * (0.35 + 0.25 * jag(i + 'c'))]),
        -1,
      )}L${w} ${m}Z"/><path class="c" d="M${L(top, -1)}"/><path class="b" d="${fr}"/><path class="c" d="${hot}"/><path class="k" d="M0 ${m}H${w}"/>`;
    }
    if (k === 'comb') {
      let a = '',
        b = '';
      for (let x = 1; x < w; x += 4) {
        const u = x / w,
          v = Math.max(1, Math.abs(sig(u)) * (0.4 + jag(x)) * m * g * 1.5 * Math.sin(u * Math.PI) ** 0.5),
          d = `M${x} ${f(m - Math.min(m, v))}V${f(m + Math.min(m, v))}`;
        if (v > m * 0.55) b += d;
        else a += d;
      }
      return `<path class="kh" opacity=".75" d="${a}"/><path class="c" d="${b}"/>`;
    }
    let d = '';
    const N = Math.round(w / 2);
    for (let i = 0; i <= N; i++) d += `${i ? 'L' : 'M'}${f((i / N) * w)} ${f(m - sig(i / N) * m * g * 1.6)}`;
    return `<path class="l" d="M0 ${m}H${w}"/><path class="kh" d="${d}"/>`;
  }
}
define(FuiWaveform);
