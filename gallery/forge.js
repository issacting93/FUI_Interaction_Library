import { setTheme } from '../src/core/theme.js';
// only the components the contexts use
import '../src/marks/tag.js';
import '../src/marks/tick-row.js';
import '../src/marks/chevrons.js';
import '../src/marks/crosshair.js';
import '../src/marks/bracket.js';
import '../src/instruments/clock.js';
import '../src/instruments/pitch-scale.js';
import '../src/blocks/index-list.js';
import '../src/blocks/record-sheet.js';
import '../src/blocks/ticker.js';
import '../src/atmospheres/atmosphere.js';
import '../src/atmospheres/dress.js';
import '../src/instruments/radar.js';
import '../src/instruments/heading-tape.js';
import '../src/instruments/range-ring.js';
import '../src/objects/forge.js';
import { forgeSpec, reroll, describe, forgeSVG } from '../src/gen/forge.js';
import { compose, CONTEXTS } from '../src/gen/compose.js';
import { RULES, checkSpec, checkScreen } from '../src/gen/rules.js';
import { save } from './save.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const q = new URLSearchParams(location.search);
const pageTheme = q.get('theme') || 'ink';
setTheme(pageTheme);
$('#theme').value = pageTheme;
$('#theme').addEventListener('change', (e) => setTheme(e.target.value));
const words = ['ARC', 'NOS', 'VIS', 'TET', 'ROC', 'SEV', 'GLY', 'ESP', 'MUT', 'ORB'];
const newSeed = () =>
  `${words[Math.floor(Math.random() * words.length)]}-${String(Math.floor(Math.random() * 100)).padStart(2, '0')}`;
const checks = (el, score, list) => {
  el.innerHTML = list
    .map(
      (r) =>
        `<li class="${r.pass ? 'ok' : 'no'}" title="${esc(r.text)}"><b>${r.id}</b> ${esc(r.rule)}<span>${esc(r.note)}</span></li>`,
    )
    .join('');
  score.textContent = `${list.filter((r) => r.pass).length}/${list.length}`;
};

/* ---------- 01 contexts ---------- */
const records = await (await fetch(new URL('../records/all.json', import.meta.url))).json().catch(() => []);
const ids = Object.keys(CONTEXTS);
let ctx = ids.includes(q.get('ctx')) ? q.get('ctx') : 'archive';
$('#sSeed').value = q.get('seed') || 'ARC-01';
if (['1', '2', '3'].includes(q.get('detail'))) $('#sDetail').value = q.get('detail');
$('#ctxTabs').innerHTML = ids
  .map(
    (id, i) =>
      `<button role="tab" data-ctx="${id}"><small>${String(i + 1).padStart(2, '0')} · ${esc(CONTEXTS[id].kind)}</small>${esc(CONTEXTS[id].name)}</button>`,
  )
  .join('');

function mount(host, id, seed, fold, theme) {
  const { html, plan } = compose(id, seed, {
    records,
    base: new URL('../', import.meta.url).href,
    fold,
    detail: +$('#sDetail').value,
  });
  host.innerHTML = html;
  host.setAttribute('data-fui-theme', theme || plan.theme);
  host.querySelector('fui-atmosphere')?.remove();
  if (plan.atmos !== 'none') {
    const a = document.createElement('fui-atmosphere');
    a.className = 'fx-mute';
    a.setAttribute('kind', plan.atmos);
    host.append(a);
  }
  return { html, plan };
}
function showScreen() {
  const c = CONTEXTS[ctx],
    seed = $('#sSeed').value.trim() || 'ARC-01';
  $('#sFold').innerHTML = '<option value="">auto</option>' + c.folds.map((f) => `<option>${f}</option>`).join('');
  if (!c.folds.includes(+fold)) fold = '';
  $('#sFold').value = fold;
  const { html, plan } = mount($('#screenHost'), ctx, seed, fold, $('#sTheme').value);
  document.querySelectorAll('#ctxTabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.ctx === ctx));
  $('#ctxName').textContent = c.name;
  $('#ctxNote').textContent = c.note;
  $('#ctxRefs').innerHTML = c.refs
    .map(
      (r) =>
        `<li>${r.u ? `<a href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.t)}</a>` : `<b>${esc(r.t)}</b>`}<span>${esc(r.why)}</span></li>`,
    )
    .join('');
  $('#ctxSlots').innerHTML = plan.slots
    .map(
      (s) =>
        `<li><b>${esc(s.role)}</b> ${esc(s.kind)}${s.spec ? ` · ${s.spec.fold}-fold, ${s.spec.bands.length} bands` : ''}${s.size ? `<span>${Math.round(s.size * 100)}% wide</span>` : `<span>${esc(s.edge || '')}</span>`}</li>`,
    )
    .join('');
  checks($('#ctxRules'), $('#ctxScore'), checkScreen(plan, html));
  try {
    history.replaceState(
      null,
      '',
      `?ctx=${ctx}&seed=${encodeURIComponent(seed)}&detail=${$('#sDetail').value}${fold ? `&fold=${fold}` : ''}#screens`,
    );
  } catch {
    /* sandboxed frames refuse this */
  }
  sheet(seed);
}
function sheet(seed) {
  $('#ctxSheet').innerHTML = ids
    .map(
      (id) =>
        `<button data-ctx="${id}" aria-label="${esc(CONTEXTS[id].name)}"><div class="fx-thumb"></div><span>${esc(CONTEXTS[id].name)}</span></button>`,
    )
    .join('');
  document
    .querySelectorAll('#ctxSheet button')
    .forEach((b) => mount(b.querySelector('.fx-thumb'), b.dataset.ctx, seed, '', ''));
}
let fold = q.get('fold') || '';
$('#sDetail').addEventListener('change', showScreen);
$('#ctxTabs').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-ctx]');
  if (b) {
    ctx = b.dataset.ctx;
    showScreen();
  }
});
$('#ctxSheet').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-ctx]');
  if (b) {
    ctx = b.dataset.ctx;
    showScreen();
    $('#screens').scrollIntoView({ behavior: 'smooth' });
  }
});
$('#sRoll').addEventListener('click', () => {
  $('#sSeed').value = newSeed();
  showScreen();
});
$('#sSeed').addEventListener('change', showScreen);
$('#sFold').addEventListener('change', (e) => {
  fold = e.target.value;
  showScreen();
});
$('#sTheme').addEventListener('change', showScreen);
$('#sImage').addEventListener('click', () =>
  open(
    `render.html?ctx=${ctx}&seed=${encodeURIComponent($('#sSeed').value)}&detail=${$('#sDetail').value}&finish=film${fold ? `&fold=${fold}` : ''}${$('#sTheme').value ? `&theme=${$('#sTheme').value}` : ''}`,
    '_blank',
  ),
);
$('#sLink').addEventListener('click', () => navigator.clipboard?.writeText(location.href));
showScreen();

