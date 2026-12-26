/* Checks in a real browser: node tests/browser.mjs [suite ...]
     looks      every piece draws, logs nothing, and matches its picture in tests/looks/
     controls   value, state, intensity, rank, fui-change and the old names
     gallery    search, filters, the tag to copy, the import paths
     pages      every page in demos/ and gallery/ loads clean and fits a phone
     sheet      an engineering drawing fills all its views, changes piece and can be saved
     machines   every 3D piece builds and follows its value. machines:1/2 runs the first half
   With no suite it runs all of them. Add --update to save new pictures for looks.
   Needs Playwright (npm install). 3D runs in software, so machines is the slow one. */
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const looks = join(root, 'tests/looks');
const out = join(root, 'tests/out');
const update = process.argv.includes('--update');
const asked = process.argv.slice(2).filter((a) => !a.startsWith('--'));

let failed = 0;
const fail = (m) => {
  failed++;
  console.error(`FAIL ${m}`);
};
const ok = (m) => console.log(`ok   ${m}`);
const expect = (yes, m) => yes || fail(m);

/* ---------- a small server, and a page that reports what goes wrong on it ---------- */
const TYPES = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};
/** One font for every role, so that a picture does not depend on the fonts of the computer. */
const STAGE = `<!doctype html><html lang="en"><link rel="stylesheet" href="/src/tokens/themes/all.css">
<style>@font-face{font-family:Test;src:url(/tests/font/ibm-plex-mono-latin-500-normal.woff2)}
*{--fui-font-display:Test!important;--fui-font-numeral:Test!important;--fui-font-mono:Test!important;--fui-font-aside:Test!important}
body{margin:0;font-family:Test;background:var(--fui-surface);color:var(--fui-ink)}#box{width:320px;height:320px;overflow:hidden;display:grid;place-items:center;position:relative}#box>*{max-width:100%}#box>div{width:100%}.under{position:relative;aspect-ratio:16/10}.under img{width:100%;height:100%;object-fit:cover}</style>
<script type="application/json" id="projects">${readFileSync(join(root, 'records/projects.json'), 'utf8')}</script><div id="box"></div></html>`;
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/stage') return res.writeHead(200, { 'content-type': 'text/html' }).end(STAGE);
  const file = normalize(join(root, path));
  if (!file.startsWith(root) || !existsSync(file) || !extname(file)) return res.writeHead(404).end();
  return res
    .writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' })
    .end(readFileSync(file));
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

/** The same page every time: a fixed date, the same random numbers, no movement, no fonts from the network. */
async function open(path, { width = 1200, height = 900 } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(60000);
  page.problems = [];
  await page.route(/fonts\.(googleapis|gstatic)/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.clock.setFixedTime(new Date('2026-01-02T03:04:05Z'));
  await page.addInitScript(() => {
    let s = 7;
    Math.random = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
  });
  page.on('pageerror', (e) => page.problems.push(e.message));
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|WebGL|swiftshader/i.test(m.text()))
      page.problems.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) page.problems.push(`${r.status()} ${r.url()}`);
  });
  await page.goto(base + path, { waitUntil: 'load' });
  return page;
}
const drain = (page) => page.problems.splice(0);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** A stage page with every piece loaded, and window.put(html) to show one. */
async function stage() {
  const page = await open('/stage');
  await page.evaluate(async () => {
    window.fui = await import('/src/index.js');
    window.pieces = await import('/gallery/pieces.js');
    const box = document.getElementById('box');
    window.put = (html, poster) => {
      box.innerHTML = '';
      window.pieces.size(box, 290);
      box.innerHTML = html;
      const el = [box, ...box.querySelectorAll('*')].find((e) => e.localName.startsWith('fui-'));
      if (poster) el.setAttribute('detail', 'poster');
      if (el.localName === 'fui-adjust-panel') el.target = document.createElement('fui-tag');
      return el;
    };
    await document.fonts.load('16px Test');
  });
  return page;
}

