/**
 * Draws hologram models. One hidden WebGL canvas serves every hologram on the page and hands each one a finished
 * picture, because browsers allow only a few live WebGL contexts.
 */
const VS = `
attribute vec3 aP;attribute vec3 aN;attribute vec3 aD;attribute float aT;attribute float aK;
uniform mat3 uR;uniform vec4 uV;uniform float uX,uDot;
varying vec3 vN,vQ;varying float vT,vK,vZ;
void main(){vec3 p=aP+aD*uX;vQ=p;vec3 q=uR*p;vN=uR*aN;vT=aT;vK=aK;vZ=q.z;
 float w=1.-q.z*.16;gl_Position=vec4(q.x*uV.x,q.y*uV.y,-q.z*.22*w,w);gl_PointSize=max(1.,aK*uDot/w);}`;
const FS = `
precision highp float;
uniform vec3 uDeep,uInk,uHot;uniform float uMode,uCut,uA,uPx,uTime,uGlow;
varying vec3 vN,vQ;varying float vT,vK,vZ;
vec3 ramp(float t){return t<.5?mix(uDeep,uInk,t*2.):mix(uInk,uHot,clamp(t*2.-1.,0.,1.));}
void main(){
 if(vQ.x>uCut)discard;
 if(uMode>1.5){vec2 c=gl_PointCoord-.5;if(uMode>2.5&&dot(c,c)>.25)discard;float z=smoothstep(-1.2,1.,vZ);float t=clamp(.3+vT*.55+z*.2,0.,1.);float a=uA*vK*(.22+.78*z);vec3 e=ramp(t)*a;gl_FragColor=vec4(e,max(e.r,max(e.g,e.b)));return;}
 vec3 n=normalize(vN);float back=0.;if(!gl_FrontFacing){n=-n;back=1.;}
 float key=max(0.,dot(n,normalize(vec3(-.45,.75,.6)))),fill=max(0.,dot(n,normalize(vec3(.8,-.25,.35)))),rim=pow(1.-max(0.,n.z),2.6);
 float line=.93+.07*step(.5,fract(gl_FragCoord.y/(3.*uPx)));
 float band=smoothstep(.06,0.,abs(fract(vQ.y*.5+uTime*.05)-.5))*.12;
 float l=(.03+pow(key,3.)*.85+key*.1+fill*.1)*(.3+vT*1.1)+rim*(.14+.42*vT)*uGlow+band;
 if(vT>1.1)l=1.;
 l*=.62+.38*smoothstep(-1.1,.8,vZ);
 vec3 c=uDeep*.22+uDeep*l*1.1;c=mix(c,ramp(clamp(l,0.,1.)),smoothstep(.06,.5,l));c*=smoothstep(-.02,.42,l)*.92+.08;
 if(back>.5&&uCut<4.){float h=step(.55,fract((gl_FragCoord.x+gl_FragCoord.y)/(7.*uPx)));c=mix(uInk*.34,uInk*.85,h);}
 c*=line;
 if(uMode>.5){float a=uA*(rim*.85+key*.2+.05)*(.4+vT);c=ramp(clamp(.25+rim*.5+vT*.35,0.,1.))*a;gl_FragColor=vec4(c,max(c.r,max(c.g,c.b)));return;}
 gl_FragColor=vec4(c,1.);}`;
let gl,
  cv,
  prog,
  U,
  bad = false;
const bufs = new Map(),
  A = {};
function init() {
  if (gl || bad) return !bad;
  cv = document.createElement('canvas');
  gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return !(bad = true);
  const sh = (t, s) => {
    const o = gl.createShader(t);
    gl.shaderSource(o, s);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    return o;
  };
  prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  U = Object.fromEntries(
    ['uR', 'uV', 'uX', 'uDot', 'uDeep', 'uInk', 'uHot', 'uMode', 'uCut', 'uA', 'uPx', 'uTime', 'uGlow'].map((n) => [
      n,
      gl.getUniformLocation(prog, n),
    ]),
  );
  for (const n of ['aP', 'aN', 'aD', 'aT', 'aK']) A[n] = gl.getAttribLocation(prog, n);
  cv.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    gl = null;
    bufs.clear();
  });
  return true;
}
function buffers(m) {
  let b = bufs.get(m.key);
  if (b) return b;
  if (bufs.size > 24) {
    const [k, o] = bufs.entries().next().value;
    for (const q of ['fill', 'line', 'dot']) gl.deleteBuffer(o[q]);
    bufs.delete(k);
  }
  b = {};
  for (const q of ['fill', 'line', 'dot']) {
    b[q] = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b[q]);
    gl.bufferData(gl.ARRAY_BUFFER, m[q], gl.STATIC_DRAW);
  }
  bufs.set(m.key, b);
  return b;
}
const LAY = {
  fill: [10, { aP: 0, aN: 3, aD: 6, aT: 9 }],
  line: [8, { aP: 0, aD: 3, aT: 6, aK: 7 }],
  dot: [8, { aP: 0, aD: 3, aT: 6, aK: 7 }],
};
function bind(b, kind) {
  gl.bindBuffer(gl.ARRAY_BUFFER, b[kind]);
  const [n, at] = LAY[kind],
    size = { aP: 3, aN: 3, aD: 3, aT: 1, aK: 1 };
  for (const k in A) {
    if (A[k] < 0) continue;
    if (at[k] === undefined) {
      gl.disableVertexAttribArray(A[k]);
      gl.vertexAttrib3f(A[k], 1, 1, 1);
    } else {
      gl.enableVertexAttribArray(A[k]);
      gl.vertexAttribPointer(A[k], size[k], gl.FLOAT, false, n * 4, at[k] * 4);
    }
  }
}

