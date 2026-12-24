import '../src/index.js';
import { registry, categories, presets, applyPreset, setTheme } from '../src/index.js';

const $ = (id) => document.getElementById(id);
const THEMES = ['ink', 'night', 'sodium', 'gold', 'ember', 'brass', 'steel'], ATMOS = ['none', 'rain', 'dust', 'grain', 'scan', 'sweep'];
const DEMOS = { 'fui-iris-read': 'iris-read', 'fui-fragments-ladder': 'fragments-ladder', 'fui-archive-hero': 'archive-hero', 'fui-hybrid': 'hybrid', 'fui-relic-reticle': 'relic-reticle', 'fui-cinema': 'cinema' };
const fill = (sel, list) => (sel.innerHTML += list.map((v) => `<option>${v}</option>`).join(''));
fill($('theme'), THEMES); fill($('atmos'), ATMOS); fill($('preset'), Object.keys(presets));

// the records the examples refer to with records="#projects"
const rec = document.createElement('script'); rec.type = 'application/json'; rec.id = 'projects'; document.body.append(rec);
fetch(new URL('../records/projects.json', import.meta.url)).then((r) => r.json()).then((j) => { rec.textContent = JSON.stringify(j); show(current, true); });

const byTag = Object.fromEntries(registry.map((c) => [c.meta.tag, c]));
let current = new URLSearchParams(location.search).get('c') || 'fui-eye';
if (!byTag[current]) current = 'fui-eye';

$('rail').innerHTML = categories.map((cat) => `<h2>${cat}s</h2>` + registry.filter((c) => c.meta.category === cat).map((c) => `<a href="?c=${c.meta.tag}" data-tag="${c.meta.tag}">${c.meta.tag.replace('fui-', '')}</a>`).join('')).join('');
$('rail').addEventListener('click', (e) => { const a = e.target.closest('a[data-tag]'); if (!a) return; e.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); show(a.dataset.tag); });

function show(tag, keep) {
  current = tag; const C = byTag[tag], m = C.meta, stage = $('stage'), scene = m.category === 'scene';
  document.querySelectorAll('#rail a').forEach((a) => a.setAttribute('aria-current', a.dataset.tag === tag));
  $('name').textContent = '<' + tag + '>'; $('summary').textContent = m.summary; $('cat').textContent = m.category + (scene ? ' · opens as a full page' : '');
  stage.className = scene ? 'scene' : ''; stage.innerHTML = ''; $('panel').innerHTML = '';
  const theme = $('theme').value, atmos = $('atmos').value, preset = $('preset').value;
  if (scene) {
    const q = new URLSearchParams({ theme }); if (preset) q.set('preset', preset);
    stage.innerHTML = `<iframe title="${tag} preview" src="${new URL('../demos/' + DEMOS[tag] + '.html', import.meta.url)}?${q}"></iframe>`;
    $('snippet').textContent = m.example; $('panel').innerHTML = '<p class="cat">Scenes are adjusted with their attributes. Open the full page to scroll through it.</p>';
  } else {
    stage.setAttribute('data-fui-theme', preset ? presets[preset].theme : theme);
    stage.innerHTML = m.example;
    const el = stage.querySelector(tag);
    if (atmos !== 'none' && tag !== 'fui-atmosphere') { stage.style.position = 'relative'; const a = document.createElement('fui-atmosphere'); a.setAttribute('kind', atmos); stage.append(a); }
    if (preset) applyPreset(stage, preset);
    const ap = document.createElement('fui-adjust-panel'); ap.setAttribute('open', ''); $('panel').append(ap); ap.target = el;
    const snip = () => { const c = el.cloneNode(false); for (const n of c.getAttributeNames()) if (!m.props[n] && n !== 'style') c.removeAttribute(n); $('snippet').textContent = c.outerHTML.replace(/=""/g, ''); };
    snip(); ap.addEventListener('fui-adjust', snip);
  }
  const file = { mark: 'marks', instrument: 'instruments', object: 'objects', machine: 'objects', block: 'blocks', scene: 'scenes', atmosphere: 'atmospheres' }[m.category];
  $('imports').textContent = `<link rel="stylesheet" href="fui/tokens/themes/all.css">\n<script type="module" src="fui/${file}/${tag.replace('fui-', '')}.js"></script>`.replace('/atmosphere.js', '/atmosphere.js');
}
['theme', 'atmos', 'preset'].forEach((id) => $(id).addEventListener('change', () => { if (id === 'theme') { $('preset').value = ''; setTheme($('theme').value); } show(current); }));
$('copy').addEventListener('click', async () => { await navigator.clipboard?.writeText($('snippet').textContent); $('copy').textContent = 'Copied'; setTimeout(() => ($('copy').textContent = 'Copy tag'), 1200); });
setTheme('ink');
show(current);