/* ---------- 02 forge ---------- */
const piece = $('#piece');
let spec,
  locked = new Set(),
  lockCore = false;
const opts = () => ({ fold: $('#fFold').value, density: +$('#fDen').value, detail: +$('#fDet').value });
function drawPiece() {
  piece.spec = spec;
  piece.index = 0;
  $('#fParts').innerHTML = describe(spec)
    .map((d) => {
      const key = d.where === 'core' ? 'core' : d.where === 'ornament' ? '' : String(d.where),
        on = key === 'core' ? lockCore : locked.has(+key);
      return `<li class="${on ? 'lk' : ''}${d.lit ? ' lit' : ''}" ${key ? `data-k="${key}" tabindex="0" role="button" aria-pressed="${on}"` : ''}><b>${d.where === 'core' ? 'core' : d.where === 'ornament' ? 'orn' : String(+d.where + 1).padStart(2, '0')}</b>${esc(d.label)}<span>from ${esc(d.from)}</span></li>`;
    })
    .join('');
  checks($('#fRules'), $('#fScore'), checkSpec(spec));
}
function newPiece(seed) {
  $('#fSeed').value = seed;
  spec = forgeSpec(seed, opts());
  locked = new Set();
  lockCore = false;
  drawPiece();
  variants();
}
function variants() {
  const base = $('#fSeed').value;
  $('#fVars').innerHTML = Array.from(
    { length: 12 },
    (_, i) =>
      `<button data-seed="${esc(base)}.${i + 1}"><fui-dial look="forge" seed="${esc(base)}.${i + 1}" fold="${$('#fFold').value || 'auto'}" density="${$('#fDen').value}" detail="${$('#fDet').value}" spin="false"></fui-dial><span>${esc(base)}.${i + 1}</span></button>`,
  ).join('');
}
$('#fParts').addEventListener('click', (e) => {
  const li = e.target.closest('[data-k]');
  if (!li) return;
  const k = li.dataset.k;
  if (k === 'core') lockCore = !lockCore;
  else locked.has(+k) ? locked.delete(+k) : locked.add(+k);
  drawPiece();
});
$('#fParts').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    e.target.click();
  }
});
$('#fNew').addEventListener('click', () => newPiece(newSeed()));
$('#fRoll').addEventListener('click', () => {
  spec = reroll(spec, newSeed(), { lock: [...locked], core: lockCore, orn: false });
  $('#fSeed').value = spec.seed;
  drawPiece();
});
$('#fSeed').addEventListener('change', (e) => newPiece(e.target.value.trim() || 'FORGE-01'));
$('#fFold').addEventListener('change', () => newPiece($('#fSeed').value));
$('#fDen').addEventListener('change', () => newPiece($('#fSeed').value));
$('#fDet').addEventListener('change', () => newPiece($('#fSeed').value));
$('#fVars').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-seed]');
  if (b) {
    newPiece(b.dataset.seed);
    $('#forge').scrollIntoView({ behavior: 'smooth' });
  }
});
$('#fTag').addEventListener('click', () =>
  navigator.clipboard?.writeText(`<fui-dial look="forge" spec='${JSON.stringify(spec)}'></fui-dial>`),
);
$('#fSvg').addEventListener('click', async (e) => {
  const cs = getComputedStyle(piece),
    btn = e.currentTarget,
    c = (n) => cs.getPropertyValue(`--fui-${n}`).trim();
  const r = await save(
    `forge-${spec.seed}.svg`,
    forgeSVG(spec, {
      ink: c('ink'),
      signal: c('signal'),
      surface: c('surface'),
      signal2: c('signal-2'),
      signal3: c('signal-3'),
    }),
    'image/svg+xml',
  );
  btn.textContent = r === 'saved' ? 'Saved' : r;
  setTimeout(() => (btn.textContent = 'Download SVG'), 2000);
});
newPiece('FORGE-01');

/* ---------- 03 rules ---------- */
$('#ruleList').innerHTML = ['micro', 'macro', 'visual']
  .map(
    (lv) =>
      `<div><div class="fx-k">${lv}</div>${RULES.filter((r) => r.level === lv)
        .map(
          (r) =>
            `<article><b>${r.id} · ${esc(r.rule)}</b><p>${esc(r.text)}</p><small>From ${esc(r.from)}</small></article>`,
        )
        .join('')}</div>`,
  )
  .join('');
