/* Studios, lens and film shared by the 3D pieces. A studio is lights, an environment to reflect and a backdrop; Film draws a scene
   to a target and finishes it: contact shade, lens blur, bloom, light shafts, tone curve and grain. With `clear` the backdrop is left out
   and the result carries its own alpha, so a piece can stand on any theme or inside another instrument. */
import * as THREE from '../vendor/three.module.min.js';
/** A white cyclorama lit by softboxes, with black flags that give pale plates their dark edges. Its backdrop can go dark. */
export function day(renderer, scene) {
  const env = new THREE.Scene(),
    bx = (c, k, x, y, z, w, h, d) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }),
      );
      m.position.set(x, y, z);
      env.add(m);
    };
  env.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(30, 32, 16),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.42, 0.43, 0.45), side: THREE.BackSide }),
    ),
  );
  bx('#ffffff', 5.5, -4, 11, 5, 11, 0.2, 8);
  bx('#fff4e6', 4.2, -13, 3, 4, 0.2, 11, 3);
  bx('#e2f0ff', 3.4, 13, 2, -3, 0.2, 12, 2.2);
  bx('#ffffff', 1.3, 0, -9, 0, 24, 0.2, 24);
  bx('#ff9a3c', 1.6, 12, 0, 8, 0.2, 6, 0.8);
  bx('#4fb7c8', 1.1, -12, -2, -8, 0.2, 8, 1.4);
  for (const [x, z, w] of [
    [-9, 10, 3.6],
    [10, 5, 2.6],
    [-10, -5, 4],
    [4, 14, 2.4],
  ])
    bx('#050505', 1, x, 0, z, w, 18, 0.2);
  const pm = new THREE.PMREMGenerator(renderer),
    t = pm.fromScene(env, 0.02).texture;
  scene.environment = t;
  pm.dispose();
  const key = new THREE.DirectionalLight('#fff6ea', 2.5);
  key.position.set(-5, 9, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 6.5, bottom: -6.5, near: 1, far: 30 });
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.018;
  const rim = new THREE.DirectionalLight('#cfe6ff', 1.1);
  rim.position.set(7, 3, -7);
  scene.add(key, rim);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(14, 64).rotateX(-Math.PI / 2),
    new THREE.ShadowMaterial({ opacity: 0.3, color: '#2a2018', depthWrite: false }),
  );
  floor.receiveShadow = true;
  scene.add(floor);
  // backdrop: brightest behind the subject
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { asp: { value: 1 }, k: { value: 1 }, dark: { value: 0 } },
      vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader:
        'varying vec2 u;uniform float asp,k,dark;void main(){vec2 p=u*vec2(asp,1.);float r=length(p-vec2(-.1,.15));vec3 c=mix(vec3(.90,.905,.905),vec3(.60,.615,.63),smoothstep(.25,2.1,r)*k);c*=1.-.07*k*smoothstep(-.35,-1.,u.y);c=mix(c,mix(vec3(.052,.047,.044),vec3(.012,.011,.012),smoothstep(.1,1.7,r)),dark);gl_FragColor=vec4(c,1.);}',
    }),
  );
  back.frustumCulled = false;
  back.renderOrder = -10;
  scene.add(back);
  return { key, rim, floor, back };
}
/** A dark studio with one warm key and a cold rim. */
export function night(renderer, scene) {
  const env = new THREE.Scene(),
    bx = (c, k, x, y, z, w, h, d) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }),
      );
      m.position.set(x, y, z);
      env.add(m);
    };
  env.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(30, 32, 16),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.053, 0.06), side: THREE.BackSide }),
    ),
  );
  bx('#fff3e4', 5, -7, 12, 7, 9, 0.2, 6);
  bx('#ffffff', 2.6, -14, 2, 3, 0.2, 12, 2.4);
  bx('#a9cbff', 3.2, 14, 4, -5, 0.2, 13, 2.6);
  bx('#ffd2ae', 1.1, 9, -6, 12, 6, 0.2, 3);
  bx('#8fb6c9', 1.2, -8, -3, -13, 5, 9, 0.2);
  bx('#ffffff', 0.5, 0, 1, 17, 10, 5, 0.2);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.03).texture;
  pm.dispose();
  const key = new THREE.DirectionalLight('#fff0df', 3.1);
  key.position.set(-9, 13, 12);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -9.5, right: 9.5, top: 10.5, bottom: -10.5, near: 1, far: 42 });
  key.shadow.radius = 4;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.03;
  const rim = new THREE.DirectionalLight('#c4d8f2', 2.4);
  rim.position.set(11, 5, -11);
  const low = new THREE.DirectionalLight('#ffd9b4', 1.3);
  low.position.set(-10, 3, -9);
  const fill = new THREE.DirectionalLight('#dfe8f5', 0.55);
  fill.position.set(4, 0, 14);
  scene.add(key, rim, low, fill);
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { asp: { value: 1 } },
      vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader:
        'varying vec2 u;uniform float asp;void main(){float r=length(u*vec2(asp,1.)-vec2(0.,.12));gl_FragColor=vec4(mix(vec3(.050,.048,.047),vec3(.009,.0085,.0085),smoothstep(0.,1.5,r)),1.);}',
    }),
  );
  back.frustumCulled = false;
  back.renderOrder = -10;
  scene.add(back);
  return { key, back };
}
/** The dark studio with embers below. */
export function embers(renderer, scene) {
  const env = new THREE.Scene(),
    bx = (c, k, x, y, z, w, h, d) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }),
      );
      m.position.set(x, y, z);
      env.add(m);
    };
  env.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(30, 32, 16),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.053, 0.06), side: THREE.BackSide }),
    ),
  );
  bx('#fff3e4', 5, -7, 12, 7, 9, 0.2, 6);
  bx('#ffffff', 2.6, -14, 2, 3, 0.2, 12, 2.4);
  bx('#a9cbff', 3.2, 14, 4, -5, 0.2, 13, 2.6);
  bx('#ff5a20', 0.9, 0, -13, 2, 9, 0.2, 9);
  bx('#8fb6c9', 1.2, -8, -3, -13, 5, 9, 0.2);
  bx('#ffffff', 0.5, 0, 1, 17, 10, 5, 0.2);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.03).texture;
  pm.dispose();
  const key = new THREE.DirectionalLight('#fff0df', 4.3);
  key.position.set(-9, 13, 12);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -9.5, right: 9.5, top: 10.5, bottom: -10.5, near: 1, far: 42 });
  key.shadow.radius = 4;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.03;
  const rim = new THREE.DirectionalLight('#c4d8f2', 3.0);
  rim.position.set(11, 5, -11);
  const low = new THREE.DirectionalLight('#ff5a20', 0.8);
  low.position.set(3, -14, 5);
  const fill = new THREE.DirectionalLight('#dfe8f5', 0.55);
  fill.position.set(4, 0, 14);
  scene.add(key, rim, low, fill);
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { asp: { value: 1 } },
      vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader:
        'varying vec2 u;uniform float asp;void main(){float r=length(u*vec2(asp,1.)-vec2(0.,.12));gl_FragColor=vec4(mix(mix(vec3(.046,.047,.050),vec3(.048,.024,.016),smoothstep(-.1,-1.15,u.y)),vec3(.008,.007,.0072),smoothstep(0.,1.45,r)),1.);}',
    }),
  );
  back.frustumCulled = false;
  back.renderOrder = -10;
  scene.add(back);
  return { key, rim, low, fill, back };
}
const FV = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Film {
  constructor(renderer) {
    this.r = renderer;
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.q.frustumCulled = false;
    this.s = new THREE.Scene();
    this.s.add(this.q);
    this.c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const pass = (uniforms, f) =>
        new THREE.ShaderMaterial({
          uniforms,
          vertexShader: FV,
          fragmentShader: 'varying vec2 u;\n' + f,
          depthTest: false,
          depthWrite: false,
        }),
      T = () => ({ value: null }),
      V = () => ({ value: new THREE.Vector2() });
    const L = (this.L = {
      tD: T(),
      near: { value: 0.1 },
      far: { value: 100 },
      focus: { value: 10 },
      aper: { value: 0 },
      tan: V(),
    });
    const Z =
      'uniform sampler2D tD;uniform float near,far,focus,aper;uniform vec2 tan;float dz(vec2 p){float z=texture2D(tD,p).x;return near*far/(far-z*(far-near));}float raw(vec2 p){return texture2D(tD,p).x;}float coc(vec2 p){float d=dz(p);return clamp(aper*(d-focus)/d,-1.,1.);}vec3 vp(vec2 p){float d=dz(p);return vec3((p*2.-1.)*tan*d,-d);}';
    // contact shade from depth: a hemisphere of samples in view space, spiralled and jittered per pixel
    this.ao = pass(
      { ...L, px: V(), rad: { value: 0.42 } },
      `${Z}uniform vec2 px;uniform float rad;void main(){if(raw(u)>.99999){gl_FragColor=vec4(1.);return;}vec3 p=vp(u);vec3 a=vp(u+vec2(px.x,0.))-p,b=p-vp(u-vec2(px.x,0.)),c=vp(u+vec2(0.,px.y))-p,d=p-vp(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.;vec2 rs=rad/(tan*-p.z)*.5;for(int i=0;i<18;i++){float r=(float(i)+.5)/18.,t=float(i)*2.399963+j;vec3 q=vp(u+vec2(cos(t),sin(t))*r*r*rs)-p;float l2=dot(q,q);o+=max(0.,dot(q,n)-.012)/(l2+.004)*max(0.,1.-l2/(rad*rad));}float A=max(0.,1.-o*.16/1.);gl_FragColor=vec4(A,A,A,1.);}`,
    );
    this.aoB = pass(
      { ...L, t: T(), d: V() },
      `${Z}uniform sampler2D t;uniform vec2 d;void main(){float z=dz(u),s=0.,w=0.;for(int i=-4;i<=4;i++){vec2 q=u+d*float(i);float g=exp(-float(i*i)/9.)*exp(-abs(dz(q)-z)*9.);s+=texture2D(t,q).r*g;w+=g;}gl_FragColor=vec4(vec3(s/w),1.);}`,
    );
    this.mix = pass(
      { ...L, t: T(), a: T(), k: { value: 1 } },
      `${Z}uniform sampler2D t,a;uniform float k;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(8.));float z=dz(u),so=0.,sw=1e-5;vec2 hs=vec2(textureSize(a,0)),b=floor(u*hs-.5);for(int i=0;i<16;i++){vec2 q=(b+vec2(float(i%4)-1.,float(i/4)-1.)+.5)/hs,e=(q-u)*hs;float g=exp(-dot(e,e)*.9)*(1e-4+exp(-abs(dz(q)-z)*14.));so+=texture2D(a,q).r*g;sw+=g;}float o=mix(1.,so/sw,k);float glow=smoothstep(1.2,2.5,c.r-c.b);c*=mix(mix(vec3(.30,.22,.18),vec3(1.),o),vec3(1.),glow);gl_FragColor=vec4(c,raw(u)>.99999?1.:abs(coc(u)));}`,
    );
    this.bok = pass(
      { ...L, t: T(), px: V(), R: { value: 10 } },
      `${Z}uniform sampler2D t;uniform vec2 px;uniform float R;void main(){float z=dz(u),me=raw(u)>.99999?0.:abs(coc(u));vec3 s=texture2D(t,u).rgb;float w=1.,j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*.8;for(int i=1;i<48;i++){float r=sqrt(float(i)/48.),a=float(i)*2.399963+j;vec2 q=u+vec2(cos(a),sin(a))*r*R*px;float dq=dz(q),o=raw(q)>.99999?0.:abs(coc(q));if(dq>z+.05)o=min(max(o,me),me*1.3);float m=smoothstep(r-.08,r+.08,o);s+=mix(s/w,min(texture2D(t,q).rgb,vec3(4.)),m);w+=1.;}gl_FragColor=vec4(s/w,1.);}`,
    );
    this.hot = pass(
      { t: T() },
      'uniform sampler2D t;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(6.));gl_FragColor=vec4(c*smoothstep(.9,2.2,c.r-c.b),1.);}',
    );
    this.blr = pass(
      { t: T(), d: V() },
      'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-7;i<=7;i++){float g=exp(-float(i*i)/18.);c+=texture2D(t,u+d*float(i)).rgb*g;w+=g;}gl_FragColor=vec4(c/w,1.);}',
    );
    // shafts: the hot parts of the frame smeared away from the coal
    this.ray = pass(
      { t: T(), c: V() },
      'uniform sampler2D t;uniform vec2 c;void main(){vec2 s=(u-c)*(.92/44.),p=u;vec3 o=vec3(0.);float w=1.;for(int i=0;i<44;i++){p-=s;o+=texture2D(t,p).rgb*w;w*=.965;}gl_FragColor=vec4(o/44.,1.);}',
    );
    // neutral product tone curve, so white stays white, then a little film
    this.out = pass(
      {
        t: T(),
        g: T(),
        y: T(),
        m: T(),
        clear: { value: 0 },
        ray: { value: 0 },
        res: V(),
        time: { value: 0 },
        grain: { value: 1 },
        warm: { value: 0 },
      },
      `uniform sampler2D t,g,y,m;uniform vec2 res;uniform float time,grain,warm,ray,clear;float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
vec3 tone(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24,n=1.-d*d/(p+d-.76);c*=n/p;float k=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),k);}
void main(){vec2 d=u-.5;vec2 s=d*dot(d,d)*.0035;vec3 c=vec3(texture2D(t,u+s).r,texture2D(t,u).g,texture2D(t,u-s).b);vec3 b=texture2D(g,u).rgb;float A=1.;if(clear>.5){A=clamp(texture2D(m,u).a,0.,1.);c=texture2D(t,u).rgb/max(A,.004);}c=c*(1.-min(.5,b.r*.16)*vec3(.0,.42,.85))+b*.12+texture2D(y,u).rgb*ray;c=tone(c);c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c));c=mix(c,c*c*(3.-2.*c),.22);float l=dot(c,vec3(.3,.6,.1));c*=mix(vec3(.97,1.,1.03),vec3(1.004,1.,.992),smoothstep(.1,.8,l));c=mix(c,c*vec3(1.035,.985,.92),warm*(1.-smoothstep(.0,.8,length(d-vec2(.45,-.1)))));c+=(h(gl_FragCoord.xy+fract(time)*61.)-.5)*.022*grain;if(clear>.5){vec3 q=pow(b*.05,vec3(1./2.2))*smoothstep(0.,.3,max(b.r,max(b.g,b.b)));gl_FragColor=vec4(clamp(c,0.,1.)*A+q*(1.-A),A+(1.-A)*max(q.r,max(q.g,q.b)));}else gl_FragColor=vec4(c,1.);}`,
    );
  }
  size(W, H) {
    this.W = W;
    this.H = H;
    for (const k in this.rt || {}) {
      this.rt[k].depthTexture?.dispose();
      this.rt[k].dispose();
    }
    const mk = (d, o = {}) =>
      new THREE.WebGLRenderTarget(Math.max(1, Math.round(W / d)), Math.max(1, Math.round(H / d)), {
        type: THREE.HalfFloatType,
        depthBuffer: false,
        ...o,
      });
    this.rt = {
      m: mk(1, { depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }),
      a: mk(2),
      b: mk(2),
      c: mk(1),
      d: mk(1),
      e: mk(4),
      f: mk(4),
      y: mk(4),
    };
  }
  go(m, to) {
    this.q.material = m;
    this.r.setRenderTarget(to);
    this.r.render(this.s, this.c);
  }
  render(scene, cam, o) {
    const { W, H, L, rt, r } = this;
    r.setRenderTarget(rt.m);
    r.clear();
    r.render(scene, cam);
    L.tD.value = rt.m.depthTexture;
    L.near.value = cam.near;
    L.far.value = cam.far;
    L.focus.value = o.focus;
    L.aper.value = o.aper;
    const t = Math.tan((cam.fov * Math.PI) / 360);
    L.tan.value.set(t * cam.aspect, t);
    if (o.ao > 0.01) {
      this.ao.uniforms.px.value.set(1 / W, 1 / H);
      this.go(this.ao, rt.a);
      const b = this.aoB.uniforms;
      b.t.value = rt.a.texture;
      b.d.value.set(2 / W, 0);
      this.go(this.aoB, rt.b);
      b.t.value = rt.b.texture;
      b.d.value.set(0, 2 / H);
      this.go(this.aoB, rt.a);
    }
    const m = this.mix.uniforms;
    m.t.value = rt.m.texture;
    m.a.value = rt.a.texture;
    m.k.value = o.ao;
    this.go(this.mix, rt.c);
    let src = rt.c;
    if (o.aper > 0.01 && !o.clear) {
      const b = this.bok.uniforms;
      b.t.value = rt.c.texture;
      b.px.value.set(1 / W, 1 / H);
      b.R.value = H * 0.02;
      this.go(this.bok, rt.d);
      src = rt.d;
    }
    this.hot.uniforms.t.value = src.texture;
    this.go(this.hot, rt.e);
    const b = this.blr.uniforms;
    b.t.value = rt.e.texture;
    b.d.value.set(5 / W, 0);
    this.go(this.blr, rt.f);
    b.t.value = rt.f.texture;
    b.d.value.set(0, 5 / H);
    this.go(this.blr, rt.e);
    if (o.ray > 0.01) {
      const q = this.ray.uniforms;
      q.t.value = rt.e.texture;
      q.c.value.copy(o.at);
      this.go(this.ray, rt.y);
    }
    const f = this.out.uniforms;
    f.y.value = rt.y.texture;
    f.m.value = rt.m.texture;
    f.clear.value = o.clear ? 1 : 0;
    f.ray.value = o.ray || 0;
    f.t.value = src.texture;
    f.g.value = rt.e.texture;
    f.res.value.set(W, H);
    f.time.value = o.time;
    f.warm.value = o.warm || 0;
    this.go(this.out, null);
  }
  dispose() {
    for (const k in this.rt || {}) {
      this.rt[k].depthTexture?.dispose();
      this.rt[k].dispose();
    }
    for (const m of [this.ao, this.aoB, this.mix, this.bok, this.hot, this.blr, this.ray, this.out]) m?.dispose();
    this.q.geometry.dispose();
    this.rt = null;
  }
}
