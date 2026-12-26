import { setTheme } from '../src/core/theme.js';
import '../src/scenes/cinema.js';
import { PLATE_KINDS, cinema, rerollPanel } from '../src/gen/cinema.js';
import { toSVG, toCanvas } from '../src/core/export.js';
import { registry } from '../src/registry.js';
import { save } from './save.js';

const $ = (id) => document.getElementById(id),
  LOOKS = ['ember', 'brass', 'steel', 'sodium', 'night', 'gold', 'ink', 'blueprint', 'red'],
  LAYOUTS = ['triptych', 'single', 'rotor'],
  KINDS = Object.keys(PLATE_KINDS);
const STARTS = [
  {
    name: 'Hauler, talon, reactor',
    look: 'ember',
    layout: 'triptych',
    seed: 'E-04',
    panels: 'survey,specimen,reactor',
  },
  { name: 'Eclipse, chrono, optics', look: 'brass', layout: 'triptych', seed: 'B', panels: 'eclipse,chrono,optics' },
  { name: 'Deep rotor', look: 'steel', layout: 'rotor', seed: 'R7', panels: '' },
  { name: 'Cold optics', look: 'steel', layout: 'triptych', seed: 'KV-31', panels: 'optics,specimen,eclipse' },
  { name: 'Brass rotor', look: 'brass', layout: 'rotor', seed: 'M-55', panels: '' },
  { name: 'Red clockwork', look: 'ember', layout: 'triptych', seed: 'OX-09', panels: 'reactor,chrono,eclipse' },
];
const code = () =>
  `${'ABCDEFGHKLMNPRSTVX'[Math.floor(Math.random() * 18)]}${'AEKNORTVX'[Math.floor(Math.random() * 9)]}-${String(Math.floor(Math.random() * 100)).padStart(2, '0')}`;
const clean = (s) => s.replace(/[^\w.-]/g, '').slice(0, 24);
const pack = (list) => list.map((p) => `${p.kind}:${p.seed}`).join(',');
const say = (t) => {
  $('say').textContent = t;
};

const q = new URLSearchParams(location.search);
const st = {
  look: LOOKS.includes(q.get('look')) ? q.get('look') : 'ember',
  layout: LAYOUTS.includes(q.get('layout')) ? q.get('layout') : 'triptych',
  seed: clean(q.get('seed') || '') || 'E-04',
  panels: [],
  lock: new Set(),
  gap: Math.min(120, Math.max(0, +q.get('gap') || 0)),
};
const plan = (panels) => cinema(st.seed, { layout: st.layout, panels }).plan.panels;
st.panels = plan(q.get('panels') || (q.has('seed') || st.layout !== 'triptych' ? '' : STARTS[0].panels));

const el = document.createElement('fui-cinema');
$('view').append(el);
$('look').innerHTML = LOOKS.map((t) => `<option>${t}</option>`).join('');

/** Show st. Every control writes to st and calls this. */
function draw() {
  setTheme(st.look);
  $('look').value = st.look;
  $('layout').value = st.layout;
  $('seed').value = st.seed;
  $('gap').value = st.gap;
  $('gapL').hidden = st.layout !== 'triptych';
  $('view').dataset.layout = st.layout;
  for (const [k, v] of [
    ['seed', st.seed],
    ['layout', st.layout],
    ['panels', pack(st.panels)],
    ['gap', st.gap],
  ])
    if (el.getAttribute(k) !== String(v)) el.setAttribute(k, v);
  if (el.hasAttribute('live') !== $('live').checked) el.toggleAttribute('live', $('live').checked);
  el.setAttribute('lens', $('film').checked);
  still();
  $('plates').style.setProperty('--n', st.panels.length || 1);
  $('plates').innerHTML = st.panels
    .map(
      (p, i) =>
        `<div class="pl" data-i="${i}"${st.lock.has(i) ? ' data-locked' : ''}><select aria-label="Plate ${i + 1} design">${KINDS.map((k) => `<option value="${k}"${k === p.kind ? ' selected' : ''}>${PLATE_KINDS[k].label}</option>`).join('')}</select><button type="button" data-do="roll">Reroll</button><label><input type="checkbox" data-do="lock"${st.lock.has(i) ? ' checked' : ''}> Lock</label><p>${PLATE_KINDS[p.kind].note}</p></div>`,
    )
    .join('');
  try {
    history.replaceState(
      null,
      '',
      `?${new URLSearchParams({ look: st.look, layout: st.layout, seed: st.seed, panels: pack(st.panels), gap: st.gap })}`,
    );
  } catch {
    /* sandboxed frames refuse this */
  }
}
const change = (i, seed, kind) => {
  st.panels = rerollPanel({ panels: st.panels }, i, seed, kind).panels;
  draw();
};
const reseed = (seed) => {
  st.seed = seed;
  const next = plan('');
  st.panels = next.map((p, i) => (st.lock.has(i) && st.panels[i] ? st.panels[i] : p));
  draw();
};

$('look').onchange = (e) => {
  st.look = e.target.value;
  draw();
};
$('layout').onchange = (e) => {
  st.layout = e.target.value;
  st.lock.clear();
  st.panels = plan('');
  draw();
};
$('seed').onchange = (e) => reseed(clean(e.target.value) || code());
$('roll').onclick = () => reseed(code());
$('gap').oninput = (e) => {
  st.gap = +e.target.value;
  draw();
};
$('live').onchange = $('film').onchange = draw;
$('plates').onchange = (e) => {
  const i = +e.target.closest('.pl').dataset.i;
  if (e.target.matches('select')) change(i, st.panels[i].seed, e.target.value);
  else {
    e.target.checked ? st.lock.add(i) : st.lock.delete(i);
    e.target.closest('.pl').toggleAttribute('data-locked', e.target.checked);
  }
};
$('plates').onclick = (e) => {
  if (e.target.dataset.do === 'roll') {
    const i = +e.target.closest('.pl').dataset.i;
    change(i, code());
    $('plates').querySelector(`[data-i="${i}"] button`)?.focus();
  }
};

