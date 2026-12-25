/**
 * The film finish: takes a finished picture and gives it the look of a projected title. Light spreads in two sizes,
 * colour splits toward the edges, the corners lose focus and fall away, and grain sits on top. Runs once per still.
 *   film(canvas, { bloom: 1, fringe: 1, soft: 1, grain: 1, shade: 1 })  returns a new canvas of the same size
 */
const VS = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 u;uniform sampler2D s,b1,b2;uniform vec2 r;uniform float uB,uF,uS,uG,uV;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 c=u-.5;float a=r.x/r.y;float d=length(c*vec2(min(a,1.6),1.))*1.25;float e=smoothstep(.34,1.05,d);
 vec2 k=c*(.0002+.0032*e*d)*uF;float rad=e*e*2.6*uS*r.y/1080.;vec3 o=vec3(0.);
 for(int i=0;i<13;i++){float f=float(i);vec2 q=sqrt(f/13.)*rad*vec2(cos(f*2.39996),sin(f*2.39996))/r;o+=vec3(texture2D(s,u+k*1.6+q).r,texture2D(s,u+q).g,texture2D(s,u-k*1.6+q).b);}o/=13.;
 vec3 g1=vec3(texture2D(b1,u+k).r,texture2D(b1,u).g,texture2D(b1,u-k).b),g2=texture2D(b2,u).rgb;
 o=1.-(1.-o)*(1.-clamp(g1*.6*uB,0.,1.))*(1.-clamp(g2*.55*uB,0.,1.));
 o*=1.-uV*.5*smoothstep(.5,1.25,d);
 float n=h(floor(u*r/max(1.,r.y/1300.)))-.5;o+=n*(.035+.05*sqrt(max(o.g,o.r*.6)))*uG;gl_FragColor=vec4(o,1.);}`;
export function film(src, { bloom = 1, fringe = 1, soft = 1, grain = 1, shade = 1 } = {}) {
  const W = src.width,
    H = src.height,
    cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const gl = cv.getContext('webgl', { preserveDrawingBuffer: true, alpha: false });
  if (!gl) return src;
  // light sources: the picture shrunk in halves, brightened, then blurred by growing back through the sizes
  const small = (n, amp) => {
    let a = src,
      w = W,
      h = H;
    const down = [];
    while (h > n) {
      w = Math.max(1, Math.round(w / 2));
      h = Math.max(1, Math.round(h / 2));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(a, 0, 0, w, h);
      down.push((a = c));
    }
    const t = down[Math.max(0, down.length - 3)] || src,
      c = document.createElement('canvas');
    c.width = t.width;
    c.height = t.height;
    const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    const k = 14,
      s = (t.height / n) * 1.1;
    x.globalCompositeOperation = 'lighter';
    x.globalAlpha = amp / k;
    for (let i = 0; i < k; i++) {
      const q = Math.sqrt((i + 0.5) / k) * s,
        b = i * 2.39996;
      x.drawImage(a, q * Math.cos(b), q * Math.sin(b), c.width, c.height);
    }
    return c;
  };
  const sh = (t, q) => {
      const o = gl.createShader(t);
      gl.shaderSource(o, q);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      return o;
    },
    p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(p);
  gl.useProgram(p);
  const tex = (i, im, n) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    for (const [k, v] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.uniform1i(gl.getUniformLocation(p, n), i);
  };
  tex(0, src, 's');
  tex(1, small(200, 1.5), 'b1');
  tex(2, small(38, 1.9), 'b2');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const l = gl.getAttribLocation(p, 'p');
  gl.enableVertexAttribArray(l);
  gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  for (const [n, v] of [
    ['uB', bloom],
    ['uF', fringe],
    ['uS', soft],
    ['uG', grain],
    ['uV', shade],
  ])
    gl.uniform1f(gl.getUniformLocation(p, n), v);
  gl.uniform2f(gl.getUniformLocation(p, 'r'), W, H);
  gl.viewport(0, 0, W, H);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  out.getContext('2d').drawImage(cv, 0, 0);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return out;
}
