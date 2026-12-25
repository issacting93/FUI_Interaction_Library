/* One WebGL context for every 3D piece on the page. A piece draws here at its own size, and the picture is copied into the element's
   own canvas, so a page can hold many pieces without running out of contexts. Loaded only when a 3D piece is first seen. */
import * as THREE from '../vendor/three.module.min.js';
import { wear, LIGHT } from './finish.js';
import { trace } from './trace.js';
export { THREE, wear, LIGHT, trace };

let R = null,
  cw = 0,
  ch = 0;
export function renderer() {
  if (R) return R;
  R = new THREE.WebGLRenderer({ alpha: true, antialias: false, stencil: false, powerPreference: 'high-performance' });
  R.outputColorSpace = THREE.LinearSRGBColorSpace;
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.setPixelRatio(1);
  return R;
}

/** Built models, shared by every element that shows the same piece. They are built one at a time, because each takes a while. */
const models = new Map();
let line = Promise.resolve();
export function model(key, make) {
  if (key === null) {
    const p = line.then(make);
    line = p.catch(() => {});
    return p;
  }
  if (!models.has(key)) {
    const p = line.then(make);
    line = p.catch(() => {});
    models.set(key, p);
    p.catch(() => models.delete(key));
  }
  return models.get(key);
}
export const built = (key) => models.has(key);

/* Every piece is lit in ember orange. This last pass turns those lights and accents, and nothing else, to the colour of the
   theme: it looks for strong orange to red that is also bright, so bone, steel, gold and dark muscle stay as they are. */
let grade = null;
function tinted(W, H, { rgb, amount, floor = 0.42 }) {
  if (!grade) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, c: { value: new THREE.Vector3() }, k: { value: 1 }, least: { value: 0.42 } },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec3 c;uniform float k,least;
        void main(){
          vec4 p=texture2D(t,u);vec3 o=p.rgb/max(p.a,.004);
          float hi=max(o.r,max(o.g,o.b)),lo=min(o.r,min(o.g,o.b)),d=hi-lo,s=d/max(hi,.001);
          float hue=o.r>=hi?(o.g-o.b)/max(d,.001)*60.:180.;
          // a finish has no gold or bone, so there the range is wider
          bool f=least<.4;float m=smoothstep(f?mix(.14,.36,smoothstep(24.,38.,hue)):.62,f?mix(.3,.55,smoothstep(24.,38.,hue)):.8,s)*smoothstep(least,least*1.57,hi)*(1.-smoothstep(f?52.:26.,f?62.:36.,hue))*smoothstep(-28.,-14.,hue)*k;
          float top=max(c.r,max(c.g,c.b));vec3 q=mix(vec3(1.),c/max(top,.01),s)*hi*max(top,.35);
          gl_FragColor=vec4(mix(o,q,m)*p.a,p.a);
        }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(quad);
    grade = { mat, scene, cam: new THREE.Camera(), at: new THREE.Vector2(), tex: null };
  }
  const { mat, scene, cam, at } = grade;
  if (grade.tex?.image.width !== W || grade.tex?.image.height !== H) {
    grade.tex?.dispose();
    grade.tex = new THREE.FramebufferTexture(W, H);
  }
  R.setRenderTarget(null);
  R.copyFramebufferToTexture(at, grade.tex);
  mat.uniforms.t.value = grade.tex;
  mat.uniforms.c.value.set(...rgb);
  mat.uniforms.k.value = amount;
  mat.uniforms.least.value = floor;
  R.setViewport(0, 0, W, H);
  R.setClearColor(0, 0);
  R.clear();
  R.render(scene, cam);
}

/** Draw with the shared renderer, then copy the result into a 2D canvas. Returns false when the context is lost. */
export function paint(canvas, W, H, draw, tint) {
  if (R.getContext().isContextLost()) return false;
  if (W > cw || H > ch) {
    cw = Math.max(cw, W);
    ch = Math.max(ch, H);
    R.setSize(cw, ch, false);
  }
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  // a piece may change these for itself, so each one starts from the same place
  R.autoClear = true;
  R.toneMapping = THREE.NoToneMapping;
  R.shadowMap.autoUpdate = true;
  R.setClearColor(0, 0);
  R.setRenderTarget(null);
  R.setViewport(0, 0, W, H);
  draw(R);
  if (tint?.amount) {
    R.toneMapping = THREE.NoToneMapping;
    tinted(W, H, tint);
  }
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.drawImage(R.domElement, 0, ch - H, W, H, 0, 0, W, H);
  return true;
}

