/* The memory rotor as a component: a six-lens memory gimbal carried in the mouth of a deep, twisting well, with its own dark lens and film.
   The machine keeps its state in the model, so every element builds its own. */
import * as THREE from '../../vendor/three.module.min.js';
import { TAU, EYE, COUNT, TWIST, buildFrames, rod, ember } from './well.js';
import { suit, FIN } from '../finish.js';
import { buildGimbal } from './gimbal.js';

export const single = true;
export async function build(kit, _, el) {
  const renderer = kit.renderer();
  return (V) => machine(renderer, V, el);
}
export const live = (make, V) => make(V);

function machine(renderer, V, el) {
  const still = V.still;
  /* ---------- one shader for the metal ---------- */
  const U = { time: { value: 0 } },
    warm = 'vec3(1.,.47,.16)';
  const metal = (lit = 1) =>
    new THREE.ShaderMaterial({
      uniforms: { ...U, uFin: FIN, lit: { value: lit } },
      side: THREE.DoubleSide,
      vertexShader: `attribute vec4 mat; varying vec4 vM; varying vec3 vN, vW, vL;
void main(){ vM=mat; vL=position; mat4 m=modelMatrix;
#ifdef USE_INSTANCING
 m=modelMatrix*instanceMatrix;
#endif
 vec4 w=m*vec4(position,1.); vW=w.xyz; vN=mat3(m)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float time,lit,uFin; varying vec4 vM; varying vec3 vN,vW,vL;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float bar(float x,float c,float w){ return smoothstep(w,w*.35,abs(x-c)); }
/* a dark studio: a softbox overhead, a strip each side, a low rim behind */
float studio(vec3 r){ float e=.05+.07*max(r.y,0.); e+=1.6*bar(r.y,.62,.26)*bar(r.x,-.2,.8); e+=1.2*bar(r.x,-.8,.15); e+=.9*bar(r.x,.84,.1); e+=.5*bar(r.y,-.7,.14)*bar(r.x,.2,.6); e+=.14*smoothstep(.55,1.,r.z); return e; }
void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); if(dot(n,v)<0.) n=-n; float nv=dot(n,v); vec3 r=reflect(-v,n);
 float grain=.88+.24*hash(floor(vec2(atan(vL.y,vL.x)*700.,length(vL.xy)*30.)));
 float f=mix(.4,1.,pow(1.-nv,4.)), key=max(dot(n,normalize(vec3(-.45,.7,.6))),0.), back=max(dot(n,normalize(vec3(.5,-.25,-.8))),0.);
 /* light wells up from the bottom, and there is a little everywhere */
 float up=.42+.9/(1.+pow(length(vW.xy)/1.5,3.)), d=vM.x*(key*.6+back*.25+.12)*grain*up, s=vM.z*f*studio(r)*(.25+vM.x)*grain*(.45+.6*up);
 vec3 c=mix(vec3(.80,.90,1.),vec3(1.25,.66,.42),vM.w)*(d+s);
 /* ceramic: the plates go white and the channels stay black; carbon: everything goes black but the bright edges */
 if(uFin>.5){float w=uFin<1.5?smoothstep(.15,.3,vM.x)*(1.-.6*smoothstep(.55,.68,vM.x)):0.;c=vec3(.96,.99,1.)*(uFin<1.5?mix(d*.45+s*.7,(key*.75+back*.3+.2)*up*.8+s*.35,w):d*.3+s*.75);c=mix(c,vec3(1.,.36,.05)*(key*.8+.35)*up,vM.w);}
 vec3 warm=uFin>.5?vec3(1.,.26,.04):${warm};
 /* a lit edge also warms the metal beside it */
 c+=warm*vM.y*(.03+lit*1.5*(.75+.25*nv)); c+=warm*lit*.1*vM.x*max(0.,-dot(n,normalize(vec3(vW.xy,0.)+1e-4)));
 gl_FragColor=vec4(c,1.); }`,
    });

  /* ---------- the well ---------- */
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(40, 1, 0.05, 60),
    root = new THREE.Group(),
    frames = buildFrames();
  scene.add(root);
  for (const f of frames) {
    f.mesh = new THREE.Mesh(f.geometry, metal(0));
    f.a = 0;
    root.add(f.mesh);
  }
  const bead = new THREE.Mesh(ember(), metal(1));
  root.add(bead);
  // three spirals of rods join the corners, and follow them as the frames turn
  const rods = new THREE.InstancedMesh(rod(), metal(0), 3 * (COUNT - 1)),
    from = new THREE.Vector3(),
    to = new THREE.Vector3(),
    size3 = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    m4 = new THREE.Matrix4(),
    ahead = new THREE.Vector3(0, 0, 1);
  rods.frustumCulled = false;
  root.add(rods);
  function join() {
    for (let i = 0; i < COUNT - 1; i++)
      for (let k = 0; k < 3; k++) {
        const a = frames[i],
          b = frames[i + 1],
          t = (k * TAU) / 3;
        from.set(a.corner * Math.cos(a.a + t), a.corner * Math.sin(a.a + t), a.mesh.position.z);
        to.set(b.corner * Math.cos(b.a + t), b.corner * Math.sin(b.a + t), b.mesh.position.z);
        to.sub(from);
        const l = to.length(),
          w = 0.009 + 0.0012 * i;
        q.setFromUnitVectors(ahead, to.divideScalar(l));
        rods.setMatrixAt(i * 3 + k, m4.compose(from, q, size3.set(w, w, l)));
      }
    rods.instanceMatrix.needsUpdate = true;
  }
  /** Light the frames from the bottom: 0 none, 99 all of them. */
  let level = el.get('number') / 99;
  const light = () =>
    frames.forEach((f, i) => {
      f.mesh.material.uniforms.lit.value = Math.min(1, Math.max(0, level * COUNT - i));
    });

  /* ---------- the memory gimbal, carried in front of the hub ---------- */
  const GZ = 1.75,
    GS = (1.85 * (EYE - GZ)) / EYE / 3.5;
  let memName = '',
    headNo = 1;
  const gim = buildGimbal(renderer, scene, (n, i) => {
    memName = n;
    headNo = i;
    el.emit('fui-step', { index: i - 1, name: n }, !el.get('run'));
  });
  gim.holder.scale.setScalar(GS);
  gim.holder.position.z = GZ;
  // six rods carry the gimbal back into the well
  const struts = new THREE.InstancedMesh(rod(), metal(0), 6);
  for (let i = 0; i < 6; i++) {
    const t = ((i + 0.5) / 6) * TAU;
    struts.setMatrixAt(
      i,
      m4.compose(
        from.set(2.2 * GS * Math.cos(t), 2.2 * GS * Math.sin(t), -0.6),
        q.identity(),
        size3.set(0.016, 0.016, GZ - 0.5 * GS + 0.6),
      ),
    );
  }
  root.add(struts);

  /* ---------- lens and film ---------- */
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)),
    qs = new THREE.Scene(),
    qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.frustumCulled = false;
  qs.add(quad);
  const FV = 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}',
    pass = (uniforms, f) =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: FV,
        fragmentShader: 'varying vec2 u;\n' + f,
        depthTest: false,
        depthWrite: false,
      });
  const T = () => ({ value: null }),
    V2 = () => ({ value: new THREE.Vector2() });
  const COC = `uniform sampler2D tD; uniform float near,far,focus,aper; float coc(vec2 p){ float z=texture2D(tD,p).x; if(z>=.99999) return 1.; float d=near*far/(far-z*(far-near)); float c=aper*(d-focus)/d; return clamp(sign(c)*max(0.,abs(c)-.035),-.98,.98); }`;
  const lens = {
    near: { value: cam.near },
    far: { value: cam.far },
    focus: { value: 5.4 },
    aper: { value: 1 },
    tD: T(),
  };
  const pDown = pass(
    { ...lens, t: T(), px: V2() },
    `uniform sampler2D t; uniform vec2 px; ${COC} void main(){ vec3 c=vec3(0.); float w=0.,k=1.; for(int i=0;i<4;i++){ vec2 q=u+px*(vec2(mod(float(i),2.),floor(float(i)/2.))-.5); vec3 s=min(texture2D(t,q).rgb,vec3(6.)); float o=coc(q); c+=s; k=min(k,o); } gl_FragColor=vec4(c/4.,k); }`,
  );
  const pBokeh = pass(
    { t: T(), px: V2(), rad: { value: 12 } },
    `uniform sampler2D t; uniform vec2 px; uniform float rad; void main(){ vec4 c=texture2D(t,u); vec3 sum=c.rgb; float tot=1., cover=c.a>.99?0.:abs(c.a), ca=abs(c.a); float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*.9;
 for(int i=1;i<64;i++){ float r=sqrt(float(i)/64.), a=float(i)*2.399963+j; vec4 s=texture2D(t,u+vec2(cos(a),sin(a))*r*rad*px); float o=abs(s.a); if(s.a>c.a) o=min(o,ca*1.6); float m=smoothstep(r-.045,r+.045,o); sum+=mix(sum/tot,s.rgb,m); tot+=1.; if(s.a<c.a) cover=max(cover,m*o*.8); }
 gl_FragColor=vec4(sum/tot,cover); }`,
  );
  const pBright = pass(
    { t: T() },
    `uniform sampler2D t; void main(){ vec3 c=min(texture2D(t,u).rgb,vec3(5.)); float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.7,2.,l),1.); }`,
  );
  const pBlur = pass(
    { t: T(), d: V2() },
    `uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=-6;i<=6;i++){ float g=exp(-float(i*i)/14.); c+=texture2D(t,u+d*float(i)).rgb*g; w+=g; } gl_FragColor=vec4(c/w,1.); }`,
  );
  const pFilm = pass(
    {
      ...lens,
      t: T(),
      tB: T(),
      b1: T(),
      b2: T(),
      hub: { value: new THREE.Vector2(0.5, 0.5) },
      asp: { value: 1 },
      time: U.time,
      rad: { value: 12 },
      res: V2(),
      vig: { value: 1 },
      gain: { value: 1 },
    },
    `uniform sampler2D t,tB,b1,b2; uniform vec2 hub,res; uniform float asp,time,rad,vig,gain; ${COC}
 float h(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
 vec3 look(vec2 p){ vec4 b=texture2D(tB,p); float o=coc(p); float k=max(o>.99?0.:abs(o),b.a)*rad*2.; return mix(texture2D(t,p).rgb,b.rgb,smoothstep(.7,2.4,k)); }
 void main(){ vec2 d=u-.5, q=(u-hub)*vec2(asp,1.); float r=length(d*vec2(asp,1.)); vec2 s=d*r*r*.0035; vec3 c=vec3(look(u+s).r,look(u).g,look(u-s).b);
 c+=texture2D(b1,u).rgb*.2+texture2D(b2,u).rgb*.13*vec3(.85,.96,1.);
 c+=vec3(.0016,.0021,.003)*exp(-dot(q,q)*2.);
 c*=mix(1.,.16,vig*smoothstep(.42,1.25,length(q))); c*=1.3*gain; c=1.-exp(-c*1.12); c=pow(c,vec3(1./1.8)); c=mix(c,c*c*(3.-2.*c),.5);
 float l=dot(c,vec3(.3,.6,.1)); c*=mix(vec3(.80,.94,1.08),vec3(.985,1.,.985),smoothstep(0.,.5,l));
 c+=(h(u*res+fract(time)*61.)-.5)*(.022+.05*smoothstep(0.,.3,l)); c*=.975+.025*sin(gl_FragCoord.y*3.14159); gl_FragColor=vec4(max(c,vec3(.012,.014,.02)),1.); }`,
  );
  let W = 0,
    H = 0,
    rt = {};
  const half =
    renderer.capabilities.isWebGL2 &&
    (renderer.extensions.has('EXT_color_buffer_half_float') || renderer.extensions.has('EXT_color_buffer_float'))
      ? THREE.HalfFloatType
      : THREE.UnsignedByteType;
  function size() {
    if (V.W === W && V.H === H) return;
    W = V.W;
    H = V.H;
    const scale = W / V.w;
    for (const k in rt) {
      rt[k].depthTexture?.dispose();
      rt[k].dispose();
    }
    const mk = (k, o = {}) =>
      new THREE.WebGLRenderTarget(Math.max(1, W >> k), Math.max(1, H >> k), {
        type: half,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: false,
        ...o,
      });
    gim.pu.px.value = scale * gim.cl(Math.min(W, H) / scale / 620, 0.5, 1.4);
    rt = {
      main: mk(0, { depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }),
      h1: mk(1),
      h2: mk(1),
      q1: mk(2),
      q2: mk(2),
      e1: mk(4),
      e2: mk(4),
    };
  }
  const run = (m, to) => {
    quad.material = m;
    renderer.setRenderTarget(to);
    renderer.render(qs, qc);
  };
  function draw() {
    size();
    const A = W / H;
    cam.aspect = A;
    cam.fov = Math.min(74, (2 * Math.atan(Math.tan((20 * Math.PI) / 180) * Math.max(1, 1.05 / A)) * 180) / Math.PI);
    cam.updateProjectionMatrix();
    renderer.autoClear = false;
    renderer.setClearColor(0, 1);
    renderer.setRenderTarget(rt.main);
    renderer.clear();
    renderer.render(scene, cam);
    const rad = H * 0.5 * 0.036;
    lens.tD.value = rt.main.depthTexture;
    pDown.uniforms.t.value = rt.main.texture;
    pDown.uniforms.px.value.set(1 / W, 1 / H);
    run(pDown, rt.h1);
    pBokeh.uniforms.t.value = rt.h1.texture;
    pBokeh.uniforms.px.value.set(2 / W, 2 / H);
    pBokeh.uniforms.rad.value = rad;
    run(pBokeh, rt.h2);
    pBright.uniforms.t.value = rt.h2.texture;
    run(pBright, rt.q1);
    const blur = (a, b, k) => {
      pBlur.uniforms.t.value = a.texture;
      pBlur.uniforms.d.value.set(k / W, 0);
      run(pBlur, b);
    };
    blur(rt.q1, rt.q2, 4);
    pBlur.uniforms.t.value = rt.q2.texture;
    pBlur.uniforms.d.value.set(0, 4 / H);
    run(pBlur, rt.q1);
    blur(rt.q1, rt.e1, 18);
    pBlur.uniforms.t.value = rt.e1.texture;
    pBlur.uniforms.d.value.set(0, 18 / H);
    run(pBlur, rt.e2);
    const f = pFilm.uniforms;
    f.t.value = rt.main.texture;
    f.tB.value = rt.h2.texture;
    f.b1.value = rt.q1.texture;
    f.b2.value = rt.e2.texture;
    f.asp.value = A;
    f.rad.value = rad;
    f.res.value.set(W, H);
    const p = new THREE.Vector3(0, 0, 0).project(cam);
    f.hub.value.set(THREE.MathUtils.clamp(p.x * 0.5 + 0.5, 0, 1), THREE.MathUtils.clamp(p.y * 0.5 + 0.5, 0, 1));
    run(pFilm, null);
    // the projected memory is light in the air: drawn over the lens pass so it stays crisp
    cam.layers.set(1);
    renderer.render(scene, cam);
    cam.layers.set(0);
  }

  /* ---------- motion and camera ---------- */
  const VIEWS = {
    front: { yaw: 0, pitch: 0, dist: EYE, tz: 0, spread: 0, focus: 1.75, vig: 1, aper: 0.42, gain: 0.96 },
    angle: { yaw: -0.55, pitch: 0.22, dist: 6.6, tz: 1.1, spread: 0.1, focus: 1.75, vig: 0.35, aper: 0.34, gain: 1.25 },
    side: { yaw: -1.3, pitch: 0.12, dist: 8.4, tz: 1.1, spread: 0.55, focus: 1.6, vig: 0.15, aper: 0.18, gain: 1.25 },
    gimbal: { yaw: -0.3, pitch: 0.08, dist: 3.9, tz: 1.75, spread: 0, focus: 1.9, vig: 0.8, aper: 0.45, gain: 1 },
    project: { yaw: -1.22, pitch: 0.2, dist: 5.6, tz: 2.75, spread: 0, focus: 2.6, vig: 0.7, aper: 0.12, gain: 0.85 },
  };
  const want = { ...VIEWS.front },
    now = { ...VIEWS.front };
  let clock = 0,
    kick = 0,
    turned = 0,
    idle = 0,
    view = el.get('view');
  Object.assign(want, VIEWS[view]);
  Object.assign(now, want);
  function step(dt) {
    const still = V.still,
      spin = still ? 0 : el.get('spin');
    view = el.get('view');
    Object.assign(want, VIEWS[view]);
    want.spread = Math.max(want.spread, el.get('spread') * 1.6);
    if (view !== 'project') gim.setUser(el.get('lens'));
    gim.S.run = el.get('run') && !still;
    gim.holder.visible = struts.visible = el.get('core') === 'memory';
    if (!gim.holder.visible && view === 'front') Object.assign(want, { focus: -1.2, aper: 0.36 });
    const k = 1 - Math.exp(-dt * 5.2);
    for (const i in now) now[i] += (want[i] - now[i]) * k;
    clock += dt * spin;
    idle += dt;
    U.time.value += dt;
    kick *= Math.exp(-dt * 2.6);
    turned += kick * dt;
    level += (el.get('number') / 99 - level) * (still ? 1 : 1 - Math.exp(-dt * 5));
    light();
    gim.S.expGoal = gim.cl(want.spread / 1.6);
    gim.S.look = view === 'project' ? 'project' : 'object';
    gim.step(dt);
    place();
  }
  function place() {
    const e = 1 + now.spread,
      still = V.still,
      dist = now.dist * V.zoom;
    frames.forEach((f, i) => {
      // the twist breathes: a slow wave runs up the well, and the deep frames follow the lens ring the most
      const deep = 1 - i / COUNT;
      f.a =
        i * TWIST +
        clock * 0.03 +
        0.2 * Math.sin(clock * 0.34 - i * 0.3) -
        gim.S.ring * deep * 0.9 +
        turned * (0.3 + deep);
      f.mesh.rotation.z = f.a;
      f.mesh.position.z = f.z * e;
    });
    bead.position.z = frames[0].z * e - 0.35;
    bead.rotation.z = frames[0].a - TWIST;
    join();
    struts.scale.z = e;
    gim.holder.position.z = GZ * e;
    const sway = view === 'front' && !still ? Math.min(1, idle / 3) : 0,
      y = now.yaw + V.yaw + sway * Math.sin(idle * 0.42) * 0.11,
      p = now.pitch + V.pit + sway * Math.sin(idle * 0.31 + 1) * 0.05 - sway * 0.042,
      tz = now.tz * e;
    cam.position.set(Math.sin(y) * Math.cos(p) * dist, Math.sin(p) * dist, tz + Math.cos(y) * Math.cos(p) * dist);
    cam.up.set(0, 1, 0);
    cam.lookAt(0, 0, tz);
    const f = new THREE.Vector3(0, 0, now.focus * e).applyMatrix4(
      cam.matrixWorldInverse.copy(cam.matrixWorld.compose(cam.position, cam.quaternion, cam.scale)).invert(),
    );
    lens.focus.value = Math.max(0.3, -f.z);
    lens.aper.value = now.aper;
    pFilm.uniforms.vig.value = now.vig;
    pFilm.uniforms.gain.value = now.gain;
  }

  /* ---------- touch ---------- */
  const ray = new THREE.Raycaster(),
    nd = new THREE.Vector2();
  let turn = null;
  /** Where a pointer lands on the plane of the gimbal's indexing ring, in the gimbal's own units. */
  function onRing(e) {
    nd.set(e.x, e.y);
    ray.setFromCamera(nd, cam);
    const p = ray.ray.intersectPlane(
      new THREE.Plane(new THREE.Vector3(0, 0, 1), -gim.holder.position.z),
      new THREE.Vector3(),
    );
    return p && { r: Math.hypot(p.x, p.y) / GS, a: Math.atan2(p.y, p.x) };
  }
  const inRing = (h) => gim.holder.visible && h && h.r > 2.5 && h.r < 3.55;
  if (still) {
    gim.S.iris = 1;
    gim.S.mix = 1;
  }
  suit(scene);
  light();
  size();
  place();
  return {
    hz: 120,
    limits: { pit: [-1.3, 1.3], zoom: [0.35, 1.8] },
    step,
    draw,
    advance: (n) => gim.advance(n),
    press() {
      gim.advance();
    },
    sound: (on) => gim.sound(on),
    set(name) {
      if (name === 'view') idle = 0;
    },
    down(p) {
      const h = onRing(p);
      turn = Math.abs(Math.cos(now.yaw + V.yaw)) > 0.45 && view !== 'project' && inRing(h) ? h : null;
      return !!turn;
    },
    move(p, moved) {
      if (!turn || moved < 5) return;
      const h = onRing(p);
      if (!h) return;
      let d = h.a - turn.a;
      d -= TAU * Math.round(d / TAU);
      turn.a = h.a;
      const S = gim.S;
      S.drag = 1;
      if (S.lock < 0.1) {
        S.ring += d;
        S.rv = 0;
        const g = Math.round(S.ring / (TAU / 6)) * (TAU / 6);
        if (g !== S.goal) {
          S.goal = g;
          gim.label();
        }
      }
    },
    up() {
      turn = null;
      gim.S.drag = null;
    },
    // a tap on a lens head brings it to the top; a tap in the middle advances one
    tap(p) {
      const h = onRing(p),
        S = gim.S;
      if (inRing(h)) {
        const k = ((Math.round((h.a - S.ring - TAU / 4) / (TAU / 6)) % 6) + 6) % 6,
          top = ((Math.round(-S.ring / (TAU / 6)) % 6) + 6) % 6;
        let d = (((k - top) % 6) + 6) % 6;
        if (d > 3) d -= 6;
        if (d) gim.advance(d);
      } else if (gim.holder.visible) gim.advance();
      else {
        el.number = (el.get('number') + 9) % 100;
        kick = 2.4;
      }
    },
    dispose() {
      for (const k in rt) {
        rt[k].depthTexture?.dispose();
        rt[k].dispose();
      }
      scene.traverse((o) => {
        o.geometry?.dispose();
      });
    },
  };
}