/* ---------- looks ---------- */
/** How far apart two pictures are, 0 to 255: the mean, and the worst of 100 tiles. Fonts differ a little between computers. */
const compare = (page, a, b) =>
  page.evaluate(
    async ([x, y]) => {
      const N = 80;
      const read = async (src) => {
        const img = new Image();
        img.src = `data:image/${src.startsWith('UklG') ? 'webp' : 'png'};base64,${src}`;
        await img.decode();
        const c = new OffscreenCanvas(N, N).getContext('2d');
        c.imageSmoothingQuality = 'high';
        c.drawImage(img, 0, 0, N, N);
        return c.getImageData(0, 0, N, N).data;
      };
      const [p, q] = [await read(x), await read(y)];
      const tiles = new Float64Array(100);
      let sum = 0;
      for (let i = 0; i < p.length; i += 4) {
        const d = (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2])) / 3;
        const n = i / 4;
        sum += d;
        tiles[((n / N / 8) | 0) * 10 + (((n % N) / 8) | 0)] += d / 64;
      }
      return { mean: sum / (N * N), worst: Math.max(...tiles) };
    },
    [a, b],
  );

/** Pictures are kept as WebP, a tenth of the size. */
const toWebp = async (page, png) =>
  Buffer.from(
    await page.evaluate(async (src) => {
      const img = new Image();
      img.src = `data:image/png;base64,${src}`;
      await img.decode();
      const cv = document.createElement('canvas');
      cv.width = img.width;
      cv.height = img.height;
      cv.getContext('2d').drawImage(img, 0, 0);
      return cv.toDataURL('image/webp', 0.82).split(',')[1];
    }, png),
    'base64',
  );

async function looksSuite() {
  mkdirSync(looks, { recursive: true });
  const page = await stage();
  const shots = await page.evaluate(() => {
    const cards = window.pieces.cards.filter((c) => c.job !== 'screen');
    const plain = cards.map((c) => ({ id: c.id, html: c.html, tag: c.tag, poster: c.C.meta.category === 'machine' }));
    // the same piece in each state and rank, once for a drawn piece and once for a 3D one
    const extra = ['state="idle"', 'state="alert"', 'rank="hero"', 'rank="quiet"'].map((a) => ({
      id: `range-ring-${a.match(/"(.*)"/)[1]}`,
      html: `<fui-range-ring ${a}></fui-range-ring>`,
      tag: 'fui-range-ring',
    }));
    const themes = ['night', 'sodium', 'gold', 'ember', 'brass', 'steel', 'blueprint', 'red'].map((t) => ({
      id: `theme-${t}`,
      html: '<fui-radar></fui-radar>',
      tag: 'fui-radar',
      theme: t,
    }));
    return [...plain, ...extra, ...themes];
  });
  const box = page.locator('#box');
  const known = new Set(shots.map((s) => `${s.id}.webp`));
  const blank = (await box.screenshot()).toString('base64');
  let drawn = 0;
  for (const s of shots) {
    await page.evaluate(({ html, poster, theme }) => {
      window.fui.setTheme(theme || 'ink');
      window.put(html, poster).setAttribute('reveal', '');
      const box = document.getElementById('box');
      window.pieces.fit(box, box.firstElementChild);
    }, s);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete));
    await wait(s.id === 'dial-nib' ? 900 : 260);
    const png = await box.screenshot();
    const problems = drain(page);
    if (problems.length) fail(`${s.id}: ${problems.join(' | ')}`);
    const now = png.toString('base64');
    if (!s.theme && (await compare(page, now, blank)).worst < 0.6) fail(`${s.id}: drew nothing`);
    const file = join(looks, `${s.id}.webp`);
    if (update) writeFileSync(file, await toWebp(page, now));
    else if (!existsSync(file)) fail(`${s.id}: no picture to compare with. Run with --update and look at the result`);
    else {
      const d = await compare(page, now, readFileSync(file).toString('base64'));
      if (d.mean > 6 || d.worst > 45) {
        mkdirSync(out, { recursive: true });
        writeFileSync(join(out, `${s.id}.png`), png);
        fail(`${s.id}: looks different (mean ${d.mean.toFixed(1)}, worst ${d.worst.toFixed(1)}). See tests/out/`);
      }
    }
    drawn++;
  }
  for (const f of readdirSync(looks).filter((n) => !known.has(n))) {
    if (update) rmSync(join(looks, f));
    else fail(`tests/looks/${f} is not a piece any more`);
  }
  ok(`${drawn} looks ${update ? 'saved' : 'drawn and compared'}`);
  await page.close();
}

