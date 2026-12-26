import { jobs, setTheme, STATES } from '../src/index.js';
import { VIEW } from '../src/core/three-element.js';
import { cards, make, pieceIn, tagOf, importsOf, size, fit, SCREENS } from './pieces.js';

const $ = (id) => document.getElementById(id);
const THEMES = ['ink', 'night', 'sodium', 'gold', 'ember', 'brass', 'steel', 'blueprint', 'red'];
const RANKS = { hero: 0.48, support: 0.29, quiet: 0.19 };
/** Scenes run as a page of their own. */
const pageOf = (tag) => new URL(`../demos/${tag.slice(4)}.html`, import.meta.url).href;
const options = (list) => list.map((v) => `<option>${v}</option>`).join('');

/* ---------- the records the examples ask for with records="#projects" ---------- */
const records = document.createElement('script');
records.type = 'application/json';
records.id = 'projects';
records.textContent = '[]';
document.body.append(records);
const loaded = fetch(new URL('../records/projects.json', import.meta.url))
  .then((r) => r.json())
  .then((list) => {
    records.textContent = JSON.stringify(list);
  })
  .catch(() => {});

/* ---------- the wall ---------- */
let job = '';
$('theme').innerHTML = options(THEMES);
$('state').innerHTML = options(STATES);
$('state').value = 'reading';
$('finish').innerHTML = options(VIEW.finish.options);
$('jobs').innerHTML =
  '<button type="button" value="" aria-pressed="true">All</button>' +
  Object.entries(jobs)
    .map(([id, j]) => `<button type="button" value="${id}" aria-pressed="false">${j.name}</button>`)
    .join('');
$('groups').innerHTML = Object.entries(jobs)
  .map(([id, j]) => {
    const list = cards.filter((c) => c.job === id);
    const card = (c) =>
      `<article class="card" data-id="${c.id}"><div class="show"><div class="fit"></div></div><a class="name" href="#${c.id}"><b>${c.name}</b><span>${c.note}</span></a></article>`;
    return `<section class="group" data-job="${id}"><div class="head"><h2>${j.name}</h2><p>${j.note}</p></div><div class="cards">${list.map(card).join('')}</div></section>`;
  })
  .join('');
const byId = Object.fromEntries(cards.map((c) => [c.id, c]));

/** A piece is put on the wall when its card comes near the screen. 3D pieces show their still, so the wall stays light. */
const touched = { value: false, state: false };
function tune(el) {
  if (touched.value && 'value' in el.constructor.meta.props) el.value = $('value').value;
  if (touched.state) el.state = $('state').value;
  dress(el);
}
/** Put a 3D piece in the finish picked above. Original is each piece's own, whatever that piece calls it. */
function dress(el) {
  const { finish } = el.constructor.meta.props;
  if (el.constructor.meta.category !== 'machine') return;
  const pick = $('finish').value;
  el.setAttribute('finish', finish.options.includes(pick) ? pick : finish.default);
}
async function fill(node) {
  const card = byId[node.dataset.id];
  const show = node.querySelector('.show');
  const box = show.firstElementChild;
  await loaded;
  if (card.C.still) {
    const src = new URL(`../assets/posters/${card.C.still}.webp`, import.meta.url).href;
    show.innerHTML = `<img alt="" src="${src}" style="width:100%;height:100%;object-fit:cover">`;
    return;
  }
  if (card.job === 'screen') {
    // a whole page, drawn at its own width and scaled down
    const w = 1200;
    const k = show.clientWidth / w;
    show.innerHTML = `<iframe loading="lazy" tabindex="-1" title="${card.name}" src="${pageOf(card.tag)}?theme=${$('theme').value}" style="position:absolute;left:0;top:0;width:${w}px;height:${show.clientHeight / k}px;border:0;transform:scale(${k});transform-origin:0 0"></iframe>`;
    return;
  }
  size(box, Math.min(show.clientWidth - 30, show.clientHeight - 30));
  const outer = make(card);
  const el = pieceIn(outer, card.tag);
  if (card.C.meta.category === 'machine') el.setAttribute('detail', 'poster');
  if ('reveal' in card.C.meta.props) el.setAttribute('reveal', '');
  if (card.tag === 'fui-adjust-panel') el.removeAttribute('for');
  box.append(outer);
  if (card.tag === 'fui-adjust-panel') el.target = document.createElement('fui-tag');
  tune(el);
  requestAnimationFrame(() => fit(show, outer));
}
const near = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      near.unobserve(e.target);
      fill(e.target);
    }
  },
  { rootMargin: '300px' },
);
document.querySelectorAll('.card').forEach((c) => near.observe(c));
const onWall = () =>
  [...document.querySelectorAll('.card')].map((n) => n.querySelector(byId[n.dataset.id].tag)).filter(Boolean);

