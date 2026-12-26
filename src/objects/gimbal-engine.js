/**
 * Draws the gimbal model with plain WebGL: hatched ink shading, feature lines and a dark contour, on a transparent canvas.
 * A sphere written to depth only cuts the hole that whatever sits behind the canvas shows through, so parts in front of
 * the memory cover it and parts behind it do not.
 */
import { mul, scale, lookAtOrigin, project } from '../core/mat4.js';

const DIST = 1500;
const VERT = `attribute vec3 p,n;uniform mat4 M,V,P;uniform float grow;varying vec3 vN,vP,vW;
void main(){vec4 w=M*vec4(p+n*grow,1.);vW=w.xyz;vec4 e=V*w;vP=e.xyz;vN=mat3(V)*(mat3(M)*n);gl_Position=P*e;}`;
const HEAD = 'precision highp float;varying vec3 vN,vP,vW;uniform float sweep;';
const REVEAL = 'if(mod(atan(vW.x,vW.z)/6.28318+1.,1.)>sweep)discard;';
const FILL = `${HEAD}uniform float solid,dpr,tone,hot;uniform vec3 dark,lit,signal;void main(){${REVEAL}
vec3 n=normalize(vN),v=normalize(-vP),l=normalize(vec3(-.45,.7,.55));if(dot(n,v)<0.)n=-n;
float t=mix(.30,1.06,smoothstep(.12,.95,dot(n,l)*.5+.5))*tone;t+=pow(max(dot(n,normalize(l+v)),0.),42.)*.35*tone;
vec2 q=gl_FragCoord.xy/dpr;float a=abs(fract((q.x+q.y)/5.)-.5)*2.,b=abs(fract((q.x-q.y)/5.)-.5)*2.;
t*=mix(1.,.62,smoothstep(.55,.85,a)*(1.-smoothstep(.36,.62,t)))*mix(1.,.7,smoothstep(.55,.85,b)*(1.-smoothstep(.18,.36,t)));
t=clamp(t*(1.-pow(1.-max(dot(n,v),0.),3.)*.55),0.,1.);
vec3 c=mix(mix(dark,lit,t),signal*(.35+.65*t),hot);gl_FragColor=vec4(c*solid,solid);}`;
const LINE = `${HEAD}uniform vec3 ink;uniform float line;void main(){${REVEAL}gl_FragColor=vec4(ink*line,line);}`;
const STATIC = `${HEAD}uniform float haze,now,dpr;uniform vec3 dark,lit;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 n=normalize(vN);float f=dot(n,normalize(-vP)),r=h(floor(gl_FragCoord.xy/dpr/2.)+floor(now*18.));
float a=haze*smoothstep(0.,.25,haze-r*.55*(1.-haze)),g=(r*.4+.12)*smoothstep(0.,.6,f)+pow(max(dot(n,normalize(vec3(-.45,.62,.64))),0.),60.)*.8;
gl_FragColor=vec4(mix(dark,lit,g)*a,a);}`;

/** Part name to brightness, and the parts drawn in the signal colour. */
const TONE = {
  carrier: 0.42,
  block: 0.45,
  trolley: 0.5,
  trolley_motor: 0.38,
  core_motor: 0.4,
  splice_0: 0.42,
  plain: 0.8,
  core_top: 0.93,
  read_arm: 1.05,
};
const HOT = new Set(['core_gear', 'drive_pinion', 'trolley_pinion']);

const bytes = (s, T) => {
  const b = atob(s),
    u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return new T(u.buffer);
};

/** Load a model once per URL. onProgress gets 0..1 while the bytes arrive. */
const cache = new Map();
export function loadModel(url, onProgress) {
  const key = String(url);
  if (!cache.has(key))
    cache.set(
      key,
      (async () => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`gimbal model: ${res.status}`);
        const total = +res.headers.get('content-length') || 1.12e6,
          reader = res.body.getReader(),
          parts = [];
        let got = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          parts.push(value);
          got += value.length;
          onProgress?.(Math.min(0.98, got / total));
        }
        return JSON.parse(await new Blob(parts).text());
      })().catch((e) => {
        cache.delete(key);
        throw e;
      }),
    );
  return cache.get(key);
}