export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
export const spring = (v = 0, k = 60, c = 12) => ({
  x: v,
  v: 0,
  k,
  c,
  to(g, dt) {
    this.v += (this.k * (g - this.x) - this.c * this.v) * dt;
    this.x += this.v * dt;
    return this.x;
  },
});
/** Smooth value of a key table at time T. Each row is [time, ...values]; the curve never overshoots a key. */
export function keyed(KEYS, T) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= T) i++;
  const a = KEYS[i],
    b = KEYS[i + 1],
    h = b[0] - a[0],
    t = cl((T - a[0]) / h),
    t2 = t * t,
    t3 = t2 * t;
  const slope = (k, c) => {
    const p = KEYS[k - 1],
      n = KEYS[k + 1],
      m = KEYS[k];
    if (!p || !n) return 0;
    const d0 = (m[c] - p[c]) / (m[0] - p[0]),
      d1 = (n[c] - m[c]) / (n[0] - m[0]);
    return d0 * d1 <= 0 ? 0 : (2 * d0 * d1) / (d0 + d1);
  };
  return a.map((v, c) =>
    c
      ? (2 * t3 - 3 * t2 + 1) * v +
        (t3 - 2 * t2 + t) * slope(i, c) * h +
        (3 * t2 - 2 * t3) * b[c] +
        (t3 - t2) * slope(i + 1, c) * h
      : T,
  );
}
/** Put a camera on a sphere round a point. */
export function orbit(cam, V, at, yaw, pitch, d) {
  const c = Math.cos(pitch);
  cam.position.set(at.x + Math.sin(yaw) * c * d, at.y + Math.sin(pitch) * d, at.z + Math.cos(yaw) * c * d);
  cam.aspect = V.W / V.H;
  cam.lookAt(at);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}
/** The film a piece is finished with, kept at the size of its element. */
export function filmOf(V, Film) {
  const f = (V.film ||= new Film(R));
  if (f.fw !== V.W || f.fh !== V.H) {
    f.size(V.W, V.H);
    f.fw = V.W;
    f.fh = V.H;
  }
  return f;
}
/** Wait a little for fonts that are painted into textures. The page brings the fonts; without them the browser's own are used. */
export const fonts = (...list) =>
  Promise.race([
    Promise.all(list.map((f) => document.fonts.load(f, '0123456789 Abc').catch(() => {}))),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
/** A piece that is one film from closed to open. `progress` is where it stands; toggling plays it at its own speed, and moving progress scrubs. */
export function player(el, V, END) {
  const start = el.get('progress') * END,
    P = {
      T: el.get('play') && !V.still ? 0 : start,
      dir: 0,
      hold: el.get('play') && !V.still ? 0.9 : 0,
      tg: null,
      mine: false,
    };
  const settle = () => {
    P.mine = true;
    el.progress = +(P.T / END).toFixed(4);
    P.mine = false;
    el.emit('fui-change', { progress: P.T / END });
  };
  P.set = (n) => {
    if (n === 'progress' && !P.mine) {
      P.dir = 0;
      P.hold = 0;
      P.tg = cl(el.get('progress')) * END;
    }
  };
  P.toggle = () => {
    P.hold = 0;
    P.tg = null;
    P.dir = P.dir > 0 || (P.T > 0.02 && !P.dir) ? -1 : 1;
    if (V.still) {
      P.T = P.dir > 0 ? END : 0;
      P.dir = 0;
      settle();
    }
  };
  P.play = () => {
    P.T = 0;
    P.tg = null;
    P.hold = 0;
    P.dir = 1;
    if (V.still) {
      P.T = END;
      P.dir = 0;
      settle();
    }
  };
  P.step = (dt) => {
    if (P.hold > 0 && (P.hold -= dt) <= 0) P.dir = 1;
    if (P.tg !== null) {
      P.T += (P.tg - P.T) * (V.still ? 1 : 1 - Math.exp(-dt * 9));
      if (Math.abs(P.tg - P.T) < 0.004) {
        P.T = P.tg;
        P.tg = null;
      }
    }
    if (P.dir) {
      P.T += dt * (P.dir > 0 ? 1 : -2.4);
      if (P.T >= END || P.T <= 0) {
        P.T = cl(P.T, 0, END);
        P.dir = 0;
        settle();
      }
    }
  };
  return P;
}
