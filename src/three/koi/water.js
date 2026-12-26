/* The water. The scene is drawn first with its depth; then every ray that crosses the glass is marched to the first solid thing,
   gathering light shafts, the lure's glow and the projector's amber, and losing colour as it goes. Glass, bloom and film come last. */
import * as THREE from '../../vendor/three.module.min.js';
export const TANK = { R: 3.85, H: 2.85 };
export const CAUSTIC = `float caustic(vec3 w, float t){ vec2 p = mod(w.xz * 1.15 + vec2(w.y * .16, -w.y * .10), 6.28318) - 250.; vec2 i = p; float c = 1.; t = t * .55 + 23.; for (int n = 0; n < 3; n++) { float q = t * (1. - 3.5 / float(n + 1)); i = p + vec2(cos(q - i.x) + sin(q + i.y), sin(q - i.y) + cos(q + i.x)); c += 1. / length(vec2(p.x / (sin(i.x + q) / .005), p.y / (cos(i.y + q) / .005))); } c = 1.17 - pow(c / 3., 1.4); return min(pow(abs(c), 8.), 1.6); }\n`;
const FV = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  HS = THREE.HalfFloatType;
export class Lens {
  constructor(r) {
    this.r = r;
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.q.frustumCulled = false;
    this.s = new THREE.Scene();
    this.s.add(this.q);
    this.c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const T = () => ({ value: null }),
      V = () => ({ value: new THREE.Vector2() }),
      V3 = () => ({ value: new THREE.Vector3() }),
      pass = (uniforms, f) =>
        new THREE.ShaderMaterial({
          uniforms,
          vertexShader: FV,
          fragmentShader: 'varying vec2 u;\n' + f,
          depthTest: false,
          depthWrite: false,
        });
    const W = (this.W = {
      tD: T(),
      near: { value: 0.1 },
      far: { value: 100 },
      tan: V(),
      eye: V3(),
      inv: { value: new THREE.Matrix3() },
      uTime: { value: 0 },
      lure: V3(),
      lureK: { value: 1 },
      amber: { value: 0 },
      tap: V3(),
      tapT: { value: 9 },
    });
    const RAY = `uniform sampler2D tD; uniform float near, far, uTime, lureK, amber, tapT; uniform vec2 tan2; uniform vec3 eye, lure, tap; uniform mat3 inv; const float R = ${TANK.R.toFixed(3)}, H = ${TANK.H.toFixed(3)};
      float dz(vec2 p){ float z = texture2D(tD, p).x; return near * far / (far - z * (far - near)); } vec3 ray(vec2 p){ return inv * vec3((p * 2. - 1.) * tan2, -1.); }
      vec2 hit(vec3 o, vec3 d){ float a = dot(d.xz, d.xz), b = dot(o.xz, d.xz), c = dot(o.xz, o.xz) - R * R, h = b * b - a * c; if (h < 0.) return vec2(1., -1.); h = sqrt(h); vec2 t = vec2(-b - h, -b + h) / a; float y0 = (-H - o.y) / d.y, y1 = (H - o.y) / d.y; return vec2(max(max(t.x, min(y0, y1)), 0.), min(t.y, max(y0, y1))); }\n`;
    W.tan2 = W.tan;
    delete W.tan;
    this.vol = pass(
      W,
      `${RAY}${CAUSTIC} void main(){ vec3 d = ray(u); vec2 t = hit(eye, d); if (t.x >= t.y) { gl_FragColor = vec4(0., 0., 0., 1.); return; } float te = min(t.y, dz(u)), l = length(d), span = max(0., te - t.x); if (span <= 0.) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
      float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), st = span / 20.; vec3 c = vec3(0.); float tr = 1.;
      for (int i = 0; i < 20; i++) { vec3 p = eye + d * (t.x + (float(i) + j) * st); float up = (p.y + H) / (2. * H); float sh = caustic(vec3(p.x, p.y * .3, p.z) * .34, uTime * .6) * exp(-(1. - up) * 1.5);
        vec3 q = p - lure; float g = 1. / (.10 + dot(q, q)); float rr = length(p.xz) / R; vec3 k = vec3(.0016, .0095, .0120) * (.25 + 1.5 * up * up) + vec3(.050, .165, .155) * sh * .62 + vec3(.06, .52, .45) * g * .060 * lureK;
        k += vec3(1., .26, .05) * amber * (.052 * exp(-(p.y + H) * 1.25) * smoothstep(1., .35, rr) + .020 * smoothstep(.95, .85, abs(rr - .0)) * smoothstep(.10, .0, abs(rr - .62)) * exp(-(p.y + H) * .6)); 
        float ds = st * l; c += tr * k * ds; tr *= exp(-ds * .055); } gl_FragColor = vec4(c, tr); }`,
    );
    this.mix = pass(
      { ...W, t: T(), v: T(), asp: { value: 1 } },
      `${RAY} uniform sampler2D t, v; uniform float asp;
      vec3 room(vec3 d){ float a = atan(d.x, d.z), y = d.y; float s1 = smoothstep(.20, .13, abs(a - .85)) * smoothstep(.75, .4, abs(y - .15)), s2 = smoothstep(.09, .05, abs(a + 1.35)) * smoothstep(.8, .5, abs(y)), s3 = smoothstep(.05, .02, abs(a + 1.62)) * smoothstep(.8, .5, abs(y)), s4 = smoothstep(.3, .1, abs(abs(a) - 2.7)) * smoothstep(.6, .1, abs(y - .2)) * .5; return vec3(.86, .97, 1.) * (s1 * .8 + s2 * .7 + s3 * .45 + s4) + vec3(.012, .03, .035); }
      void main(){ vec3 d0 = ray(u), d = normalize(d0); float l = length(d0); vec2 h = hit(eye, d0); vec2 uu = u; bool in_ = h.x < h.y && dz(u) > h.x;
        float ndv = 1.; vec3 n = vec3(0.), p = vec3(0.); if (h.x < h.y) { p = eye + d0 * h.x; n = normalize(vec3(p.x, 0., p.z)); ndv = clamp(-dot(n, d), 0., 1.); }
        if (in_) { float side = sign(dot(n, inv[0])); uu.x += side * pow(1. - ndv, 4.) * .05 / asp; uu += vec2(sin(p.y * 5. + uTime * 1.3), cos(p.y * 4. + uTime)) * .00045; if (dz(uu) < h.x) uu = u; }
        vec4 w = texture2D(v, uu); vec3 c = texture2D(t, uu).rgb; if (!(dot(c, vec3(1.)) < 1e4)) c = vec3(0.);
        if (in_) { bool thru = dz(uu) > h.y; c = c * w.a * (thru ? .55 : 1.) + w.rgb; float f = .035 + .965 * pow(1. - ndv, 5.); c += room(reflect(d, n)) * min(f, .85) * (abs(p.y) < H - .001 ? 1. : 0.);
          vec3 b = eye + d0 * h.y; vec3 nb = -normalize(vec3(b.x, 0., b.z)); if (thru) c += room(reflect(d, nb)) * (.012 + .18 * pow(1. - abs(dot(nb, d)), 5.)) * w.a;
          c += vec3(.20, .62, .58) * smoothstep(.26, .0, ndv) * .16;                                                   // the thick rim of the glass
          // etched scale, and rings that run from a tap
          float a = atan(p.x, p.z), ay = fwidth(p.y) + 1e-5; float g = 0.; for (int i = 0; i < 3; i++) { float da = abs(mod(a - float(i) * 2.0944 - .55 + 3.14159, 6.28318) - 3.14159) * R; float yy = p.y * 5., m = abs(fract(yy + .5) - .5) / 5., long_ = mod(floor(yy + .5), 5.) == 0. ? .20 : .09; g += smoothstep(ay * 1.4, 0., m) * step(da, long_) * step(abs(p.y), 2.2); }
          c += vec3(.75, .9, .86) * g * .16;
          float dt = distance(p, tap); if (tapT < 3.) { float r = tapT * 1.5; float o = 0.; for (int i = 0; i < 3; i++) { float q = r - float(i) * .22; if (q > 0.) o += smoothstep(.030, .0, abs(dt - q)) * exp(-q * 1.5); } o += smoothstep(.05, .0, dt) * exp(-tapT * 3.); c += vec3(1., .62, .30) * o * 1.3; } }
        gl_FragColor = vec4(c, 1.); }`,
    );
    this.hot = pass(
      { t: T(), px: V() },
      'uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i % 2), float(i / 2)) * 2. - 1.; vec3 s = min(texture2D(t, u + o * px).rgb, vec3(7.)); c += s * smoothstep(.55, 1.5, max(s.r, max(s.g, s.b))); } gl_FragColor = vec4(c * .25, 1.); }',
    );
    this.blr = pass(
      { t: T(), d: V() },
      'uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = vec3(0.); float w = 0.; for (int i = -6; i <= 6; i++) { float g = exp(-float(i * i) / 14.); c += texture2D(t, u + d * float(i)).rgb * g; w += g; } gl_FragColor = vec4(c / w, 1.); }',
    );
    this.out = pass(
      { t: T(), a: T(), b: T(), c: T(), res: V(), uTime: W.uTime, fade: { value: 1 } },
      `uniform sampler2D t, a, b, c; uniform vec2 res; uniform float uTime, fade; float h(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
      vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      void main(){ vec2 d = u - .5, s = d * dot(d, d) * .005; vec3 k = vec3(texture2D(t, u + s).r, texture2D(t, u).g, texture2D(t, u - s).b); k += texture2D(a, u).rgb * .14 + texture2D(b, u).rgb * .13 + texture2D(c, u).rgb * .15; k *= 1. - .55 * smoothstep(.35, .95, length(d * vec2(1.1, .95))); k = aces(k * 1.02);
        k = mix(k * 12.92, 1.055 * pow(max(k, vec3(.0001)), vec3(1. / 2.4)) - .055, step(.0031308, k)); k += (h(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .028; gl_FragColor = vec4(k * fade, 1.); }`,
    );
  }
  size(W, H) {
    this.w = W;
    this.h = H;
    for (const k in this.rt || {}) {
      this.rt[k].depthTexture?.dispose();
      this.rt[k].dispose();
    }
    const mk = (d, o = {}) =>
      new THREE.WebGLRenderTarget(Math.max(1, Math.round(W / d)), Math.max(1, Math.round(H / d)), {
        type: HS,
        depthBuffer: false,
        ...o,
      });
    this.rt = {
      m: mk(1, { depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }),
      v: mk(2),
      v2: mk(2),
      c: mk(1),
      a: mk(4),
      a2: mk(4),
      b: mk(8),
      b2: mk(8),
      d: mk(20),
      d2: mk(20),
    };
  }
  go(m, to) {
    this.q.material = m;
    this.r.setRenderTarget(to);
    this.r.render(this.s, this.c);
  }
  blur(src, tmp, dst, d) {
    const b = this.blr.uniforms;
    b.t.value = src.texture;
    b.d.value.set((1 / dst.width) * d, 0);
    this.go(this.blr, tmp);
    b.t.value = tmp.texture;
    b.d.value.set(0, (1 / dst.height) * d);
    this.go(this.blr, dst);
  }
  render(scene, cam) {
    const { W, rt, r } = this;
    r.setRenderTarget(rt.m);
    r.clear();
    r.render(scene, cam);
    W.tD.value = rt.m.depthTexture;
    W.near.value = cam.near;
    W.far.value = cam.far;
    const t = Math.tan((cam.fov * Math.PI) / 360);
    W.tan2.value.set(t * cam.aspect, t);
    W.eye.value.copy(cam.position);
    W.inv.value.setFromMatrix4(cam.matrixWorld);
    this.go(this.vol, rt.v);
    const m = this.mix.uniforms;
    m.t.value = rt.m.texture;
    m.v.value = rt.v.texture;
    m.asp.value = cam.aspect;
    this.go(this.mix, rt.c);
    this.hot.uniforms.t.value = rt.c.texture;
    this.hot.uniforms.px.value.set(1 / this.w, 1 / this.h);
    this.go(this.hot, rt.a2);
    this.blur(rt.a2, rt.a, rt.a2, 0.8);
    this.blur(rt.a2, rt.b, rt.b2, 1);
    this.blur(rt.b2, rt.d, rt.d2, 1);
    const o = this.out.uniforms;
    o.t.value = rt.c.texture;
    o.a.value = rt.a2.texture;
    o.b.value = rt.b2.texture;
    o.c.value = rt.d2.texture;
    o.res.value.set(this.w, this.h);
    this.go(this.out, null);
  }
  dispose() {
    for (const k in this.rt || {}) {
      this.rt[k].depthTexture?.dispose();
      this.rt[k].dispose();
    }
    this.rt = null;
  }
}