function filter() {
  const terms = $('find').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let shown = 0;
  document.querySelectorAll('.group').forEach((g) => {
    let here = 0;
    g.querySelectorAll('.card').forEach((n) => {
      const c = byId[n.dataset.id];
      n.hidden = (job && c.job !== job) || !terms.every((t) => c.text.includes(t));
      here += !n.hidden;
    });
    g.hidden = !here;
    shown += here;
  });
  $('none').hidden = shown > 0;
  document.querySelectorAll('#jobs button').forEach((b) => b.setAttribute('aria-pressed', b.value === job));
}
$('find').addEventListener('input', filter);
$('jobs').addEventListener('click', (e) => {
  if (e.target.localName !== 'button') return;
  job = e.target.value;
  filter();
});
$('clear').addEventListener('click', () => {
  job = '';
  $('find').value = '';
  filter();
});
$('theme').addEventListener('change', () => {
  setTheme($('theme').value);
  document.querySelectorAll('.card iframe').forEach((f) => {
    f.src = f.src.replace(/theme=\w+/, `theme=${$('theme').value}`);
  });
});
$('state').addEventListener('change', () => {
  touched.state = true;
  onWall().forEach(tune);
});
$('finish').addEventListener('change', () => onWall().forEach(tune));
$('value').addEventListener('input', () => {
  touched.value = true;
  $('out').textContent = (+$('value').value).toFixed(2);
  onWall().forEach(tune);
});
$('out').textContent = (+$('value').value).toFixed(2);

/* ---------- one piece ---------- */
let open = null;
let view = 'alone';
let el = null;

function draw() {
  const { C, tag } = open;
  const { meta } = C;
  const stage = $('stage');
  stage.innerHTML = '';
  $('panel').innerHTML = '';
  $('views').hidden = open.job === 'screen';
  document.querySelectorAll('#views button').forEach((b) => b.setAttribute('aria-pressed', b.value === view));
  const px = Math.round(Math.min(560, stage.clientWidth - 56, innerHeight * 0.6));

  if (open.job === 'screen') {
    stage.innerHTML = `<iframe title="${open.name}" src="${pageOf(tag)}?theme=${$('theme').value}"></iframe>`;
    $('snippet').textContent = meta.example;
    $('panel').innerHTML = `<p><a href="${pageOf(tag)}?theme=${$('theme').value}">Open the full page</a></p>`;
    return;
  }
  if (view === 'ranks') {
    const box = document.createElement('div');
    box.className = 'ranks';
    // rank is about weight, and size is half of that
    const whole = Math.min(1100, innerWidth > 800 ? stage.clientWidth - 100 : (stage.clientWidth - 56) * 2);
    for (const [r, part] of Object.entries(RANKS)) {
      const d = document.createElement('div');
      size(d, Math.round(whole * part));
      const outer = make(open);
      pieceIn(outer, tag).setAttribute('rank', r);
      d.append(outer, r);
      box.append(d);
    }
    stage.append(box);
    el = pieceIn(box.children[1].firstElementChild, tag);
  } else {
    const outer = make(open);
    el = pieceIn(outer, tag);
    if (view === 'screen') {
      stage.innerHTML = SCREENS[open.job];
      const slot = stage.querySelector('.slot');
      size(
        slot,
        Math.round(Math.min(open.job === 'hero' ? 540 : 400, stage.clientWidth * (innerWidth > 800 ? 0.42 : 0.8))),
      );
      size(stage.querySelector('.scr'), 200);
      if (open.job === 'mood') outer.style.cssText = 'position:absolute;inset:0;height:auto;width:auto';
      slot.append(outer);
    } else {
      const box = document.createElement('div');
      box.className = 'alone';
      size(box, px);
      box.append(outer);
      stage.append(box);
    }
  }
  if ('reveal' in meta.props) el.setAttribute('reveal', '');
  if ($('finish').selectedIndex) stage.querySelectorAll(tag).forEach(dress);
  const panel = document.createElement('fui-adjust-panel');
  panel.setAttribute('open', '');
  panel.setAttribute('label', 'Controls');
  $('panel').append(panel);
  panel.target = el;
  const write = () => {
    $('snippet').textContent = tagOf(el, open);
  };
  write();
  panel.addEventListener('fui-adjust', write);
  el.addEventListener('fui-change', write);
}

function route() {
  const id = decodeURIComponent(location.hash.slice(1)).replace(/^fui-/, '');
  // a dial without a look means the first one
  open = byId[id] || (id === 'dial' ? byId['dial-ring'] : null);
  $('wall').hidden = !!open;
  $('piece').hidden = !open;
  $('stage').innerHTML = '';
  if (!open) {
    document.title = 'FUI Interaction Library · Gallery';
    return;
  }
  const i = cards.indexOf(open);
  $('prev').href = `#${cards[(i + cards.length - 1) % cards.length].id}`;
  $('next').href = `#${cards[(i + 1) % cards.length].id}`;
  $('name').textContent = `${open.name}${open.tag === 'fui-dial' ? ` · ${open.note}` : ''}`;
  $('summary').textContent = open.about || open.C.meta.summary;
  $('imports').textContent = importsOf(open.C);
  document.title = `${open.name} · FUI Interaction Library`;
  view = 'alone';
  loaded.then(draw);
  scrollTo(0, 0);
}
$('views').addEventListener('click', (e) => {
  if (e.target.localName !== 'button') return;
  view = e.target.value;
  draw();
});
for (const [button, from] of [
  ['copy', 'snippet'],
  ['copyImports', 'imports'],
]) {
  $(button).addEventListener('click', async () => {
    const was = $(button).textContent;
    let ok = true;
    try {
      await navigator.clipboard.writeText($(from).textContent);
    } catch {
      ok = false;
      getSelection().selectAllChildren($(from));
    }
    $(button).textContent = ok ? 'Copied' : 'Selected, press copy';
    setTimeout(() => {
      $(button).textContent = was;
    }, 1600);
  });
}
addEventListener('hashchange', route);
// links from before the wall used ?c=
const old = new URLSearchParams(location.search).get('c');
if (old && !location.hash) history.replaceState(null, '', `#${old.replace(/^fui-/, '')}`);
setTheme($('theme').value);
filter();
route();