/* ---------- the film still: once the design rests, the view shows it finished, as it will save ---------- */
let wait,
  run = 0;
function still() {
  clearTimeout(wait);
  const me = ++run;
  $('view').querySelector('.still')?.remove();
  if (!$('film').checked || $('live').checked || el.clientWidth < (st.layout === 'triptych' ? 720 : 300)) return;
  wait = setTimeout(async () => {
    try {
      const s = Math.min(
          2,
          Math.max(0.75, (el.clientWidth * devicePixelRatio) / (st.layout === 'single' ? 640 : 1920)),
        ),
        cv = await studio((c) => (me === run ? toCanvas(c, { scale: s, film: true }) : null));
      if (cv && me === run) {
        cv.className = 'still';
        cv.setAttribute('aria-hidden', 'true');
        $('view').append(cv);
      }
    } catch (e) {
      console.error(e);
    }
  }, 220);
}

/* ---------- saving ---------- */
const file = (ext) => `cinema-${st.layout}-${st.seed}-${st.look}.${ext}`;
/** A copy at design size, off screen, so a phone's stacked view still saves the full wide screen. */
let turn = Promise.resolve();
const studio = (fn, over) => {
  const go = turn.then(() => offstage(fn, over));
  turn = go.catch(() => {});
  return go;
};
async function offstage(fn, over = {}) {
  const c = document.createElement('fui-cinema');
  for (const k of ['seed', 'layout', 'panels', 'gap']) c.setAttribute(k, over[k] ?? el.getAttribute(k) ?? '');
  c.setAttribute('lens', 'false');
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:-9999px;top:0;width:1920px;pointer-events:none';
  box.setAttribute('aria-hidden', 'true');
  if (over.look) box.setAttribute('data-fui-theme', over.look);
  box.append(c);
  document.body.append(box);
  try {
    await new Promise((r) => c.addEventListener('fui-cinema', r, { once: true }));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60))));
    return await fn(c);
  } finally {
    box.remove();
  }
}
async function busy(btn, fn) {
  btn.disabled = true;
  say('Drawing…');
  await new Promise((r) => setTimeout(r, 30));
  try {
    const r = await fn();
    say(r === 'saved' ? 'Saved' : r);
  } catch (e) {
    console.error(e);
    say('That did not work. Try a smaller size.');
  } finally {
    btn.disabled = false;
  }
}
$('png').onclick = (e) =>
  busy(e.currentTarget, async () => {
    const blob = await studio(async (c) => {
      const cv = await toCanvas(c, { scale: +$('scale').value, film: $('film').checked });
      return new Promise((ok, no) =>
        cv.toBlob((b) => (b ? ok(b) : no(new Error('the picture is too large'))), 'image/png'),
      );
    });
    return save(file('png'), blob);
  });
$('svg').onclick = (e) =>
  busy(e.currentTarget, async () => save(file('svg'), await studio((c) => toSVG(c)), 'image/svg+xml'));
$('tag').onclick = async () => {
  const c = el.cloneNode(false);
  c.removeAttribute('style');
  if (c.getAttribute('gap') === '0') c.removeAttribute('gap');
  if (c.getAttribute('lens') === 'true') c.removeAttribute('lens');
  if (!c.getAttribute('panels')) c.removeAttribute('panels');
  const t = c.outerHTML.replace(/=""/g, '');
  try {
    await navigator.clipboard.writeText(t);
    say('Tag copied');
  } catch {
    say(t);
  }
};

/* ---------- starting points and parts ---------- */
$('starts').innerHTML = STARTS.map(
  (s, i) =>
    `<button class="pick" type="button" data-i="${i}"><span class="th" data-fui-theme="${s.look}"></span><span class="nm">${s.name}<small>${s.look}</small></span></button>`,
).join('');
$('starts').onclick = (e) => {
  const b = e.target.closest('.pick');
  if (!b) return;
  const s = STARTS[b.dataset.i];
  Object.assign(st, { look: s.look, layout: s.layout, seed: s.seed, gap: 0 });
  st.lock.clear();
  st.panels = plan(s.panels);
  draw();
  scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
};
const NEW = [
  'stencil',
  'rail',
  'node',
  'data-block',
  'bar-stack',
  'lattice',
  'fan',
  'chrono',
  'constellation',
  'waveform',
  'holo',
  'eclipse',
  'rotor',
];
const parts = () => {
  $('parts').innerHTML = NEW.map((n) => {
    const m = registry.find((c) => c.meta.tag === `fui-${n}`).meta;
    return `<a class="part" href="index.html?c=${m.tag}"><span class="bx">${m.example}</span><b>${n}</b></a>`;
  }).join('');
};
draw();
// the pictures below wait until they are near the screen, and are drawn one at a time
const near = (node, fn) => {
  const io = new IntersectionObserver(
    (l) => {
      if (l.some((x) => x.isIntersecting)) {
        io.disconnect();
        fn();
      }
    },
    { rootMargin: '300px' },
  );
  io.observe(node);
};
near($('starts'), async () => {
  for (const [i, s] of STARTS.entries()) {
    try {
      const cv = await studio((c) => toCanvas(c, { scale: 0.5, film: true }), { ...s, gap: 0 });
      document.querySelector(`.pick[data-i="${i}"] .th`).append(cv);
    } catch (e) {
      console.error(e);
    }
  }
});
near($('parts'), parts);