/**
 * Render one model into a picture of w by h device pixels and draw it on ctx.
 * o: { yaw, pitch, roll, zoom, explode, cut, style: solid|xray|wire|points, deep, ink, hot (0..1 rgb), px, time }
 */
export function drawHolo(ctx, m, w, h, o) {
  if (!init()) return false;
  if (cv.width < w || cv.height < h) {
    cv.width = Math.max(cv.width, w);
    cv.height = Math.max(cv.height, h);
  }
  const b = buffers(m),
    D = Math.PI / 180,
    cy = Math.cos(o.yaw * D),
    sy = Math.sin(o.yaw * D),
    cp = Math.cos(o.pitch * D),
    sp = Math.sin(o.pitch * D),
    cr = Math.cos((o.roll || 0) * D),
    sr = Math.sin((o.roll || 0) * D);
  // column-major: roll * pitch * yaw
  const X = [cy, 0, -sy],
    Y = [0, 1, 0],
    Z = [sy, 0, cy],
    tip = (v) => {
      const y = v[1] * cp - v[2] * sp,
        z = v[1] * sp + v[2] * cp;
      return [v[0] * cr - y * sr, v[0] * sr + y * cr, z];
    };
  gl.viewport(0, cv.height - h, w, h);
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(0, cv.height - h, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.depthMask(true);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const s = o.zoom * 0.8,
    k = Math.min(w, h);
  gl.uniformMatrix3fv(U.uR, false, [...tip(X), ...tip(Y), ...tip(Z)]);
  gl.uniform4f(U.uV, (s * k) / w, (s * k) / h, 0, 0);
  gl.uniform1f(U.uX, o.explode || 0);
  gl.uniform1f(U.uCut, o.cut >= 1 ? 9 : o.cut * 2.4 - 1.2);
  gl.uniform3fv(U.uDeep, o.deep);
  gl.uniform3fv(U.uInk, o.ink);
  gl.uniform3fv(U.uHot, o.hot);
  gl.uniform1f(U.uPx, o.px || 1);
  gl.uniform1f(U.uTime, o.time || 0);
  gl.uniform1f(U.uGlow, 1);
  gl.uniform1f(U.uDot, Math.max(1.2, k / 420));
  const pass = (kind, mode, a, from = 0, n) => {
    bind(b, kind);
    gl.uniform1f(U.uMode, mode);
    gl.uniform1f(U.uA, a);
    gl.drawArrays(
      kind === 'fill' ? gl.TRIANGLES : kind === 'line' ? gl.LINES : gl.POINTS,
      from,
      n ?? m[kind].length / LAY[kind][0],
    );
  };
  const add = () => {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.depthMask(false);
    },
    st = o.style;
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.disable(gl.BLEND);
  if (st === 'solid') {
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 2);
    pass('fill', 0, 1);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    add();
    pass('line', 2, 0.5);
    if (m.own) pass('dot', 3, 0.9, 0, m.own);
  } else {
    add();
    gl.disable(gl.DEPTH_TEST);
    if (st === 'xray') {
      pass('fill', 1, 0.2);
      pass('line', 2, 0.3);
      if (m.own) pass('dot', 3, 0.6, 0, m.own);
    } else if (st === 'wire') {
      pass('line', 2, 0.55);
      if (m.own) pass('dot', 3, 0.7, 0, m.own);
    } else {
      pass('dot', 3, 0.62);
      pass('line', 2, 0.05);
    }
  }
  gl.disable(gl.SCISSOR_TEST);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(cv, 0, 0, w, h, 0, 0, w, h);
  return true;
}