/* ---------- controls ---------- */
async function controlsSuite() {
  const page = await stage();
  const report = await page.evaluate(async () => {
    const { registry, current } = window.fui;
    const bad = [];
    const rest = () => new Promise((r) => setTimeout(r, 30));
    let n = 0;
    for (const C of current.filter((c) => c.meta.category !== 'scene')) {
      const { meta, drive } = C;
      const el = window.put(meta.example, meta.category === 'machine');
      await rest();
      const lead = () => {
        const probe = document.createElement('i');
        probe.style.color = 'var(--fui-signal)';
        el.append(probe);
        const { color } = getComputedStyle(probe);
        probe.remove();
        return color;
      };
      el.state = 'reading';
      const plain = lead();
      el.state = 'alert';
      const alert = lead();
      el.state = 'idle';
      if (alert === plain || lead() === plain || lead() === alert)
        bad.push(`${meta.tag}: reading, alert and idle do not have three colours`);
      el.rank = 'quiet';
      if (el.getAttribute('rank') !== 'quiet') bad.push(`${meta.tag}: rank does not reach the element`);
      el.rank = 'support';
      if (drive) {
        const ends = [];
        for (const v of [0, 1]) {
          el.value = v;
          ends.push(el.get(drive.prop));
          if (Math.abs(el.get('value') - v) > 0.001) bad.push(`${meta.tag}: value ${v} reads back ${el.get('value')}`);
        }
        if (ends[0] === ends[1]) bad.push(`${meta.tag}: value moves nothing`);
      }
      n++;
    }
    // what a person does arrives as fui-change
    const press = async (html, key, props) => {
      const el = window.put(html);
      await rest();
      const seen = [];
      el.addEventListener('fui-change', (e) => seen.push(e.detail));
      const target = el.matches('[tabindex]') ? el : el.querySelector('[tabindex],button,input') || el;
      target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      await rest();
      const d = seen.at(-1);
      if (!d) bad.push(`${html}: ${key} sends no fui-change`);
      else for (const [k, v] of Object.entries(props)) if (d[k] !== v) bad.push(`${html}: ${k} is ${d[k]}, not ${v}`);
    };
    for (const look of ['ring', 'strata', 'blade', 'forge'])
      await press(`<fui-dial look="${look}"></fui-dial>`, 'End', { value: 1, state: 'reading' });
    await press('<fui-range-ring></fui-range-ring>', 'End', { value: 1, state: 'reading' });
    await press('<fui-knob stops="5"></fui-knob>', 'End', { value: 1, stop: 4, state: 'reading' });
    // each old dial still answers to its old names
    const olds = registry.filter((c) => c.meta.replacedBy);
    for (const C of olds) {
      const el = window.put(`<${C.meta.tag} value="5"></${C.meta.tag}>`);
      await rest();
      if (el.get('index') !== 5) bad.push(`${C.meta.tag}: value="5" gives index ${el.get('index')}`);
    }
    return { bad, n, olds: olds.length };
  });
  report.bad.forEach(fail);
  // an old name says so once, and nothing else may be logged
  const other = drain(page).filter((m) => !/^fui-|^<fui-/.test(m));
  if (other.length) fail(`controls: ${other.join(' | ')}`);
  ok(`${report.n} pieces share their controls, ${report.olds} old names still work`);

  const demo = await open('/demos/one-value.html');
  const follow = await demo.evaluate(async () => {
    const slider = document.querySelector('input[type=range]');
    slider.value = slider.max;
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 200));
    return [...document.querySelectorAll('*')]
      .filter((e) => e.constructor.drive && e.get('value') < 0.99)
      .map((e) => e.localName);
  });
  if (follow.length) fail(`one-value: ${follow.join(', ')} did not follow the slider`);
  ok('one slider moves every piece in the demo');
  await page.close();
  await demo.close();
}

