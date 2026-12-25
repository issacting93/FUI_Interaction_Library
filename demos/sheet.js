import { FuiSheet } from '../src/scenes/sheet.js';
import { save } from '../gallery/save.js';

/* demos/sheet.html?piece=spine&paper=blue */
const $ = (id) => document.getElementById(id);
const sheet = document.querySelector('fui-sheet');
const { piece, paper } = FuiSheet.meta.props;
const words = (v) => v[0].toUpperCase() + v.slice(1).replaceAll('-', ' ');
const fill = (id, list) => {
  $(id).innerHTML = list.map((v) => `<option value="${v}">${words(v)}</option>`).join('');
};
fill('piece', piece.options);
fill('paper', paper.options.slice(0, 3));

const q = new URLSearchParams(location.search);
const show = (name) => {
  $('piece').value = name;
  sheet.setAttribute('piece', name);
  q.set('piece', name);
  history.replaceState(null, '', `?${q}`);
};
show(piece.options.includes(q.get('piece')) ? q.get('piece') : piece.default);
$('paper').value = paper.options.includes(q.get('paper')) ? q.get('paper') : paper.default;
sheet.setAttribute('paper', $('paper').value);

const step = (by) => {
  const { options } = piece;
  show(options[(options.indexOf($('piece').value) + by + options.length) % options.length]);
};
$('prev').addEventListener('click', () => step(-1));
$('next').addEventListener('click', () => step(1));
$('piece').addEventListener('change', () => show($('piece').value));
$('paper').addEventListener('change', () => {
  sheet.setAttribute('paper', $('paper').value);
  q.set('paper', $('paper').value);
  history.replaceState(null, '', `?${q}`);
});
$('notes').addEventListener('change', () => {
  sheet.notes = $('notes').checked;
});
$('save').addEventListener('click', async () => {
  $('said').textContent = 'Drawing';
  try {
    const canvas = await sheet.picture(3200);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
    $('said').textContent = await save(`${$('piece').value}-sheet.png`, blob, 'image/png');
  } catch {
    $('said').textContent = 'The picture could not be made yet';
  }
  setTimeout(() => {
    $('said').textContent = '';
  }, 2500);
});