export function createGimbal(canvas, model) {
  const g = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!g) return null;
  const program = (fs) => {
    const pr = g.createProgram();
    for (const [type, src] of [
      [g.VERTEX_SHADER, VERT],
      [g.FRAGMENT_SHADER, fs],
    ]) {
      const s = g.createShader(type);
      g.shaderSource(s, src);
      g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s));
      g.attachShader(pr, s);
    }
    g.bindAttribLocation(pr, 0, 'p');
    g.bindAttribLocation(pr, 1, 'n');
    g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr));
    const u = {};
    for (let i = 0; i < g.getProgramParameter(pr, g.ACTIVE_UNIFORMS); i++) {
      const { name } = g.getActiveUniform(pr, i);
      u[name] = g.getUniformLocation(pr, name);
    }
    return { pr, u };
  };
  const fill = program(FILL),
    line = program(LINE),
    stat = program(STATIC);
  const buffer = (type, data) => {
    const b = g.createBuffer();
    g.bindBuffer(type, b);
    g.bufferData(type, data, g.STATIC_DRAW);
    return b;
  };
  /** positions and normals interleaved, plus an index */
  const mesh = (pos, nor, idx) => {
    const n = pos.length / 3,
      v = new Float32Array(n * 6);
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        v[i * 6 + k] = pos[i * 3 + k];
        v[i * 6 + 3 + k] = nor ? nor[i * 3 + k] : 0;
      }
    return { v: buffer(g.ARRAY_BUFFER, v), i: idx && buffer(g.ELEMENT_ARRAY_BUFFER, idx), n: idx ? idx.length : n };
  };
  const from = (a, k) => Float32Array.from(a, (x) => x / k);
  const geo = {};
  for (const name in model.geo) {
    const m = model.geo[name];
    geo[name] = {
      solid: mesh(from(bytes(m.p, Int16Array), 100), from(bytes(m.n, Int8Array), 127), bytes(m.i, Uint16Array)),
      lines: mesh(from(bytes(m.l, Int16Array), 100)),
    };
  }
  const ball = (() => {
    const p = [],
      ix = [],
      U = 56,
      R = 36;
    for (let r = 0; r <= R; r++)
      for (let u = 0; u <= U; u++) {
        const a = (r / R) * Math.PI,
          b = (u / U) * Math.PI * 2;
        p.push(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a));
      }
    for (let r = 0; r < R; r++)
      for (let u = 0; u < U; u++) {
        const a = r * (U + 1) + u,
          b = a + U + 1;
        ix.push(a, b, a + 1, b, b + 1, a + 1);
      }
    return mesh(p, p, new Uint16Array(ix));
  })();
  const bind = (m) => {
    g.bindBuffer(g.ARRAY_BUFFER, m.v);
    g.enableVertexAttribArray(0);
    g.vertexAttribPointer(0, 3, g.FLOAT, false, 24, 0);
    g.enableVertexAttribArray(1);
    g.vertexAttribPointer(1, 3, g.FLOAT, false, 24, 12);
    if (m.i) g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, m.i);
  };
  const tris = (m) => {
    bind(m);
    g.drawElements(g.TRIANGLES, m.n, g.UNSIGNED_SHORT, 0);
  };

  return {
    /**
     * w, h in CSS px; cx, cy where the centre sits; px pixels per millimetre; core the memory's radius in px.
     * colours are { dark, lit, ink, contour, signal }, each [r, g, b] 0..1. pose comes from gimbalPose().
     */
    draw({ w, h, dpr, cx, cy, px, core, open, haze, now, yaw, pitch, solid, line: lineA, colours: c, pose }) {
      const bw = Math.round(w * dpr),
        bh = Math.round(h * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      const az = pose.camera[0] + yaw,
        el = Math.max(-1.45, Math.min(1.45, pose.camera[1] + pitch));
      const V = lookAtOrigin(
        [Math.sin(az) * Math.cos(el) * DIST, -Math.cos(az) * Math.cos(el) * DIST, Math.sin(el) * DIST],
        [0, 0, 1],
      );
      const P = project({ w, h, cx, cy, px, dist: DIST, near: 60, far: 4000 });
      const use = ({ pr, u }) => {
        g.useProgram(pr);
        g.uniformMatrix4fv(u.V, false, V);
        g.uniformMatrix4fv(u.P, false, P);
        g.uniform1f(u.grow, 0);
        if (u.sweep) g.uniform1f(u.sweep, pose.sweep);
        if (u.dpr) g.uniform1f(u.dpr, dpr);
        if (u.dark) {
          g.uniform3fv(u.dark, c.dark);
          g.uniform3fv(u.lit, c.lit);
        }
        return u;
      };
      const each = (fn) => {
        for (const [name, group, place] of model.inst)
          if (!pose.hidden.has(group)) fn(name, group, mul(pose.groups[group], place));
      };

      g.viewport(0, 0, bw, bh);
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      g.enable(g.DEPTH_TEST);
      g.disable(g.BLEND);
      g.disable(g.CULL_FACE);
      const memory = scale(Math.max(0.01, core / px));
      let u = use(line);
      if (open > 0) {
        g.colorMask(false, false, false, false);
        g.uniformMatrix4fv(u.M, false, memory);
        tris(ball);
        g.colorMask(true, true, true, true);
      }

      u = use(fill);
      g.uniform1f(u.solid, pose.solid * solid);
      g.uniform3fv(u.signal, c.signal);
      g.enable(g.POLYGON_OFFSET_FILL);
      g.polygonOffset(1.2, 2);
      each((name, group, M) => {
        g.uniformMatrix4fv(u.M, false, M);
        g.uniform1f(u.tone, TONE[name] || 1);
        g.uniform1f(u.hot, HOT.has(name) ? 1 : group === 'port0' ? pose.portHot : 0);
        tris(geo[name].solid);
      });
      g.disable(g.POLYGON_OFFSET_FILL);

      u = use(line);
      g.uniform1f(u.line, lineA);
      g.uniform3fv(u.ink, c.ink);
      each((name, _g, M) => {
        const m = geo[name].lines;
        g.uniformMatrix4fv(u.M, false, M);
        bind(m);
        g.drawArrays(g.LINES, 0, m.n);
      });
      g.uniform3fv(u.ink, c.contour);
      g.uniform1f(u.grow, 0.22 + 0.33 * pose.solid);
      g.enable(g.CULL_FACE);
      g.cullFace(g.FRONT);
      each((name, _g, M) => {
        g.uniformMatrix4fv(u.M, false, M);
        tris(geo[name].solid);
      });
      g.disable(g.CULL_FACE);

      if (open > 0 && haze > 0.01) {
        u = use(stat);
        g.uniformMatrix4fv(u.M, false, scale((core / px) * 1.002));
        g.uniform1f(u.haze, haze);
        g.uniform1f(u.now, now);
        g.enable(g.BLEND);
        g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
        g.depthMask(false);
        tris(ball);
        g.depthMask(true);
        g.disable(g.BLEND);
      }
    },
    destroy() {
      g.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
