/* The memory rotor as a component: a six-lens memory gimbal carried in front of a deep rotor, with its own dark lens and film.
   The machine keeps its state in the model, so every element builds its own. */
import * as THREE from '../../vendor/three.module.min.js';
import { TAU, EYE, rng, Mesher, polar, buildStages, buildFrame } from './parts.js';
import { buildGimbal } from './gimbal.js';

export const single = true;
export async function build(kit, _, el) {
  const renderer = kit.renderer();
  return (V) => machine(renderer, V, el);
}
export const live = (make, V) => make(V);

function machine(renderer, V, el) {
  const still = V.still;
  /* ---------- etched pattern on the leaves: traces, pads and part numbers ---------- */
  function etching() {
    const N = 1024,
      c = document.createElement('canvas'),
      x = c.getContext('2d'),
      R = rng(9);
    c.width = c.height = N;
    x.fillStyle = '#6a6a6a';
    x.fillRect(0, 0, N, N);
    for (let q = 0; q < 4; q++) {
      const ox = (q % 2) * 512,
        oy = (q >> 1) * 512;
      x.save();
      x.beginPath();
      x.rect(ox, oy, 512, 512);
      x.clip();
      x.translate(ox, oy);
      for (let i = 0; i < 26; i++) {
        const g = R() < 0.5 ? 60 : 140;
        x.fillStyle = `rgba(${g},${g},${g},.28)`;
        x.fillRect(R() * 480, R() * 480, 20 + R() * 170, 8 + R() * 70);
      }
      x.lineWidth = 2.5;
      for (let i = 0; i < 34; i++) {
        let a = R() * 512,
          b = R() * 512;
        x.strokeStyle = `rgba(235,235,235,${0.18 + R() * 0.5})`;
        x.beginPath();
        x.moveTo(a, b);
        for (let k = 0; k < 4; k++) {
          const d = 24 + R() * 110,
            s = R() < 0.5 ? -1 : 1;
          if (k % 2) {
            a += d * 0.3;
            b += d * 0.3 * s;
          } else if (R() < 0.7) a += d;
          else b += d * s;
          x.lineTo(a, b);
        }
        x.stroke();
        x.fillStyle = 'rgba(240,240,240,.6)';
        x.fillRect(a - 4, b - 4, 8, 8);
      }
      for (let i = 0; i < 60; i++) {
        x.fillStyle = `rgba(20,20,20,${0.2 + R() * 0.4})`;
        x.fillRect(R() * 512, R() * 512, 3 + R() * 16, 3 + R() * 6);
      }
      x.font = '600 30px monospace';
      x.fillStyle = 'rgba(245,245,245,.6)';
      for (let i = 0; i < 7; i++) x.fillText(String(Math.floor(R() * 900 + 100)), R() * 440, 40 + R() * 450);
      x.restore();
    }
    const t = new THREE.CanvasTexture(c);
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  }

  /* ---------- materials: one shader for metal, one for the leaves ---------- */
  const U = { time: { value: 0 }, power: { value: 1 }, etch: { value: etching() } };
  const VERT = `attribute vec4 mat; varying vec4 vM; varying vec3 vN, vW, vL; varying vec2 vU;
void main(){ vM=mat; vU=uv; vL=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const LIGHT = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float bar(float x,float c,float w){ return smoothstep(w,w*.35,abs(x-c)); }
/* a dark studio: one large overhead softbox, two strips, a low rim behind */
float studio(vec3 r){ float e=.035+.05*max(r.y,0.); e+=1.5*bar(r.y,.66,.24)*bar(r.x,-.2,.75); e+=1.1*bar(r.x,-.82,.13)*step(-.9,r.y); e+=.8*bar(r.x,.86,.08); e+=.5*bar(r.y,-.72,.12)*bar(r.x,.2,.6); e+=.16*smoothstep(.55,1.,r.z); return e; }
/* the light in the picture comes from the hub and dies away with distance */
float core(vec3 p){ float d=length(p.xy)*.95+max(p.z,0.)*.22; return .16+1.04/(1.+pow(d/1.25,3.2)); }`;
  const solidMat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: VERT,
    side: THREE.DoubleSide,
    fragmentShader: `uniform float time,power; varying vec4 vM; varying vec3 vN,vW,vL; varying vec2 vU; ${LIGHT}
void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); if(!gl_FrontFacing) n=-n; float nv=max(dot(n,v),0.); vec3 r=reflect(-v,n);
 float grain=hash(floor(vec2(length(vL.xy)*420.,vL.z*300.)))*.5+hash(floor(vL.xy*160.))*.5; float f=mix(.35,1.,pow(1.-nv,4.));
 float key=max(dot(n,normalize(vec3(-.45,.7,.6))),0.), back=max(dot(n,normalize(vec3(.5,-.25,-.8))),0.); float c=core(vW);
 float L=vM.x*(key*.55+back*.3+.1+.5*max(n.z,0.)*c)*(.86+.28*grain); L*=.35+.9*c; L+=vM.z*f*studio(r)*(.35+.65*c)*(.75+.5*grain)*(.25+vM.x); L+=vM.y*(.3+.85*c)*power*(.8+.2*nv);
 gl_FragColor=vec4(vec3(L)*mix(vec3(.80,.93,1.),vec3(1.,1.,.97),smoothstep(0.,.6,L)),1.); }`,
  });
  const LEAF = `uniform float time,power; uniform sampler2D etch; varying vec4 vM; varying vec3 vN,vW,vL; varying vec2 vU; ${LIGHT}
void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); if(!gl_FrontFacing) n=-n; float nv=abs(dot(n,v)); vec3 r=reflect(-v,n);
 float e=texture2D(etch,vU).r; vec2 g=vL.xy*150., fw=fwidth(g); float k=clamp(1.4-max(fw.x,fw.y)*1.6,0.,1.); vec2 s=.5+.5*sin(g*6.2832*.5); float weave=mix(.8,.55+.5*s.x*s.y+.12*s.x,k);
 float c=core(vW), glint=studio(r)*mix(.25,.9,pow(1.-nv,3.)); float pulse=1.+.35*sin(time*.6+vM.w*40.)*step(.5,fract(vM.w*7.3));
 float L=vM.x*(.04+2.3*e*e*e+.16*e)*weave*(.4+.75*c)*pulse; L+=glint*(.12+.3*vM.x)*(.4+.6*c); L+=vM.y*(.05+.42*vM.x)*(.35+.65*c);
 float a=mix(.34,.72,pow(1.-nv,2.))+vM.y*.2; gl_FragColor=vec4(vec3(L)*vec3(.86,.97,.98),a); }`;
  const leafMat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: VERT,
    fragmentShader: LEAF,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  // second visit to the leaves writes depth only, so the lens can blur them by their own distance
  const depthMat = new THREE.ShaderMaterial({
    vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'void main(){gl_FragColor=vec4(1.);}',
    side: THREE.DoubleSide,
    colorWrite: false,
    transparent: true,
  });

  /* ---------- scene ---------- */
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(40, 1, 0.05, 60),
    stages = buildStages(),
    root = new THREE.Group();
  scene.add(root);
  for (const s of stages) {
    s.g = new THREE.Group();
    s.g.add(new THREE.Mesh(s.solid, solidMat));
    s.a = 0;
    s.v = 0;
    root.add(s.g);
    if (s.leaves) {
      const a = new THREE.Mesh(s.leaves, leafMat),
        b = new THREE.Mesh(s.leaves, depthMat);
      a.renderOrder = 1;
      b.renderOrder = 50;
      s.g.add(a, b);
      s.leaf = a;
    }
  }
  const frame = new THREE.Mesh(buildFrame(), solidMat);
  root.add(frame);
  let value = 55,
    num = null;
  function setValue(v) {
    value = (v + 100) % 100;
    if (num) {
      num.geometry.dispose();
      stages[0].g.remove(num);
    }
    const M = new Mesher(),
      s = (EYE + 0.62) / EYE;
    [...String(value).padStart(2, '0')].forEach((c, i) =>
      M.glyph(new THREE.Matrix4().makeTranslation((i - 0.5) * 0.062, 0, 0.059), c, 0.075, [0.01, 0, 0.1, 0], 0.16),
    );
    num = new THREE.Mesh(M.geometry(s), solidMat);
    stages[0].g.add(num);
  }
  setValue(55);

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
  const struts = (() => {
    const S = new Mesher(),
      k = (z) => (EYE - z) / EYE;
    for (let i = 0; i < 6; i++) {
      const t = ((i + 0.5) / 6) * TAU,
        c = Math.cos(t),
        sn = Math.sin(t),
        p = (r, z) => [r * c, r * sn, z];
      S.wire(
        new THREE.Matrix4(),
        [p(2.2 * GS, GZ - 0.5 * GS), p(2.9 * GS, GZ - 0.9 * GS), p(2.31 * k(1.8), 1.8)],
        0.016,
        [0.2, 0, 0.9],
        0.1,
        8,
      );
      for (const [r, z] of [
        [2.2 * GS, GZ - 0.5 * GS],
        [2.31 * k(1.8), 1.8],
      ])
        S.box(polar(t, r, z), -0.035, 0.035, -0.04, 0.04, -0.035, 0.035, [0.55, 0.16, 0.6]);
    }
    return new THREE.Mesh(S.geometry(), solidMat);
  })();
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
    idle = 0,
    view = el.get('view');
  Object.assign(want, VIEWS[view]);
  Object.assign(now, want);
  const GEAR = {
    hub: 0,
    fine: -1.5,
    inner: 1,
    tiles: -6 / 7,
    outerhoops: 0.75,
    scale1: -0.5,
    leaves1: 0.5,
    arc: -0.4,
    heroes: 0.25,
    leaves2: -0.3,
    scale2: 0.25,
    loom: -0.2,
    leaves3: 0.15,
    rim: -0.1,
  };
  const gear = () =>
    stages.forEach((s) => {
      s.g.rotation.z = s.a + gim.S.ring * (GEAR[s.id] || 0);
    });
  function step(dt) {
    const still = V.still,
      spin = still ? 0 : el.get('spin');
    view = el.get('view');
    Object.assign(want, VIEWS[view]);
    want.spread = Math.max(want.spread, el.get('spread') * 1.6);
    if (view !== 'project') gim.setUser(el.get('lens'));
    gim.S.run = el.get('run') && !still;
    gim.holder.visible = struts.visible = el.get('core') === 'memory';
    if (!gim.holder.visible && view === 'front') Object.assign(want, { focus: 0.24, aper: 0.6 });
    const k = 1 - Math.exp(-dt * 5.2);
    for (const i in now) now[i] += (want[i] - now[i]) * k;
    clock += dt * spin;
    idle += dt;
    U.time.value += dt;
    kick *= Math.exp(-dt * 2.6);
    stages.forEach((s, i) => {
      s.a += (s.spin * spin + (i % 2 ? 1 : -1) * kick * (0.9 - i * 0.04)) * dt * (i ? 1 : 0);
    });

    gim.S.expGoal = gim.cl(want.spread / 1.6);
    gim.S.look = view === 'project' ? 'project' : 'object';
    gim.step(dt);
    gear();
    place();
  }
  function place() {
    const e = 1 + now.spread,
      still = V.still,
      dist = now.dist * V.zoom;
    stages.forEach((s) => {
      s.g.position.z = s.z * e;
      if (s.leaf) s.leaf.renderOrder = 1;
    });
    frame.scale.z = e;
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
    // leaves blend correctly only when the far ones are drawn first
    stages
      .filter((s) => s.leaf)
      .sort((a, b) => cam.position.distanceTo(b.g.position) - cam.position.distanceTo(a.g.position))
      .forEach((s, i) => {
        s.leaf.renderOrder = 1 + i;
      });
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
  setValue(el.get('number'));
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
      if (name === 'number') setValue(el.get('number'));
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
        el.value = (el.get('value') + 1) % 100;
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
