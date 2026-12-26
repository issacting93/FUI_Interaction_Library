import { frame, still } from '../core/loop.js';
import { RING_RADIUS, HALF_WIDTH } from '../objects/gimbal-motion.js';

/**
 * What can stand round the orb. Each entry loads its own code, so an unused frame costs nothing.
 *   width  frame width as a share of the space it is given
 *   orb    diameter of the glass as a share of that width
 *   make   builds the element. A frame that opens and shuts by itself (the gimbal) also takes the orb inside it.
 *   turn   optional: how it answers a new record
 */
const node = (tag, attrs = {}) => {
  const e = document.createElement(tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
};
const emblem = (shape, width, orb, turn) => ({
  load: () => import('../objects/emblem-frame.js'),
  size: '--fui-emblem-frame-size',
  width,
  orb,
  make: () => node('fui-emblem-frame', { shape }),
  turn,
});

export const FRAMES = {
  gimbal: {
    load: () => import('../objects/gimbal.js'),
    size: '--fui-gimbal-size',
    width: 1,
    ring: RING_RADIUS / HALF_WIDTH,
    holds: true,
    make: (o, turn) =>
      node('fui-gimbal', {
        open: '',
        turn,
        ...(o.intro === 'on' ? { intro: '' } : {}),
        ...(o.look === 'white' ? { wire: '' } : {}),
      }),
    turn: (el, s) => {
      el.turn = s.turn;
    },
  },
  relic: {
    load: () => import('../instruments/relic-reticle.js'),
    size: '--fui-relic-size',
    width: 1.3,
    orb: 0.335,
    make: () => node('fui-relic-reticle', { locked: '' }),
    turn: (el, s) => {
      const r = s.record;
      el.code = r.code;
      el.year = r.year;
      el.role = r.role || r.cat;
      el.reading = r.big;
      el.scan();
    },
  },
  reticle: {
    load: () => import('../instruments/reticle.js'),
    size: '--fui-reticle-width',
    width: 1.62,
    orb: 0.4,
    make: () => node('fui-reticle'),
    turn: (el) => el.scan(),
  },
  halo: {
    load: () => import('../objects/halo.js'),
    size: '--fui-halo-size',
    width: 1,
    orb: 0.4,
    make: () => node('fui-halo'),
    turn: (el, s) => {
      el.seed = s.record.code;
    },
  },
  wreath: emblem('wreath', 1.06, 0.5, (el, s) => {
    el.angle = s.turn % 2 ? 4 : -4;
  }),
  crown: emblem('crown', 1.06, 0.54, (el, s) => {
    el.angle = (s.turn * 360) / s.list.length;
  }),
  housing: emblem('housing', 1.02, 0.4),
  none: { width: 1, orb: 0.72, make: () => node('div') },
};

/** Resolve once test() holds, checking every frame. Under reduced motion nothing is in motion, so it is at once. */
const until = (test) =>
  still()
    ? Promise.resolve()
    : new Promise((ok) => {
        const off = frame(() => {
          if (test()) {
            off();
            ok();
          }
        });
      });
const wait = (ms) => (still() ? Promise.resolve() : new Promise((ok) => setTimeout(ok, ms)));

/**
 * Build one frame with its orb. change(apply) answers a new record: the old orb goes, the rings turn, apply() dresses the new one, and it
 * comes back. A navigation with sockets (nav.dock) carries the orb between its socket and the core; otherwise it hides on the spot.
 */
export async function mountFrame(name, options, state, orb, host) {
  const F = FRAMES[name];
  await F.load?.();
  const el = F.make(options, state.turn),
    core = F.holds ? el : document.createElement('div'),
    first = options.intro === 'on' && !still();
  let shown = state.turn,
    aim = state.turn,
    busy = false,
    gone = false,
    at = state.at,
    dock = null;
  if (F.holds) el.append(orb);
  else {
    core.className = 'core';
    core.append(orb);
  }
  host.append(el);
  if (!F.holds) host.append(core);
  const away = (v) => host.classList.toggle('undocked', v),
    ready = async () => {
      state.ready();
      if (dock && host.classList.contains('undocked')) {
        await dock.arrive(at);
        if (!gone && !busy) {
          away(false);
          dock.sit(at);
        }
      }
    };
  if (F.holds) {
    el.addEventListener('fui-select', (e) => {
      e.stopPropagation();
      if (!busy) state.read();
    });
    el.addEventListener('fui-open', () => {
      if (!state.live) ready();
    });
    el.addEventListener('fui-ready', (e) => {
      if (e.detail?.error) ready();
    }); // no WebGL: carry on without it
    if (el.openness === 1) Promise.resolve().then(ready); // reduced motion: it was open before we listened
  } else {
    let from = null; // a tap reads the record; a drag rolls the glass
    core.addEventListener('pointerdown', (e) => {
      from = [e.clientX, e.clientY];
    });
    core.addEventListener('pointerup', (e) => {
      if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 6) state.read();
      from = null;
    });
    if (first) host.classList.add('enter');
    F.turn?.(el, state);
    wait(first ? 1100 : 0).then(() => {
      if (!gone) ready();
    });
  }
  const turn = () => {
    aim = state.turn;
    F.turn?.(el, state);
  };
  return {
    el,
    fits: F,
    size(px) {
      if (F.size) host.style.setProperty(F.size, px.toFixed(1) + 'px');
      if (!F.holds) host.style.setProperty('--orb', (px * F.orb).toFixed(1) + 'px');
    },
    /** Tell the frame how records are carried. Before the opening the core waits empty; after it, the orb is already in. */
    carry(nav) {
      dock = nav?.dock || null;
      away(!!dock && !state.live && !still());
      if (dock && !host.classList.contains('undocked')) dock.sit(at);
    },
    async change(apply) {
      if (busy) return;
      busy = true; // one at a time: a change that lands meanwhile is picked up by the loop
      while (at !== state.at && !gone) {
        if (dock) {
          const from = at;
          dock.leave(from);
          away(true);
          if (F.holds) await until(() => gone || dock?.landed !== false);
          else await wait(420);
        } else if (!F.holds) {
          core.classList.add('gone');
          await wait(240);
        }
        turn();
        if (F.holds) {
          el.open = false;
          await until(() => gone || el.openness === 0);
        }
        do {
          at = state.at;
          if (aim !== state.turn) turn();
          await until(() => gone || (F.holds ? el.home : Math.abs(shown - aim) < 0.03) || !dock);
        } while (at !== state.at && !gone);
        if (gone) return;
        apply();
        if (F.holds) {
          el.open = true;
          await until(() => gone || el.openness > 0.55 || at !== state.at);
        }
        if (dock && at === state.at) {
          await dock.arrive(at);
          if (gone) return;
          away(false);
          dock.sit(at);
        }
        core.classList.remove('gone');
      }
      busy = false;
    },
    /** Ring position as drawn now. The gimbal has its own; the rest ease here. */
    shown(dt) {
      if (still()) return state.turn;
      if (F.holds) return el.shownTurn;
      shown += (aim - shown) * Math.min(1, dt * 6);
      if (Math.abs(aim - shown) < 0.002) shown = aim;
      return shown;
    },
    destroy() {
      gone = true;
      away(false);
    },
  };
}