/* ---------- gallery ---------- */
async function gallerySuite() {
  const page = await open('/gallery/index.html');
  const shown = () => page.locator('.card:visible').evaluateAll((n) => n.map((c) => c.dataset.id));
  const all = await shown();
  expect(all.filter((id) => id.startsWith('dial-')).length === 5, 'gallery: the five dial looks are not on the wall');
  await page.fill('#find', 'radar');
  expect((await shown()).includes('radar'), 'gallery: search does not find the radar');
  expect((await shown()).length < 8, 'gallery: search for radar shows too much');
  await page.fill('#find', 'zzz');
  expect(await page.locator('#none').isVisible(), 'gallery: an empty search says nothing');
  await page.click('#clear');
  expect((await shown()).length === all.length, 'gallery: clear does not bring everything back');
  await page.click('#jobs button[value=read]');
  const read = await shown();
  expect(read.length > 5 && read.length < all.length && read.includes('radar'), 'gallery: the job filter is wrong');
  await page.locator('#value').fill('1');
  await page.waitForFunction(() => document.querySelector('[data-id=range-ring] fui-range-ring')?.get('value') === 1);
  await page.selectOption('#state', 'alert');
  expect(
    await page.evaluate(() => document.querySelector('fui-range-ring').getAttribute('state') === 'alert'),
    'gallery: the state does not reach the wall',
  );

  await page.click('#jobs button[value=""]');
  await page.fill('#find', 'spine');
  await page.selectOption('#finish', 'ceramic');
  await page.waitForFunction(() =>
    document.querySelector('[data-id=spine] fui-spine > img')?.src.endsWith('/spine-ceramic.webp'),
  );
  await page.selectOption('#finish', 'original');
  await page.fill('#find', '');

  await page.click('.card[data-id=radar] .name');
  await page.waitForSelector('#stage fui-radar');
  await page.locator('#panel [data-k=value]').fill('1');
  expect(/<fui-radar.*<\/fui-radar>/.test(await page.textContent('#snippet')), 'gallery: no tag to copy');
  for (const view of ['screen', 'ranks', 'alone']) {
    await page.click(`#views button[value=${view}]`);
    await page.waitForSelector('#stage fui-radar');
  }
  await page.evaluate(() => {
    location.hash = '#fui-tag';
  });
  await page.waitForSelector('#stage fui-tag');
  expect(
    /<fui-tag>[^<]+<\/fui-tag>/.test(await page.textContent('#snippet')),
    'gallery: the copied tag loses its label',
  );

  const lost = await page.evaluate(async () => {
    const { cards, fileOf } = await import('/gallery/pieces.js');
    const files = [...new Set(cards.map((c) => fileOf(c.C)))];
    const there = await Promise.all(files.map((f) => fetch(`/src/${f}`).then((r) => r.ok)));
    return files.filter((_, i) => !there[i]);
  });
  if (lost.length) fail(`gallery: these import paths do not exist: ${lost.join(', ')}`);
  const problems = drain(page);
  if (problems.length) fail(`gallery: ${[...new Set(problems)].join(' | ')}`);
  ok(`the gallery finds, filters and copies ${all.length} cards`);
  await page.close();
}

/* ---------- pages ---------- */
async function pagesSuite() {
  const pages = ['demos', 'gallery'].flatMap((d) =>
    readdirSync(join(root, d))
      .filter((f) => f.endsWith('.html') && f !== 'render.html')
      .map((f) => `/${d}/${f}`),
  );
  const visit = async (path) => {
    const page = await open(path, { width: 390, height: 844 });
    await wait(1500);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (wide > 1) fail(`${path}: ${wide}px too wide on a phone`);
    const problems = [...new Set(drain(page))];
    if (problems.length) fail(`${path}: ${problems.slice(0, 4).join(' | ')}`);
    await page.close();
  };
  for (let i = 0; i < pages.length; i += 3) await Promise.all(pages.slice(i, i + 3).map(visit));
  ok(`${pages.length} pages load clean`);
}

