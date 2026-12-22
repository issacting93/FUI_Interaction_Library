import '../src/index.js';
import { applyPreset, presets, setTheme } from '../src/index.js';

/* ?theme=night&preset=noir&pattern=burst&object=iris&adjust=1 */
const q = new URLSearchParams(location.search), root = document.documentElement;
if (q.get('theme')) setTheme(q.get('theme'));
else if (!root.hasAttribute('data-fui-theme')) setTheme('ink');
const scene = document.querySelector('[data-scene]');
for (const k of ['pattern', 'object', 'texture', 'wire']) if (q.get(k)) scene.setAttribute(k, q.get(k));
if (q.get('adjust') === '0') scene.removeAttribute('adjust');
const pre = q.get('preset');
if (pre && presets[pre]) {
  const go = () => { applyPreset(document.body, pre); root.setAttribute('data-fui-theme', presets[pre].theme); };
  if (scene.localName === 'fui-archive-hero') go(); else scene.addEventListener('fui-step', go, { once: true });
}
