import { esc } from '../core/base.js';
import { TAU } from '../core/svg.js';
import { still } from '../core/loop.js';

/**
 * Ways to move between records. Each returns { ride(turn, reach), change(what), focus(), destroy() }, all optional.
 *   space(w, h, small)  how far out the records may sit
 *   inner(reach, holds) half the width left inside for the frame; `holds` is true for the gimbal, whose corners are empty
 */
const wide = (w, h, small) => (small ? Math.min(w / 2 - 30, h * 0.27) : Math.min(h * 0.4 - 24, w * 0.29));

export const NAVS = {
  /** Records ride a ring round the frame, the current one at the top. */
  ring: {
    space: wide,
    inner: (reach) => reach - 30,
    make({ stage, state }) {
      const n = state.list.length,
        rail = document.createElement('div');
      rail.className = 'rail';
      stage.prepend(rail);
      const recs = state.list.map((r, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'rec';
        b.setAttribute('aria-label', `${r.title}, ${r.year}`);
        b.textContent = r.code;
        b.addEventListener('click', () => state.go(i) || state.read());
        stage.append(b);
        return b;
      });
      const mark = () => recs.forEach((b, i) => b.setAttribute('aria-current', i === state.at));
      mark();
      return {
        change(what) {
          if (what === 'record') mark();
        },
        focus() {
          recs[state.at].focus({ preventScroll: true });
        },
        ride(turn, reach, frame) {
          rail.style.width = rail.style.height = reach * 2 + 'px';
          recs.forEach((b, i) => {
            let a = ((i - turn) / n) * TAU;
            if (n === 4 && frame === 'gimbal') {
              let d = (((i - turn) % 4) + 4) % 4;
              if (d > 2) d -= 4;
              const q = Math.abs(d);
              a = (Math.sign(d) * (q < 1 ? q * 62 : 62 + (q - 1) * 118) * Math.PI) / 180;
            } // keep clear of the side pivots
            b.style.transform = `translate(${(Math.sin(a) * reach).toFixed(1)}px,${(-Math.cos(a) * reach).toFixed(1)}px)`;
          });
        },
        destroy() {
          rail.remove();
          recs.forEach((b) => b.remove());
        },
      };
    },
  },
  /** Every record is its own glass orb in a socket on the ring. The current one leaves its socket and docks in the frame. */
  orbs: {
    space: (w, h, small) => (small ? Math.min(w / 2 - 34, h * 0.235) : Math.min(h * 0.36 - 22, w * 0.26)),
    inner: (reach, holds) => reach * (holds ? 0.95 : 0.82),
    make({ stage, state, base }) {
      const n = state.list.length,
        rail = document.createElement('div');
      rail.className = 'rail solid';
      stage.prepend(rail);
      const ball = (r) =>
        `<i class="ball"${r.img ? ` style="background-image:url('${esc(encodeURI(base + r.img))}')"` : ''}>${r.img ? '' : esc(r.code)}</i>`;
      const recs = state.list.map((r, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'rec socket';
        b.setAttribute('aria-label', `${r.title}, ${r.year}`);
        b.innerHTML = `${ball(r)}<span>${esc(r.code)}</span>`;
        b.addEventListener('click', () => state.go(i) || state.read());
        stage.append(b);
        return b;
      });
      const mark = () => recs.forEach((b, i) => b.setAttribute('aria-current', i === state.at)),
        spot = recs.map(() => [0, 0]);
      mark();
      /** Carry a copy of the orb between its socket and the core, swinging out towards you on the way. */
      const fly = async (i, into) => {
        if (still()) return;
        const f = document.createElement('div');
        f.className = 'flyer';
        f.innerHTML = ball(state.list[i]);
        stage.append(f);
        const [x, y] = spot[i],
          big = ((stage.querySelector('fui-orb')?.clientWidth || 160) * 0.63) / Math.max(1, f.offsetWidth),
          t = (a, b, s) => `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) scale(${s.toFixed(3)})`;
        const path = [t(x, y, 1), t(x * 0.78 + y * 0.16, y * 0.78 - x * 0.16, 1.5), t(0, 0, big)];
        const run = f.animate(
          { transform: into ? path : path.reverse() },
          {
            duration: into ? 760 : 420,
            easing: into ? 'cubic-bezier(.5,0,.2,1)' : 'cubic-bezier(.4,0,.6,1)',
            fill: 'forwards',
          },
        );
        await run.finished.catch(() => {});
        return f;
      };
      const dock = {
        landed: true,
        sit(i) {
          recs.forEach((b, k) => b.classList.toggle('empty', k === i));
          stage.querySelectorAll('.flyer').forEach((f) => f.remove());
        },
        async leave(i) {
          dock.landed = false;
          const f = await fly(i, false);
          recs[i].classList.remove('empty');
          f?.remove();
          dock.landed = true;
        },
        async arrive(i) {
          recs[i].classList.add('empty');
          await fly(i, true);
        },
      };
      return {
        dock,
        change(what) {
          if (what === 'record') mark();
        },
        focus() {
          recs[state.at].focus({ preventScroll: true });
        },
        ride(turn, reach) {
          rail.style.width = rail.style.height = reach * 2 + 'px';
          stage.style.setProperty('--ball', (reach * 0.21).toFixed(1) + 'px');
          recs.forEach((b, i) => {
            let a = ((i - turn) / n) * TAU;
            const x = Math.sin(a) * reach,
              y = -Math.cos(a) * reach;
            spot[i] = [x, y];
            b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
            b.style.setProperty('--lx', Math.sin(a).toFixed(3));
            b.style.setProperty('--ly', (-Math.cos(a)).toFixed(3));
          });
        },
        destroy() {
          rail.remove();
          recs.forEach((b) => b.remove());
          stage.querySelectorAll('.flyer').forEach((f) => f.remove());
        },
      };
    },
  },
  /** A dial of years. Picking a year goes to its first record; stepping through records turns the dial with it. */
  dial: {
    load: () => import('../instruments/dial.js'),
    space: (w, h, small) => wide(w, h, small) * 0.86,
    inner: (reach) => reach * 0.69,
    make({ stage, state }) {
      const years = [...new Set(state.list.map((r) => r.year))].sort(),
        d = document.createElement('fui-dial'),
        at = () => years.indexOf(state.record.year);
      d.setAttribute('count', Math.max(2, years.length));
      d.setAttribute('labels', JSON.stringify(years));
      d.setAttribute('index', at());
      stage.prepend(d);
      d.addEventListener('fui-select', (e) => {
        e.stopPropagation();
        const i = state.list.findIndex((r) => r.year === years[e.detail.index]);
        if (i >= 0) state.go(i);
      });
      return {
        change(what) {
          if (what === 'record') d.index = at();
        },
        ride(_t, reach) {
          stage.style.setProperty('--fui-dial-size', ((reach / 0.75) * 2).toFixed(1) + 'px');
        },
        destroy() {
          d.remove();
        },
      };
    },
  },
  /** Scrolling moves through the records. Each is a rung that passes behind the frame. */
  ladder: {
    space: wide,
    inner: (reach) => reach,
    scrolls: true,
    make({ stage, state, run }) {
      const n = state.list.length,
        box = document.createElement('div');
      box.className = 'rungs';
      stage.prepend(box);
      box.innerHTML = state.list
        .map(
          (r, i) =>
            `<button type="button" data-i="${i}"><span>${esc(r.year)}</span><i></i><b>${esc(r.title)}</b></button>`,
        )
        .join('');
      const rungs = [...box.children];
      run.style.height = `calc(100svh + ${(n - 1) * 70}svh)`;
      const span = () => Math.max(1, run.offsetHeight - innerHeight),
        place = () => Math.max(0, Math.min(n - 1, (-run.getBoundingClientRect().top / span()) * (n - 1)));
      let aim = null,
        was = null;
      const seek = (i) => {
        aim = i;
        const y = scrollY + run.getBoundingClientRect().top + (span() * i) / Math.max(1, n - 1);
        scrollTo({ top: y, behavior: still() ? 'auto' : 'smooth' });
      };
      const draw = () => {
        const p = place();
        if (p === was) return;
        was = p;
        const gap = Math.max(96, innerHeight * 0.2);
        rungs.forEach((b, i) => {
          b.style.transform = `translateY(${((i - p) * gap).toFixed(1)}px)`;
          b.style.opacity = Math.max(0, 1 - Math.abs(i - p) * 0.6).toFixed(2);
          b.inert = Math.abs(i - p) > 1.6;
          b.setAttribute('aria-current', i === state.at);
        });
      };
      const scroll = () => {
        const p = place(),
          i = Math.round(p);
        if (aim !== null) {
          if (Math.abs(p - aim) < 0.02) aim = null;
        } else state.go(i);
        draw();
      };
      const free = () => {
        aim = null;
      }; // a hand on the page beats a scroll in progress
      addEventListener('scroll', scroll, { passive: true });
      addEventListener('wheel', free, { passive: true });
      addEventListener('touchstart', free, { passive: true });
      rungs.forEach((b, i) => b.addEventListener('click', () => (i === state.at ? state.read() : state.go(i))));
      if (state.at) requestAnimationFrame(() => seek(state.at));
      return {
        change(what) {
          if (what === 'record') {
            was = null;
            if (Math.round(place()) !== state.at) seek(state.at);
            draw();
          }
        },
        focus() {
          rungs[state.at].focus({ preventScroll: true });
        },
        ride() {
          was = null;
          draw();
        },
        destroy() {
          removeEventListener('scroll', scroll);
          removeEventListener('wheel', free);
          removeEventListener('touchstart', free);
          box.remove();
          run.style.height = '';
        },
      };
    },
  },
};