/* ---------- sheet ---------- */
async function sheetSuite() {
  const page = await open('/demos/sheet.html?piece=brass-rotor');
  const drawn = async (piece) => {
    await page.waitForFunction(
      (p) => {
        const s = document.querySelector('fui-sheet');
        return s.piece3d?.localName === `fui-${p}` && s._at && s.querySelector('[data-live] text');
      },
      piece,
      { timeout: 90000 },
    );
    const empty = await page.evaluate(() =>
      [...document.querySelectorAll('fui-sheet .box canvas')]
        .filter((cv) => {
          const c = new OffscreenCanvas(60, 60).getContext('2d');
          c.drawImage(cv, 0, 0, 60, 60);
          return c.getImageData(0, 0, 60, 60).data.filter((v, i) => i % 4 === 3 && v > 20).length < 60;
        })
        .map((cv) => cv.parentElement.className || cv.parentElement.localName),
    );
    if (empty.length) fail(`sheet: ${piece} left these views empty: ${empty.join(', ')}`);
  };
  await drawn('brass-rotor');
  await page.click('#next');
  await drawn('clockwork-orb');
  const saved = page.waitForEvent('download');
  await page.click('#save');
  expect((await saved).suggestedFilename() === 'clockwork-orb-sheet.png', 'sheet: the picture has the wrong name');
  const problems = drain(page);
  if (problems.length) fail(`sheet: ${[...new Set(problems)].join(' | ')}`);
  ok('a sheet fills its views, changes piece and saves');
  await page.close();
}

/* ---------- machines ---------- */
async function machinesSuite(part = '1/1') {
  const [nth, of] = part.split('/').map(Number);
  const page = await stage();
  const tags = await page.evaluate(() =>
    window.fui.registry.filter((c) => c.meta.category === 'machine').map((c) => c.meta.tag),
  );
  const mine = tags.filter((_, i) => i % of === nth - 1);
  for (const tag of mine) {
    const t0 = Date.now();
    await page.evaluate((t) => {
      window.el = window.put(`<${t} detail="coarse"></${t}>`);
      window.pieces.size(document.getElementById('box'), 200);
    }, tag);
    const shot = async (value) => {
      await page.evaluate((v) => {
        const { el } = window;
        if (v !== null) el.value = v;
        el.render(1.5);
      }, value);
      return (await page.locator('#box').screenshot()).toString('base64');
    };
    try {
      await page.waitForFunction(() => window.el._live, null, { timeout: 90000 });
      const drives = await page.evaluate(() => {
        window.el.hold();
        window.el.pixelRatio = 1;
        return !!window.el.constructor.drive;
      });
      const a = await shot(drives ? 0 : null);
      const b = await shot(drives ? 1 : null);
      const empty = await page.evaluate(() => {
        const cv = window.el._cv;
        const c = new OffscreenCanvas(40, 40).getContext('2d');
        c.drawImage(cv, 0, 0, 40, 40);
        return !c.getImageData(0, 0, 40, 40).data.some((v) => v > 0);
      });
      if (empty) fail(`${tag}: drew nothing`);
      const d = await compare(page, a, b);
      if (drives && d.worst < 0.8) fail(`${tag}: value 0 and value 1 look the same (${d.worst.toFixed(2)})`);
      let was = b;
      for (const finish of ['ceramic', 'carbon', 'drawing']) {
        await page.evaluate((f) => window.el.setAttribute('finish', f), finish);
        const now = await shot(null);
        const { worst } = await compare(page, was, now);
        if (worst < 8) fail(`${tag}: the ${finish} finish changes nothing (${worst.toFixed(2)})`);
        was = now;
      }
    } catch (e) {
      fail(`${tag}: ${e.message.split('\n')[0]}`);
    }
    const problems = drain(page);
    if (problems.length) fail(`${tag}: ${[...new Set(problems)].join(' | ')}`);
    console.log(`     ${tag} ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  ok(`${mine.length} 3D pieces build, follow their value and change finish`);
  await page.close();
}

const suites = {
  looks: looksSuite,
  controls: controlsSuite,
  gallery: gallerySuite,
  pages: pagesSuite,
  sheet: sheetSuite,
  machines: machinesSuite,
};
for (const name of asked.length ? asked : Object.keys(suites)) {
  const [suite, part] = name.split(':');
  if (!suites[suite]) fail(`there is no suite called ${suite}`);
  else
    try {
      await suites[suite](part);
    } catch (e) {
      fail(`${suite}: ${e.message}`);
    }
}
await browser.close();
server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
