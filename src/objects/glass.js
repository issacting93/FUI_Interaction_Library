/**
 * The glass sphere shared by every object: refraction with dispersion, specular, Fresnel and limb darkening.
 * The caller draws a flat texture (2D canvas); the sphere rolls it like a decal. Ported from the Memory Archive orb.
 */
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;
uniform vec2 res;uniform sampler2D tx;uniform vec2 roll;uniform float refr,zoom,shine,chroma;uniform vec3 bg,edge;
vec3 S(vec2 uv){return texture2D(tx,clamp(uv,0.,1.)).rgb;}
float A(vec2 uv){return texture2D(tx,clamp(uv,0.,1.)).a;}
void main(){
  vec2 p=(gl_FragCoord.xy/res)*2.-1.;vec2 d=p/.63;float r2=dot(d,d);
  if(r2>1.){gl_FragColor=vec4(0.);return;}
  vec3 N=vec3(d,sqrt(1.-r2));float fr=N.z;
  vec3 V=vec3(0.,0.,-1.);
  float ya=roll.x*1.1,pi=roll.y,cy=cos(ya),sy=sin(ya),cp=cos(pi),sp=sin(pi);
  vec3 q1=vec3(N.x*cy-N.z*sy,N.y,N.x*sy+N.z*cy);
  vec3 q=vec3(q1.x,q1.y*cp-q1.z*sp,q1.y*sp+q1.z*cp);
  vec2 base=q.xy*zoom;float front=smoothstep(-.02,.22,q.z);
  vec3 rr=refract(V,N,1./1.40),rg=refract(V,N,1./1.45),rb=refract(V,N,1./1.51);
  float rf=.22*refr;
  vec2 ur=.5+base+rr.xy*rf,ug=.5+base+rg.xy*rf,ub=.5+base+rb.xy*rf;
  vec3 m=vec3(S(ur).r,S(ug).g,S(ub).b)*front;float al=A(ug)*front;
  vec3 g=mix(bg,m/max(al,.001),al);
  g=mix(vec3(dot(g,vec3(.299,.587,.114))),g,chroma);
  vec3 L=normalize(vec3(-.4,.6,.7));float spec=pow(max(dot(reflect(-L,N),vec3(0,0,1)),0.),70.);
  g+=spec*.9*shine;
  float F=.04+.96*pow(1.-fr,5.);g=mix(g,vec3(1.),F*.4*shine);
  g*=1.-.55*pow(1.-fr,2.5);
  g=mix(g,edge,smoothstep(.955,1.,r2)*.9);
  float e=smoothstep(1.,.985,r2);gl_FragColor=vec4(g*e,e);
}`;

export function createGlass(canvas) {
  const g = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true });
  if (!g) return null;
  const sh = (t, s) => {
    const o = g.createShader(t);
    g.shaderSource(o, s);
    g.compileShader(o);
    if (!g.getShaderParameter(o, g.COMPILE_STATUS)) {
      console.warn(g.getShaderInfoLog(o));
      return null;
    }
    return o;
  };
  const v = sh(g.VERTEX_SHADER, VS),
    f = sh(g.FRAGMENT_SHADER, FS);
  if (!v || !f) return null;
  const pr = g.createProgram();
  g.attachShader(pr, v);
  g.attachShader(pr, f);
  g.linkProgram(pr);
  if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null;
  g.useProgram(pr);
  const b = g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, b);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
  const al = g.getAttribLocation(pr, 'a');
  g.enableVertexAttribArray(al);
  g.vertexAttribPointer(al, 2, g.FLOAT, false, 0, 0);
  const U = {};
  ['res', 'tx', 'roll', 'refr', 'zoom', 'shine', 'chroma', 'bg', 'edge'].forEach(
    (k) => (U[k] = g.getUniformLocation(pr, k)),
  );
  const tex = g.createTexture();
  g.bindTexture(g.TEXTURE_2D, tex);
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  g.uniform1i(U.tx, 0);
  const c3 = (c) => [c[0] / 255, c[1] / 255, c[2] / 255];
  return {
    /** opts: { src, roll:{x,y}, refr, zoom, shine, chroma (0 greyscale .. 1 full colour fringes), bg:[r,g,b], edge:[r,g,b] } colours 0..255 */
    draw({ src, roll, refr = 1, zoom = 0.5, shine = 1, chroma = 0, bg, edge }) {
      if (!src.width) return;
      g.viewport(0, 0, canvas.width, canvas.height);
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT);
      g.bindTexture(g.TEXTURE_2D, tex);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src);
      g.uniform2f(U.res, canvas.width, canvas.height);
      g.uniform2f(U.roll, roll.x, roll.y);
      g.uniform1f(U.refr, refr);
      g.uniform1f(U.zoom, zoom);
      g.uniform1f(U.shine, shine);
      g.uniform1f(U.chroma, chroma);
      g.uniform3fv(U.bg, c3(bg));
      g.uniform3fv(U.edge, c3(edge));
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    },
    destroy() {
      g.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

/** Roll state shared by objects: drag to roll, follow the cursor, nudge on scroll, spring back. */
export function createRoll(el, getFollow, onChange) {
  const roll = { x: 0, y: 0, vx: 0, vy: 0, drag: null },
    look = { x: 0, y: 0 };
  const clamp = (v, m = 1) => Math.max(-m, Math.min(m, v));
  const down = (e) => {
    roll.drag = { x: e.clientX, y: e.clientY };
    el.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (!roll.drag) return;
    const s = el.clientWidth / 2,
      dx = (e.clientX - roll.drag.x) / s,
      dy = (e.clientY - roll.drag.y) / s;
    roll.drag = { x: e.clientX, y: e.clientY };
    roll.x = clamp(roll.x + dx);
    roll.y = clamp(roll.y - dy);
    roll.vx = dx;
    roll.vy = -dy;
    onChange?.();
  };
  const up = () => {
    roll.drag = null;
    onChange?.();
  };
  const winMove = (e) => {
    const f = getFollow();
    if (!f || e.pointerType !== 'mouse') return;
    const b = el.getBoundingClientRect();
    look.x = clamp(((e.clientX - (b.left + b.width / 2)) / innerWidth) * 1.6 * f, 0.7);
    look.y = clamp((-(e.clientY - (b.top + b.height / 2)) / innerHeight) * 1.6 * f, 0.7);
  };
  let lastY = scrollY;
  const scroll = () => {
    const dy = scrollY - lastY;
    lastY = scrollY;
    const f = getFollow();
    if (!f || roll.drag) return;
    roll.vy += clamp(-dy * 0.0016 * f, 0.12);
    roll.vx += clamp(dy * 0.0005 * f, 0.06);
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  addEventListener('pointermove', winMove, { passive: true });
  addEventListener('scroll', scroll, { passive: true });
  return {
    roll,
    /** Advance the spring by dt frames (1 = 16.7ms). */
    step(dt = 1) {
      if (roll.drag) return;
      const k = Math.pow(0.94, dt);
      roll.vx *= 0.9;
      roll.vy *= 0.9;
      roll.x = clamp(look.x + (roll.x + roll.vx * 0.5 - look.x) * k);
      roll.y = clamp(look.y + (roll.y + roll.vy * 0.5 - look.y) * k);
    },
    reset() {
      roll.x = roll.y = roll.vx = roll.vy = look.x = look.y = 0;
    },
    destroy() {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      removeEventListener('pointermove', winMove);
      removeEventListener('scroll', scroll);
    },
  };
}
