import { esc, pad } from '../core/base.js';
import { SLOTS } from './options.js';

/** Parts that are on or off. Each returns { change(what), destroy() }. They read the shared state and nothing else. */
const add = (host, tag, cls, html = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.innerHTML = html;
  host.append(e);
  return e;
};
const opts = (list) => esc(JSON.stringify(list));

export const LAYER_PARTS = {
  background: {
    load: () => import('../atmospheres/atmosphere.js'),
    make({ stage }) {
      const e = document.createElement('div');
      e.className = 'back';
      e.innerHTML = '<fui-atmosphere kind="contours"></fui-atmosphere><fui-atmosphere kind="grain"></fui-atmosphere>';
      stage.prepend(e);
      return {
        destroy() {
          e.remove();
        },
      };
    },
  },
  readouts: {
    make({ stage, state }) {
      const e = add(stage, 'div', 'top', '<b>Memory Archive</b><span></span>');
      const show = () => {
        e.lastChild.textContent = state.reading
          ? `Reading ${state.reading.code}`
          : state.live
            ? `Record ${pad(state.at + 1)} of ${pad(state.list.length)}`
            : 'Opening';
      };
      show();
      return {
        change: show,
        destroy() {
          e.remove();
        },
      };
    },
  },
  hardware: {
    load: () => Promise.all([import('../marks/bezel.js'), import('../instruments/knob.js')]),
    make({ stage, state, options, set }) {
      const years = [...new Set(state.list.map((r) => r.year))].sort(),
        slot = (k) => Object.keys(SLOTS[k].options),
        names = (k) => Object.values(SLOTS[k].options);
      const knob = (k, label, list, v) =>
        `<fui-knob data-k="${k}" label="${label}" options="${opts(list)}" stop="${v}"></fui-knob>`;
      const rim = add(stage, 'fui-bezel', 'rim'),
        left = add(stage, 'div', 'panel left', knob('year', 'Year', years, years.indexOf(state.record.year)));
      const right = add(
        stage,
        'div',
        'panel right',
        knob('look', 'Look', names('look'), slot('look').indexOf(options.look)) +
          knob('frame', 'Frame', names('frame'), slot('frame').indexOf(options.frame)),
      );
      const y = left.firstChild;
      let t = 0;
      y.addEventListener('fui-change', (e) => {
        e.stopPropagation();
        const i = state.list.findIndex((r) => r.year === years[e.detail.stop]);
        if (i >= 0) state.go(i);
      });
      right.addEventListener('fui-change', (e) => {
        e.stopPropagation();
        const k = e.target.dataset.k,
          v = slot(k)[e.detail.stop];
        clearTimeout(t);
        t = setTimeout(() => set({ [k]: v }), 350);
      }); // wait for the knob to settle
      return {
        change(what) {
          if (what === 'record') y.stop = years.indexOf(state.record.year);
        },
        destroy() {
          clearTimeout(t);
          rim.remove();
          left.remove();
          right.remove();
        },
      };
    },
  },
  list: {
    load: () => import('../blocks/index-list.js'),
    below: true,
    make({ below, state, all }) {
      const e = add(below, 'section', 'list', '<h2>All projects</h2><fui-index-list></fui-index-list>'),
        l = e.lastChild,
        now = () => {
          l.index = all.indexOf(state.record);
        };
      l.records = all;
      now();
      l.addEventListener('fui-select', (ev) => {
        ev.stopPropagation();
        const r = all[ev.detail.index],
          i = state.list.indexOf(r);
        scrollTo({ top: 0, behavior: 'instant' });
        if (i >= 0) state.go(i);
        else state.read(r);
      });
      return {
        change(what) {
          if (what === 'record') now();
        },
        destroy() {
          e.remove();
        },
      };
    },
  },
  fragments: {
    load: () => import('../scenes/fragments-ladder.js'),
    below: true,
    make({ below, all }) {
      const e = document.createElement('fui-fragments-ladder');
      e.setAttribute('kicker', 'Smaller projects');
      e.records = all.filter((r) => r.tier === 'secondary');
      below.append(e);
      return {
        destroy() {
          e.remove();
        },
      };
    },
  },
};
