/* One number, one state, every piece. Nothing here knows what any piece does with them. */
import { STATES, setTheme } from '../src/index.js';

const $ = (id) => document.getElementById(id);
const pieces = document.querySelectorAll(
  'fui-dial, fui-radar, fui-reticle, fui-eye, fui-spine, fui-data-ladder, fui-heading-tape',
);
const themes = ['ink', 'night', 'sodium', 'gold', 'ember', 'brass', 'steel'];

function setValue(v, from) {
  $('value').value = v;
  $('out').textContent = Number(v).toFixed(2);
  for (const p of pieces) if (p !== from) p.value = v;
}
function setState(state) {
  for (const p of pieces) p.state = state;
  for (const b of $('state').querySelectorAll('button')) b.setAttribute('aria-pressed', b.value === state);
}

$('state').insertAdjacentHTML(
  'beforeend',
  STATES.map((s) => `<button type="button" value="${s}">${s}</button>`).join(''),
);
$('state').addEventListener('click', (e) => e.target.value && setState(e.target.value));
$('theme').innerHTML = themes.map((t) => `<option>${t}</option>`).join('');
$('theme').addEventListener('change', (e) => setTheme(e.target.value, document.body));
$('value').addEventListener('input', (e) => {
  $('run').checked = false;
  setValue(+e.target.value);
});

// turn or tap any piece and the rest follow
$('screen').addEventListener('fui-change', (e) => {
  if (e.detail.value === undefined) return;
  $('run').checked = false;
  setValue(e.detail.value, e.target);
});

const start = performance.now();
setInterval(() => {
  if ($('run').checked && !document.hidden)
    setValue(+(0.5 - 0.5 * Math.cos((performance.now() - start) / 4000)).toFixed(3));
}, 60);

$('theme').value = 'night';
setState('reading');
setValue(0.62);
