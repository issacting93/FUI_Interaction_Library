/**
 * Save what is on screen as a file. Works on any element whose parts are SVG or canvas: single components, or a whole
 * fui-cinema. Colours, weights and opacities are baked in, so the file opens the same in a browser, Figma or Illustrator.
 *
 *   toSVG(el)                      an SVG string (canvases go in as pictures)
 *   await toCanvas(el, { scale: 2, film: true })
 */
import { film as filmFinish } from './finish.js';

const PAINT = [
  ['fill', 'fill'],
  ['stroke', 'stroke'],
  ['stroke-dasharray', 'strokeDasharray'],
  ['stroke-linecap', 'strokeLinecap'],
  ['fill-opacity', 'fillOpacity'],
  ['opacity', 'opacity'],
];
const SKIP = { 'stroke-dasharray': 'none', 'stroke-linecap': 'butt', 'fill-opacity': '1', opacity: '1' };

/** Copy an svg with its computed paint written on every shape. k is pixels per drawing unit. */
function bake(svg, k, memo) {
  const out = svg.cloneNode(true),
    A = svg.querySelectorAll('*'),
    B = out.querySelectorAll('*');
  A.forEach((a, i) => {
    const b = B[i];
    if (/^(g|clipPath|defs)$/.test(a.tagName)) {
      const o = a.getAttribute('opacity');
      if (o) b.setAttribute('opacity', o);
      return;
    }
    const key = `${a.getAttribute('class')}|${a.getAttribute('style')}|${a.getAttribute('opacity')}|${a.getAttribute('stroke-dasharray')}|${k}`;
    let p = memo.get(key);
    if (!p) {
      const cs = getComputedStyle(a);
      p = [];
      for (const [n, q] of PAINT)
        if (cs[q] !== SKIP[n])
          p.push([
            n,
            n === 'stroke-dasharray' && cs.vectorEffect === 'non-scaling-stroke'
              ? cs[q]
                  .split(',')
                  .map((v) => +(parseFloat(v) / k).toFixed(2))
                  .join(' ')
              : cs[q].replace(/px/g, ''),
          ]);
      if (cs.stroke !== 'none')
        p.push([
          'stroke-width',
          +(parseFloat(cs.strokeWidth) / (cs.vectorEffect === 'non-scaling-stroke' ? k : 1)).toFixed(3),
        ]);
      memo.set(key, p);
    }
    for (const [n, v] of p) b.setAttribute(n, v);
    b.removeAttribute('class');
    b.removeAttribute('style');
    b.removeAttribute('vector-effect');
  });
  out.removeAttribute('class');
  out.removeAttribute('aria-hidden');
  return out;
}
/** Offset inside root in layout pixels, so a scaled stage exports at its design size. */
function place(el, root) {
  let x = 0,
    y = 0,
    o = 1;
  for (let e = el; e && e !== root; e = e.parentElement) {
    const cs = getComputedStyle(e);
    o *= +cs.opacity;
    if (e === el || e.offsetParent !== e.parentElement?.offsetParent) {
      x += e.offsetLeft || 0;
      y += e.offsetTop || 0;
    }
  }
  return { x, y, o };
}

export function toSVG(host, { bg = true } = {}) {
  const root = host.querySelector(':scope > .cn-stage') || host,
    W = root.scrollWidth || root.offsetWidth,
    H = root.scrollHeight || root.offsetHeight,
    memo = new Map(),
    ser = new XMLSerializer(),
    sf = getComputedStyle(host).getPropertyValue('--fui-surface').trim() || '#000';
  let body = '',
    n = 0;
  const walk = (box, ox, oy) => {
    for (const part of box.querySelectorAll('svg, canvas')) {
      if (part.closest('fui-lens') || part.parentElement.closest('svg')) continue;
      const hold = part.parentElement,
        p = place(hold, root),
        w = hold.offsetWidth,
        h = hold.offsetHeight,
        x = p.x - ox,
        y = p.y - oy,
        op = p.o < 0.999 ? ` opacity="${p.o.toFixed(3)}"` : '';
      if (!w || !h) continue;
      const name = hold.tagName.toLowerCase().replace('fui-', ''),
        id = `${name === 'div' ? 'ink' : name}-${++n}`;
      if (part.tagName === 'CANVAS') {
        const m = /scaleX\(-1\)/.test(part.style.transform) ? ` transform="matrix(-1 0 0 1 ${2 * x + w} 0)"` : '';
        body += `<g id="${id}"${op}><image x="${x}" y="${y}" width="${w}" height="${h}"${m} preserveAspectRatio="none" href="${part.toDataURL('image/png')}"/></g>`;
        continue;
      }
      const vb = part.viewBox.baseVal,
        k = Math.min(w / (vb.width || w), h / (vb.height || h)),
        s = bake(part, k, memo);
      s.setAttribute('x', x);
      s.setAttribute('y', y);
      s.setAttribute('width', w);
      s.setAttribute('height', h);
      s.setAttribute('overflow', 'visible');
      body += `<g id="${id}"${op}>${ser.serializeToString(s)}</g>`;
    }
  };
  const plates = [...root.querySelectorAll(':scope > section')];
  if (plates.length)
    plates.forEach((s, i) => {
      const x = s.offsetLeft,
        y = s.offsetTop;
      body += `<svg id="plate-${i + 1}" x="${x}" y="${y}" width="${s.offsetWidth}" height="${s.offsetHeight}" overflow="hidden">`;
      walk(s, x, y);
      body += '</svg>';
    });
  else walk(root === host ? { querySelectorAll: () => host.querySelectorAll('svg, canvas') } : root, 0, 0);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${bg ? `<rect width="${W}" height="${H}" fill="${sf}"/>` : ''}${body}</svg>`;
}
/** Draw at scale times the design size. Holograms and rotors are redrawn at that size first, so nothing is enlarged. */
export async function toCanvas(host, { scale = 2, film = false, bg = true } = {}) {
  const live = [...host.querySelectorAll('fui-holo, fui-eclipse, fui-rotor')];
  if (host.matches?.('fui-holo, fui-eclipse, fui-rotor')) live.push(host);
  live.forEach((e) => {
    e.pixelRatio = scale;
    e._moon = null;
    e.paint(0);
  });
  let svg;
  try {
    svg = toSVG(host, { bg });
  } finally {
    live.forEach((e) => {
      e.pixelRatio = 0;
      e._moon = null;
      e.paint(0);
    });
  }
  const im = new Image(),
    url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  im.src = url;
  await im.decode();
  const [w, h] = svg
      .match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)
      .slice(1)
      .map(Number),
    c = document.createElement('canvas');
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return film ? filmFinish(c, film === true ? {} : film) : c;
}
