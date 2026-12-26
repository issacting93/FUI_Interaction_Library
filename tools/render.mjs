/* Save generated screens as high-resolution PNGs. Needs Chrome or Chromium, nothing to install.
     node tools/render.mjs --ctx=crt --seed=NOS-04                     one screen, 3840 x 2160
     node tools/render.mjs --all --seed=ARC-01 --finish=film           all eight contexts
     node tools/render.mjs --cinema --panels=survey,specimen,reactor --theme=ember --finish=film
     node tools/render.mjs --cinema=rotor --theme=steel --seed=R7      a cinema screen (triptych, single or rotor)
   Options (defaults): --ctx=visor --seed=ARC-01 --detail=3 --theme=<the context's own> --fold=<auto>
     --finish=clean|film  --width=1920 (layout width)  --scale=2 (pixels per layout pixel, up to 4)
     --fringe=.0011 (film only)  --out=renders   Set CHROME=/path/to/chrome if it is not found. */
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdir, stat, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, extname, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const a = Object.fromEntries(
  process.argv.slice(2).map((s) => {
    const [k, v = '1'] = s.replace(/^--/, '').split(/=(.*)/s);
    return [k, v];
  }),
);
const { CONTEXTS } = await import('../src/gen/compose.js');
const cine = a.cinema && (a.cinema === '1' ? 'triptych' : a.cinema);
if (cine && !['triptych', 'single', 'rotor'].includes(cine)) {
  console.error(`Unknown cinema layout "${cine}". Use triptych, single or rotor.`);
  process.exit(1);
}
const ids = cine ? ['cinema'] : a.all ? Object.keys(CONTEXTS) : [a.ctx || 'visor'];
if (!cine)
  for (const id of ids)
    if (!CONTEXTS[id]) {
      console.error(`Unknown context "${id}". Use one of: ${Object.keys(CONTEXTS).join(', ')}`);
      process.exit(1);
    }
const size =
  cine &&
  (await import('../src/gen/cinema.js')).cinema(a.seed || 'V-01', { layout: cine, panels: a.panels, gap: +a.gap || 0 })
    .plan;
const width = size ? size.w : Math.min(3840, Math.max(960, +a.width || 1920)),
  height = size ? size.h : Math.round((width * 9) / 16),
  scale = Math.min(4, Math.max(1, +a.scale || 2)),
  out = resolve(a.out || join(root, 'renders'));

const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].flatMap((n) =>
  (process.env.PATH || '').split(process.platform === 'win32' ? ';' : ':').map((d) => join(d, n)),
);
const chrome = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  ...names,
].find((p) => p && existsSync(p));
if (!chrome) {
  console.error('Chrome was not found. Set CHROME=/path/to/chrome.');
  process.exit(1);
}

const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml',
};
const server = createServer(async (req, res) => {
  try {
    const p = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (!p.startsWith(normalize(root) + sep)) throw 0;
    const body = await readFile(p);
    res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/gallery/render.html`;
await mkdir(out, { recursive: true });
const profile = await mkdtemp(join(tmpdir(), 'fui-render-'));
// Chrome is driven over its debugging pipe, not with --screenshot: a big page can be photographed before every
// tile is painted, which leaves bands of the picture missing.
const proc = spawn(
  chrome,
  [
    '--headless=new',
    '--remote-debugging-pipe',
    '--no-first-run',
    '--hide-scrollbars',
    '--no-proxy-server',
    '--force-color-profile=srgb',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
);
let id_ = 0,
  buf = '';
const wait = new Map();
const dead = (why) => {
  for (const [, w] of wait) w.no(new Error(why));
  wait.clear();
};
proc.on('error', (e) => dead(e.message));
proc.on('exit', () => dead('Chrome closed'));
proc.stdio[4].setEncoding('utf8');
proc.stdio[4].on('data', (d) => {
  buf += d;
  for (let k; (k = buf.indexOf('\0')) >= 0;) {
    const m = JSON.parse(buf.slice(0, k));
    buf = buf.slice(k + 1);
    const w = wait.get(m.id);
    if (w) {
      wait.delete(m.id);
      m.error ? w.no(new Error(m.error.message)) : w.ok(m.result);
    }
  }
});
const send = (method, params = {}, sessionId) =>
  new Promise((ok, no) => {
    const id = ++id_;
    wait.set(id, { ok, no });
    proc.stdio[3].write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0');
  });
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
async function run(url, file) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }),
    { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const js = async (expression) =>
    (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId)).result.value;
  try {
    await send(
      'Emulation.setDeviceMetricsOverride',
      { width, height, deviceScaleFactor: scale, mobile: false },
      sessionId,
    );
    await send(
      'Emulation.setEmulatedMedia',
      { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] },
      sessionId,
    );
    await send('Page.navigate', { url }, sessionId);
    const end = Date.now() + 60000;
    while (!(await js('document.documentElement.dataset.ready === "1"').catch(() => false))) {
      if (Date.now() > end) throw new Error('the page did not finish drawing in 60 s');
      await nap(120);
    }
    await js(
      'Promise.all([...document.images].map((i) => i.decode().catch(() => 0))).then(() => new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 700)))',
    );
    // two captures that agree mean nothing was still being painted
    let last = '';
    for (let k = 0; k < 6; k++) {
      const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }, sessionId);
      if (data === last) {
        await writeFile(file, Buffer.from(data, 'base64'));
        return;
      }
      last = data;
      await nap(250);
    }
    await writeFile(file, Buffer.from(last, 'base64'));
    console.warn('  note: this screen kept changing, so check the image');
  } finally {
    await send('Target.closeTarget', { targetId }).catch(() => {});
  }
}
let failed = 0;
for (const id of ids) {
  const seed = a.seed || (cine ? 'V-01' : 'ARC-01'),
    q = new URLSearchParams({ ctx: id, seed, detail: a.detail || 3, finish: a.finish || 'clean' });
  for (const k of ['theme', 'fold', 'fringe', 'panels', 'gap']) if (a[k]) q.set(k, a[k]);
  if (cine) {
    q.set('cinema', cine);
    q.set('seed', a.seed || 'V-01');
  }
  const file = join(
    out,
    `${cine || id}-${seed.replace(/[^\w.-]+/g, '_')}${a.theme ? '-' + a.theme.replace(/\W/g, '') : ''}-${a.finish === 'film' ? 'film' : 'clean'}.png`,
  );
  await rm(file, { force: true });
  try {
    await run(`${base}?${q}`, file);
    console.log(`${file}  ${width * scale} x ${height * scale}  ${((await stat(file)).size / 1e6).toFixed(1)} MB`);
  } catch (e) {
    failed++;
    console.error(`${id}: ${e.message}`);
  }
}
proc.kill();
server.close();
await nap(200);
await rm(profile, { recursive: true, force: true }).catch(() => {});
process.exit(failed ? 1 : 0);
