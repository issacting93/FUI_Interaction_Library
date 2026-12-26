import { setTheme } from '../src/index.js';
import '../src/atmospheres/dress.js';
import { spark, meters, spectrum, cellmap } from '../src/gen/modules.js';
import { hash, rng } from '../src/core/seed.js';

const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const q = new URLSearchParams(location.search);
setTheme(q.get('theme') || 'ink');
$('#theme').value = q.get('theme') || 'ink';
$('#theme').addEventListener('change', (e) => setTheme(e.target.value));
$('#atmos').addEventListener('change', (e) => {
  $$('[data-atmos]').forEach((s) => {
    s.querySelector(':scope>fui-atmosphere')?.remove();
    if (e.target.value !== 'none') {
      const a = document.createElement('fui-atmosphere');
      a.setAttribute('kind', e.target.value);
      s.append(a);
    }
  });
});

// data modules: data-mods="spark:Label meters:A,B tone map:Label", seeded by their place on the page
$$('[data-mods]').forEach((d, k) => {
  const c = { rnd: rng(hash('mods' + k)) };
  d.innerHTML = d.dataset.mods
    .split(/ (?=(?:spark|meters|map|tone))/)
    .map((m) => {
      const [kind, arg = ''] = m.split(':');
      return kind === 'spark'
        ? spark(c, arg)
        : kind === 'meters'
          ? meters(
              c,
              arg.split(',').map((x) => [x]),
            )
          : kind === 'map'
            ? cellmap(c, arg)
            : spectrum(c, 'Tone');
    })
    .join('');
});
// detail: 1 hides the backdrop and the modules, 2 and 3 set the dressing
const setDetail = (n) => {
  document.body.dataset.detail = n;
  $$('fui-dress').forEach((e) => (e.detail = Math.min(+n, +(e.dataset.max || 3))));
};
$('#detail').value = q.get('detail') || '3';
setDetail($('#detail').value);
$('#detail').addEventListener('change', (e) => setDetail(e.target.value));

// each screen lists the components it uses, linked to their gallery page
$$('[data-uses]').forEach((d) => {
  d.innerHTML = d.dataset.uses
    .split(' ')
    .map((t) => `<a href="index.html?c=fui-${t}">${t}</a>`)
    .join('');
});

const recs = await (await fetch(new URL('../records/all.json', import.meta.url))).json();
const heroes = recs.filter((r) => r.tier === 'hero'),
  byCode = Object.fromEntries(recs.map((r) => [r.code, r]));
const fill = (scope, r) => {
  $$('fui-record-sheet', scope).forEach((s) => (s.record = r));
  $$('fui-caption', scope).forEach((c) => (c.record = r));
};

// 01: one live record console
const s1 = $('.s1');
let i = 0;
const show = (n) => {
  i = (n + heroes.length) % heroes.length;
  const r = heroes[i];
  fill(s1, r);
  $('fui-orb', s1).setAttribute('seed', r.code);
  const rr = $('fui-relic-reticle', s1);
  Object.assign(rr, {
    code: `ARC-${String(i + 1).padStart(2, '0')} · ${r.code}`,
    year: r.year,
    role: r.role.toUpperCase(),
    reading: r.big,
    index: String(i + 1).padStart(2, '0'),
  });
  rr.scan();
  $('fui-index-list', s1).index = i;
  $('fui-heading-tape', s1).heading = Math.round((i * 360) / heroes.length);
  s1.querySelector('.bar span:last-child').textContent =
    `Memory ${String(i + 1).padStart(2, '0')} / ${String(heroes.length).padStart(2, '0')}`;
};
$('fui-index-list', s1).records = heroes;
$('fui-index-list', s1).addEventListener('fui-select', (e) => show(e.detail.index));
$('fui-heading-tape', s1).addEventListener('fui-input', (e) => {
  const n = Math.round(e.detail.heading / (360 / heroes.length)) % heroes.length;
  if (n !== i) show(n);
});
addEventListener('keydown', (e) => {
  const b = s1.getBoundingClientRect();
  if (b.bottom < 0 || b.top > innerHeight) return;
  if (e.key === 'ArrowRight') show(i + 1);
  if (e.key === 'ArrowLeft') show(i - 1);
});
show(0);

fill($('.s3'), byCode.ECO);
fill($('.s6'), byCode.ARO);
