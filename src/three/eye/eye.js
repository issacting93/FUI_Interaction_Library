/* The device. From the outside in: a pelvis-like cradle; a spine bent into a ring that pitches on two hip joints; a bone socket
   that yaws inside it; rib lids; and an eye held by muscle strands. pose(S) puts every part where the state says. */
import * as THREE from '../../vendor/three.module.min.js';
import { FIN } from '../finish.js';
import { mesh as vertebra } from '../vertebra.js';
import { net, lid, plate, cradle, LID, HIP } from './sculpt.js';
import {
  PI,
  TAU,
  cl,
  lerp,
  ss,
  v3,
  G,
  NOISE,
  mat,
  withAO,
  fromNet,
  mirrored,
  lathe,
  merge,
  turned,
  at,
  bolt,
  Tube,
  catmull,
  dress,
} from './matter.js';
export const N = 24,
  M = 8,
  GLOBE = 1.45,
  RB = 2.7,
  K = 0.62,
  FLOOR = -5.25;
const VERT = { bw: 0.62, bd: 0.43, tp: 0.98, sp: 0.86, droop: 0.16, fork: 0.1 },
  RV = RB + 0.56 * K,
  UP = 5,
  LOW = 4;
export const segAngle = (i) => PI / 2 - ((i + 0.5) / N) * TAU; // segment 0 is just right of the top, then clockwise
export const pullAngle = (k) => PI / 2 - PI / 8 - (k * PI) / 4;

export async function build(scene, { fine = 1, progress = () => {} } = {}) {
  const rest = () => new Promise((r) => setTimeout(r, 0));
  let done = 0;
  const tick = async () => {
    progress(++done / 6);
    await rest();
  };
  const add = (p, g, m) => {
    const h = new THREE.Mesh(g, m);
    h.castShadow = h.receiveShadow = true;
    p.add(h);
    return h;
  };
  const many = (p, g, m, n) => {
    const h = new THREE.InstancedMesh(g, m, n);
    h.castShadow = h.receiveShadow = true;
    h.frustumCulled = false;
    h.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    p.add(h);
    return h;
  };
  const root = new THREE.Group(),
    yoke = new THREE.Group(),
    core = new THREE.Group(),
    globe = new THREE.Group(),
    stand = new THREE.Group();
  scene.add(root);
  root.add(stand, yoke);
  yoke.add(core);
  core.add(globe);

  /* ---------- spine ring ---------- */
  const vm = (p, s) => fromNet(vertebra(p, VERT, s * fine));
  const gCore = vm('core', 0.042);
  await tick();
  const gSide = vm('side', 0.033),
    gLeft = mirrored(gSide);
  await tick();
  const gCap = vm('cap', 0.03);
  await tick();
  const fix = (s) =>
      merge([
        at(bolt(0.038), s * 0.53, 0.17, 0.235, 0, s * 0.5),
        at(bolt(0.038), s * 0.56, -0.2, 0.285, 0, s * 0.5),
        at(bolt(0.03), s * 0.88, 0.115, 0.045, 0, s * 0.2),
      ]),
    tipY = -0.05 - VERT.droop;
  const jack = at(
      turned(
        [
          [0.105, -0.1],
          [0.105, 0],
          [0.12, 0.012],
          [0.12, 0.05],
          [0.105, 0.062],
          [0.082, 0.062],
          [0.075, 0.05],
          [0.075, -0.02],
          [0, -0.02],
        ],
        28,
        'z',
      ),
      0,
      tipY + 0.01,
      VERT.sp + 0.13,
      0.1,
    ),
    lampG = at(
      turned(
        [
          [0.066, -0.01],
          [0.066, 0.02],
          [0, 0.02],
        ],
        6,
        'z',
      ),
      0,
      tipY + 0.008,
      VERT.sp + 0.125,
      0.12,
    );
  const litA = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
  litA.setUsage(THREE.DynamicDrawUsage);
  lampG.setAttribute('aLit', litA);
  const pins = merge(
    [1, -1].flatMap((s) =>
      [
        [0.17, -0.42],
        [-0.17, -0.42],
        [0, 0.16],
      ].map(([y, z]) =>
        at(
          turned(
            [
              [0.022, 0],
              [0.022, 0.36],
              [0, 0.372],
            ],
            10,
            'x',
          ),
          s * 0.4,
          y,
          z,
          0,
          s < 0 ? PI : 0,
        ),
      ),
    ),
  );
  const ring = {
    core: many(yoke, merge([gCore, pins]), mat.metal, N),
    R: many(yoke, gSide, mat.shell, N),
    L: many(yoke, gLeft, mat.shell, N),
    C: many(yoke, gCap, mat.shell, N),
    fR: many(yoke, fix(1), mat.steel, N),
    fL: many(yoke, fix(-1), mat.steel, N),
    jack: many(yoke, jack, mat.steel, N),
    lamp: many(yoke, lampG, mat.lamp, N),
  };
  const bellows = (() => {
      const p = [[0, -0.5]];
      for (let i = 0; i <= 40; i++) {
        const u = i / 40,
          y = u * 2 - 1;
        p.push([0.9 + 0.1 * Math.sqrt(1 - y * y * 0.9) + 0.035 * Math.cos(u * TAU * 4), y * 0.5]);
      }
      p.push([0, 0.5]);
      return lathe(p, 40);
    })(),
    discs = many(yoke, bellows, mat.rubber, N);
  const cordR = new Tube(yoke, mat.cord, 220, 7, 5),
    cableR = new Tube(yoke, mat.rubber, 220, 7, 2),
    redR = new Tube(yoke, mat.red, 220, 6, 2),
    rCanal = RV + 0.14 * K;
  for (let c = 0; c < 5; c++)
    cordR.set(
      c,
      (u) => {
        const a = u * TAU,
          t = u * TAU * 14 + (c / 5) * TAU,
          r = rCanal + 0.055 * Math.sin(t);
        return [Math.cos(a) * r, Math.sin(a) * r, 0.055 * Math.cos(t)];
      },
      () => 0.043,
    );
  cordR.done();
  for (let c = 0; c < 2; c++) {
    const s = c ? 1 : -1;
    cableR.set(
      c,
      (u) => {
        const a = u * TAU,
          r = RV + 0.4 * K + 0.008 * Math.sin(u * TAU * 48);
        return [Math.cos(a) * r, Math.sin(a) * r, s * 0.19];
      },
      () => 0.03,
    );
    redR.set(
      c,
      (u) => {
        const a = u * TAU,
          t = u * TAU * 24,
          r = RV + 0.33 * K + 0.012 * Math.cos(t);
        return [Math.cos(a) * r, Math.sin(a) * r, s * (0.26 + 0.012 * Math.sin(t))];
      },
      () => 0.012,
    );
  }
  cableR.done();
  redR.done();
  // hip shafts: a steel ball in each cup, a collar with two horns for the flexor muscles
  for (const s of [0, PI]) {
    const g = merge([
      turned(
        [
          [0, 2.66],
          [0.13, 2.66],
          [0.13, 2.98],
          [0.19, 3.0],
          [0.19, 3.26],
          [0.13, 3.28],
          [0.1, 3.4],
          [0.1, HIP - 0.29],
        ],
        36,
        'x',
      ),
      at(withAO(new THREE.SphereGeometry(0.315, 40, 28)), HIP - 0.02, 0, 0),
      at(
        turned(
          [
            [0.028, -0.36],
            [0.028, 0.36],
          ],
          12,
          'z',
        ),
        3.62,
        0,
        0,
      ),
      ...[-1, 1].map((e) => at(withAO(new THREE.SphereGeometry(0.055, 16, 12)), 3.62, 0, e * 0.36)),
    ]);
    g.rotateY(s);
    add(yoke, g, mat.steel);
    const c = turned(
      [
        [0.1, 3.5],
        [0.15, 3.52],
        [0.15, 3.72],
        [0.1, 3.74],
      ],
      32,
      'x',
    );
    c.rotateY(s);
    add(yoke, c, mat.dark);
  }

  /* ---------- socket ---------- */
  const gPlate = fromNet(net(plate, [1.7, -1.0, -0.62, 2.42, 1.0, 0.5], 0.022 * fine)),
    plates = many(core, gPlate, mat.bone, M);
  await tick();
  add(
    core,
    merge([
      turned(
        [
          [2.03, -0.44],
          [2.2, -0.44],
          [2.24, -0.4],
          [2.24, -0.02],
          [2.2, 0.02],
          [2.12, 0.02],
          [2.08, -0.06],
          [2.03, -0.1],
          [2.03, -0.44],
        ],
        160,
        'z',
      ),
      ...Array.from({ length: 32 }, (_, i) => {
        const a = ((i + 0.5) / 32) * TAU;
        return at(
          turned(
            [
              [0.02, 0],
              [0.02, 0.035],
              [0, 0.04],
            ],
            10,
            'x',
          ),
          Math.cos(a) * 2.235,
          Math.sin(a) * 2.235,
          -0.3,
          0,
          0,
          a,
        );
      }),
    ]),
    mat.dark,
  );
  add(
    core,
    turned(
      [
        [1.93, -0.2],
        [1.97, -0.24],
        [2.03, -0.24],
        [2.03, -0.14],
        [1.97, -0.14],
        [1.93, -0.2],
      ],
      160,
      'z',
    ),
    mat.steel,
  );
  const pl = at(
      turned(
        [
          [0.034, -0.02],
          [0.034, 0.012],
          [0, 0.014],
        ],
        16,
        'z',
      ),
      2.2,
      0,
      0.345,
    ),
    plLit = new THREE.InstancedBufferAttribute(new Float32Array(M), 1);
  pl.setAttribute('aLit', plLit);
  const plLamps = many(core, pl, mat.lamp, M);
  {
    const m = new THREE.Matrix4();
    for (let k = 0; k < M; k++) {
      m.makeRotationZ(pullAngle(k));
      plates.setMatrixAt(k, m);
      plLamps.setMatrixAt(k, m);
    }
  }
  for (const s of [0, PI]) {
    // yaw pins, top and bottom; lid axles, left and right
    const p = merge([
      turned(
        [
          [0.1, 2.18],
          [0.1, 2.3],
          [0.075, 2.31],
          [0.075, 2.52],
        ],
        28,
        'x',
      ),
      turned(
        [
          [0.13, 2.24],
          [0.13, 2.29],
        ],
        28,
        'x',
      ),
    ]);
    p.rotateZ(PI / 2 + s);
    add(core, p, mat.steel);
    const h = merge([
      turned(
        [
          [0.055, 1.5],
          [0.055, 2.06],
        ],
        24,
        'x',
      ),
      turned(
        [
          [0, 1.565],
          [0.1, 1.565],
          [0.115, 1.58],
          [0.115, 1.605],
          [0.05, 1.61],
        ],
        32,
        'x',
      ),
      turned(
        [
          [0.05, 1.88],
          [0.13, 1.885],
          [0.15, 1.91],
          [0.15, 2.0],
        ],
        32,
        'x',
      ),
    ]);
    h.rotateY(s);
    add(core, h, mat.steel);
  }
  // the cage behind the eye, and the hub every long muscle returns to
  const hub = new THREE.Group();
  core.add(hub);
  hub.position.z = -2.02;
  add(
    hub,
    merge([
      turned(
        [
          [0.12, 0.1],
          [0.34, 0.1],
          [0.38, 0.06],
          [0.38, -0.02],
          [0.3, -0.06],
          [0.24, -0.06],
          [0.24, -0.14],
          [0.17, -0.18],
          [0.12, -0.18],
        ].reverse(),
        48,
        'z',
      ),
    ]),
    mat.metal,
  );
  add(
    hub,
    turned(
      [
        [0.385, 0.05],
        [0.44, 0.05],
        [0.44, -0.01],
        [0.385, -0.01],
      ].reverse(),
      48,
      'z',
    ),
    mat.bone,
  );
  const cage = new Tube(core, mat.bone, 36, 10, M),
    cagePose = (d) => {
      for (let k = 0; k < M; k++) {
        const a = pullAngle(k) + PI / 8,
          c = Math.cos(a),
          s = Math.sin(a);
        cage.set(
          k,
          (u) => {
            const t = u * 1.38,
              r = lerp(2.06, 0.38, 1 - Math.cos(t)) + 0.13 * Math.sin(u * PI),
              z = -0.34 - ((1.68 + d) * Math.sin(t)) / Math.sin(1.38);
            return [c * r, s * r, z];
          },
          (u) => 0.05 + 0.034 * Math.sin(u * PI) ** 0.6 + 0.03 * ss(0.12, 0, u),
          0.62,
        );
      }
      cage.done();
    };
  let cd = null;

  /* ---------- rib lids ---------- */
  const gLid = fromNet(net(lid, [-1.74, -0.4, -0.2, 1.74, 0.4, 1.76], 0.0185 * fine));
  await tick();
  const lids = many(core, gLid, mat.bone, UP + LOW);

  /* ---------- the eye ---------- */
  const LIMB = Math.asin(0.8 / GLOBE),
    scl = new THREE.SphereGeometry(GLOBE, 128, 96, 0, TAU, LIMB, PI - LIMB);
  scl.rotateX(PI / 2);
  withAO(scl);
  const pupil = { value: 0.3 },
    seed = { value: 0 },
    tint = { value: new THREE.Color(1, 1, 1) };
  add(
    globe,
    scl,
    dress(
      new THREE.MeshPhysicalMaterial({
        color: '#ebe6de',
        roughness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        sheen: 0.3,
        sheenColor: new THREE.Color('#ffb9a0'),
        sheenRoughness: 0.5,
      }),
      {
        key: 'sclera',
        detail: `
float th=acos(clamp(vP.z/1.45,-1.,1.)),an=atan(vP.y,vP.x),back=smoothstep(.62,1.5,th);
vec3 w=vP*2.2+vec3(n3(vP*5.),n3(vP*5.+7.),n3(vP*5.+13.))*1.1;float v1=abs(n3(w*1.5)-.5),v2=abs(n3(w*3.7+4.)-.5),fw=fwidth(vP.x)+fwidth(vP.y)+fwidth(vP.z);
float vein=smoothstep(.026+fw,.0,v1)*.75+smoothstep(.022+fw,.0,v2)*.42;vein*=mix(.18,1.,back)*smoothstep(.6,.8,th)*n3(vP*3.+2.);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.05,.03),clamp(vein,0.,1.)*.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.4,.33),back*.42);
diffuseColor.rgb*=mix(vec3(.62,.55,.52),vec3(1.),smoothstep(.585,.68,th));
float cell=abs(fract(an/6.28318*8.)-.5)/8.*6.28318*sin(th)*1.45,ln=smoothstep(.007+fw*.6,.002,cell)*step(.83,th)+smoothstep(.007+fw*.6,.002,abs(th-.83)*1.45);
float tk=step(abs(fract(an/6.28318*72.)-.5),.07)*step(.8,th)*step(th,.83);diffuseColor.rgb*=1.-.6*clamp(ln+tk,0.,1.);roughnessFactor+=.25*ln;`,
      },
    ),
  );
  add(
    globe,
    merge([
      turned(
        [
          [0.735, 1.13],
          [0.735, 1.2],
          [0.76, 1.235],
          [0.81, 1.24],
          [0.835, 1.215],
          [0.835, 1.17],
        ].reverse(),
        128,
        'z',
      ),
      ...Array.from({ length: 16 }, (_, i) =>
        at(
          turned(
            [
              [0.014, 0],
              [0.014, 0.012],
              [0, 0.014],
            ],
            8,
            'z',
          ),
          Math.cos((i / 16) * TAU) * 0.786,
          Math.sin((i / 16) * TAU) * 0.786,
          1.236,
        ),
      ),
    ]),
    mat.dark,
  );
  add(
    globe,
    turned(
      [
        [0.9, -1.12],
        [0.7, -1.26],
        [0.42, -1.42],
        [0.3, -1.5],
        [0.22, -1.62],
        [0.16, -1.64],
      ],
      64,
      'z',
    ),
    mat.bone,
  );
  // iris: strands that really shorten. Buckling when the pupil opens is what makes it read as muscle.
  const strands = (() => {
    const L = [],
      n = 22,
      s = 5,
      I = [],
      S = [],
      R = [];
    let v = 0,
      rnd = 7;
    const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 5; i++) rand();
    const tubeOf = (ang, lay, rad, sd, kind) => {
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= s; j++) {
          S.push(i / n, ang, (j / s) * TAU, sd);
          R.push(rad, lay, kind);
          if (i < n && j < s) {
            const a = v + i * (s + 1) + j,
              b = a + s + 1;
            I.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
      v += (n + 1) * (s + 1);
    };
    for (let l = 0; l < 3; l++)
      for (let i = 0; i < 104; i++)
        tubeOf(((i + l / 3 + (rand() - 0.5) * 0.8) / 104) * TAU, l, 0.0085 + rand() * 0.0075, rand(), 0);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(v * 3).fill(0.5), 3));
    g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(S), 4));
    g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(R), 3));
    g.setIndex(I);
    return g;
  })();
  const irisM = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.36,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
  });
  irisM.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uP: pupil,
      uSeed: seed,
      uTint: tint,
      uT: G.time,
      uLive: G.live,
      uHot: G.hot,
      uFin: FIN,
    });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec4 aS;attribute vec3 aR;uniform float uP,uT,uSeed;varying vec4 vS;varying float vL;
vec3 path(float u){float r=mix(.765,uP+.012,u),sl=smoothstep(.14,.52,uP),w=sin(u*3.14159),a=aS.y+(sin(u*(9.+mod(uSeed,5.)*.8)+aS.w*40.+uSeed*2.4)*(.012+.05*sl)+sin(u*17.+aS.w*90.+uSeed*5.1)*.02*sl+(aS.w-.5)*.13*(1.-aR.y*.2))*w;return vec3(cos(a)*r,sin(a)*r,1.155-.1*u-.035*aR.y+w*(.03+.05*sl*(aS.w-.2))+.045*smoothstep(.6,.74,u)*smoothstep(1.,.8,u));}`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        'vec3 q0=path(aS.x),tg=normalize(path(aS.x+.02)-path(aS.x-.02)),bn=normalize(cross(tg,vec3(0.,0.,1.))),nn=cross(bn,tg);vec3 objectNormal=bn*cos(aS.z)+nn*sin(aS.z);',
      )
      .replace(
        '#include <begin_vertex>',
        'vS=aS;vL=aR.y;vec3 transformed=q0+objectNormal*aR.x*(1.+.9*smoothstep(.62,.76,aS.x)*smoothstep(1.02,.84,aS.x))*mix(1.35,.8,smoothstep(0.,.5,aS.x));',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec4 vS;varying float vL;uniform float uLive,uFin;uniform vec3 uHot,uTint;',
      )
      .replace(
        '#include <color_fragment>',
        `float u=vS.x,col=smoothstep(.62,.8,u);vec3 c=mix(vec3(.36,.35,.34),vec3(.93,.88,.8),pow(vS.w,1.3));c*=mix(.5,1.,smoothstep(0.,.4,u));c=mix(c,mix(vec3(.2,.014,.01),vec3(.5,.06,.035),vS.w),col*.92);c*=(1.-.27*vL)*mix(uTint,vec3(1.),col*.6);
// in the other finishes the strands are black, with lit rings cut across them
float an=fract(vS.y/6.2832),rg=0.;if(uFin>.5){c=vec3(.03+.05*vS.w);rg=step(abs(u-.3),.045)*step(.3,fract(an*40.))+step(abs(u-.5),.03)*step(.16,fract(an*3.+.1))+step(abs(u-.88),.06)+.7*step(abs(u-.08),.02);}
diffuseColor.rgb*=c;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uHot*uLive*col*(.12+.3*vS.w)+vec3(1.,.28,.05)*rg*(1.1+.5*vS.w);',
      );
  };
  irisM.customProgramCacheKey = () => 'iris';
  const iris = new THREE.Mesh(strands, irisM);
  iris.frustumCulled = false;
  iris.receiveShadow = true;
  globe.add(iris);
  // behind the strands: a black diaphragm with a hole, then a lens deep inside
  const PV =
    'varying vec3 p,n;void main(){p=position;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const dia = new THREE.Mesh(
    new THREE.RingGeometry(0.02, 0.8, 96, 6),
    new THREE.ShaderMaterial({
      uniforms: { uP: pupil, h: G.hot, l: G.live },
      vertexShader: PV,
      fragmentShader:
        'varying vec3 p,n;uniform float uP,l;uniform vec3 h;void main(){float r=length(p.xy);if(r<uP+.004)discard;gl_FragColor=vec4(vec3(.012,.009,.008)+h*l*.1*smoothstep(uP+.16,uP,r),1.);}',
    }),
  );
  dia.position.z = 1.0;
  globe.add(dia);
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 80),
    new THREE.ShaderMaterial({
      uniforms: { l: G.live, h: G.hot, t: G.time },
      vertexShader: PV,
      fragmentShader:
        'varying vec3 p,n;uniform float l,t;uniform vec3 h;void main(){float r=length(p.xy),a=atan(p.y,p.x);float w=fwidth(r)*1.2;float g=0.;for(int i=1;i<6;i++){float q=float(i)*.075;g+=smoothstep(w+.003,0.,abs(r-q))*.5;}float tk=step(abs(fract(a/6.2832*36.)-.5),.12)*step(.24,r)*step(r,.27);vec3 c=vec3(.006,.005,.006)+vec3(.09,.06,.05)*(g+tk);c+=h*(.05+l*1.1)*smoothstep(.07,.0,r)*1.6+h*l*(g+tk)*.35+h*l*.12*smoothstep(.42,0.,r);gl_FragColor=vec4(c,1.);}',
    }),
  );
  lens.position.z = 0.62;
  globe.add(lens);
  const tunnel = new THREE.Mesh(
    lathe(
      [
        [0.8, 1.0],
        [0.62, 0.62],
      ],
      64,
      'z',
    ),
    new THREE.MeshBasicMaterial({ color: '#030202', side: THREE.DoubleSide }),
  );
  globe.add(tunnel);
  // cornea: only its reflections are drawn, a softbox and its small echo
  const corR = 1.069,
    corG = new THREE.SphereGeometry(corR, 64, 40, 0, TAU, 0, 0.845);
  corG.rotateX(PI / 2);
  const cornea = new THREE.Mesh(
    corG,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec3 w,n;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: `varying vec3 w,n;float box(vec3 r,vec3 d,vec3 up,vec2 s,float e){d=normalize(d);vec3 x=normalize(cross(up,d)),y=cross(d,x);float k=dot(r,d);if(k<=0.)return 0.;vec2 q=abs(vec2(dot(r,x),dot(r,y))/k)-s;return smoothstep(e,-e,max(q.x,q.y));}
void main(){vec3 v=normalize(cameraPosition-w),N=normalize(n),r=reflect(-v,N);float f=pow(1.-max(0.,dot(N,v)),3.);vec3 d=vec3(-.62,.75,.62);float a=box(r,d,vec3(0,1,0),vec2(.34,.44),.03),bar=1.-.55*box(r,d,vec3(0,1,0),vec2(.012,.6),.01);float b=box(r,vec3(.75,-.35,.7),vec3(0,1,0),vec2(.1,.5),.06);float al=clamp(a*.82*bar+b*.22+f*.5+.03,0.,1.);gl_FragColor=vec4(vec3(1.02,1.01,.99)*mix(.75,1.15,a),al);}`,
    }),
  );
  cornea.position.z = 0.491;
  cornea.renderOrder = 6;
  globe.add(cornea);

  /* ---------- soft parts ---------- */
  const F = 9,
    short = new Tube(core, mat.flesh, 14, 7, M * F),
    FL = 8,
    long = new Tube(core, mat.flesh, 22, 7, M * FL),
    nerve = new Tube(root, mat.cord, 90, 8, 7),
    sheath = new Tube(root, mat.rubber, 90, 10, 2),
    FX = 9,
    flex = new Tube(root, mat.flesh, 20, 7, 4 * FX);

  /* ---------- cradle and stand ---------- */
  const gCr = fromNet(net(cradle, [0, -4.75, -0.72, 4.75, 1.75, 0.72], 0.042 * fine));
  add(stand, gCr, mat.bone);
  add(stand, mirrored(gCr), mat.bone);
  await tick();
  for (const s of [1, -1]) {
    const L = [];
    for (const t of [0.42, 0.52, 0.62, 0.72, 0.8]) {
      const a = (t * PI) / 2;
      L.push(at(bolt(0.04), Math.sin(a) * 4.02, -Math.cos(a) * 4.02, 0.27 - 0.05 * Math.sin(t * PI) + 0.035));
    }
    const g = merge(L);
    add(stand, s > 0 ? g : at(g, 0, 0, 0), mat.steel).scale.x = 1;
    if (s < 0)
      (g.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, 0)),
        g.attributes.position.array.forEach((x, i, A) => {
          if (i % 3 === 0) A[i] = -x;
        }),
        g.index.array.forEach((x, i, A) => {
          if (i % 3 === 0) [A[i], A[i + 1]] = [A[i + 1], A[i]];
        }));
    const cup = turned(
      [
        [0.33, HIP - 0.3],
        [0.35, HIP - 0.32],
        [0.42, HIP - 0.3],
        [0.42, HIP - 0.24],
      ],
      48,
      'x',
    );
    if (s < 0) cup.rotateY(PI);
    add(stand, cup, mat.dark);
  }
  const spar = new Tube(stand, mat.steel, 40, 14, 2),
    hose = new Tube(stand, mat.rubber, 60, 8, 4),
    wire = new Tube(stand, mat.red, 60, 6, 2);
  for (const s of [0, 1]) {
    const q = s ? -1 : 1,
      on = (t, r, z) => {
        const a = (t * PI) / 2;
        return [q * Math.sin(a) * r, -Math.cos(a) * r, z];
      };
    spar.set(
      s,
      (u) => on(lerp(0.03, 0.93, u), 4.1, -0.02),
      () => 0.075,
    );
    for (const o of [0, 1])
      hose.set(
        s * 2 + o,
        (u) =>
          on(
            lerp(0.05, 0.9, u),
            3.93 - 0.17 * Math.sin(u * PI) ** 0.5 + 0.03 * Math.sin(u * 19 + o),
            0.2 - o * 0.11 + 0.06 * Math.sin(u * PI),
          ),
        () => 0.036 - 0.006 * o,
      );
    wire.set(
      s,
      (u) =>
        on(
          lerp(0.05, 0.9, u),
          3.9 - 0.16 * Math.sin(u * PI) ** 0.5 + 0.025 * Math.sin(u * 31),
          0.29 + 0.025 * Math.cos(u * 31),
        ),
      () => 0.013,
    );
  }
  spar.done();
  hose.done();
  wire.done();
  add(
    stand,
    merge([at(withAO(new THREE.SphereGeometry(0.3, 32, 24).scale(0.42, 1.05, 1.5)), 0, -4.03, 0)]),
    mat.rubber,
  );
  add(
    stand,
    merge([
      turned(
        [
          [0, -4.2],
          [0.34, -4.24],
          [0.46, -4.32],
          [0.46, -4.42],
          [0.36, -4.48],
          [0.24, -4.5],
          [0.24, -4.9],
          [0.3, -4.96],
          [1.25, -5.1],
          [1.32, -5.14],
          [1.32, FLOOR],
        ].reverse(),
        96,
      ),
    ]),
    mat.metal,
  );
  add(
    stand,
    turned(
      [
        [0.47, -4.33],
        [0.53, -4.33],
        [0.53, -4.41],
        [0.47, -4.41],
      ].reverse(),
      72,
    ),
    mat.bone,
  );
  add(
    stand,
    merge(
      Array.from({ length: 12 }, (_, i) =>
        at(bolt(0.04), Math.cos((i / 12) * TAU) * 1.1, -5.075, Math.sin((i / 12) * TAU) * 1.1, -PI / 2),
      ),
    ),
    mat.steel,
  );

  /* ---------- things a pointer can touch, as simple shapes ---------- */
  const ghost = new THREE.MeshBasicMaterial(),
    proxy = (p, g, id) => {
      const m = new THREE.Mesh(g, ghost);
      m.visible = false;
      m.userData.id = id;
      p.add(m);
      return m;
    };
  const touch = [
    proxy(globe, new THREE.SphereGeometry(1.5, 32, 20), 'eye'),
    proxy(yoke, new THREE.TorusGeometry(3.05, 0.55, 10, 72), 'ring'),
    proxy(core, new THREE.TorusGeometry(1.74, 0.13, 8, 48), 'muscle'),
    proxy(core, new THREE.TorusGeometry(2.12, 0.22, 8, 48), 'socket'),
    ...[1, -1].map((s) => {
      const m = proxy(stand, new THREE.SphereGeometry(0.55, 16, 12), 'hip');
      m.position.x = s * HIP;
      return m;
    }),
    proxy(stand, new THREE.TorusGeometry(4.05, 0.3, 8, 48, PI).rotateZ(PI), 'cradle'),
  ];

  /* ---------- pose ---------- */
  const m0 = new THREE.Matrix4(),
    m1 = new THREE.Matrix4(),
    m2 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    a3 = v3(0, 0, 0),
    b3 = v3(0, 0, 0),
    c3 = v3(0, 0, 0),
    one = v3(1, 1, 1);
  const base = Array.from({ length: N }, (_, i) => {
    const a = segAngle(i),
      r = v3(Math.cos(a), Math.sin(a), 0),
      t = v3(-Math.sin(a), Math.cos(a), 0),
      x = v3(0, 0, -1);
    return { a, r, m: new THREE.Matrix4().makeBasis(x, t, r) };
  });
  const loc = (h, w, i, px, py, pz, rx, ry, rz) => {
    m1.compose(a3.set(px, py, pz), q.setFromEuler(e.set(rx, ry, rz)), one);
    h.setMatrixAt(i, m2.multiplyMatrices(w, m1));
  };
  function pose(S) {
    G.time.value = S.time;
    G.live.value = S.live;
    pupil.value = S.pupil;
    const X = S.apart;
    yoke.rotation.x = -S.pitch;
    core.rotation.y = S.yaw;
    core.position.z = 0.55 * X;
    globe.position.set(0, 0, 1.35 * X);
    globe.rotation.set(-S.ep, S.ey, S.roll, 'YXZ');
    hub.position.z = -2.02 - 0.55 * X;
    for (let i = 0; i < N; i++) {
      const B = base[i],
        o = S.open[i],
        pop = ss(0, 0.16, o),
        sl = Math.max(0, (o - 0.1) / 0.9),
        R = RV + 0.16 * X;
      m0.copy(B.m).scale(c3.setScalar(K));
      m0.setPosition(B.r.x * R, B.r.y * R, 0);
      loc(ring.core, m0, i, 0, 0, 0, 0, 0, 0);
      const sx = 0.035 * pop + 0.3 * sl,
        sy = 0.34 * sl;
      for (const [h, s] of [
        [ring.R, 1],
        [ring.fR, 1],
        [ring.L, -1],
        [ring.fL, -1],
      ])
        loc(h, m0, i, s * sx, 0.02 * sl, -0.05 * sl, 0, s * sy, -s * 0.05 * sl);
      for (const h of [ring.C, ring.jack, ring.lamp])
        loc(h, m0, i, 0, 0.05 * sl, 0.04 * pop + 0.34 * sl, -0.1 * sl, 0, 0);
      litA.array[i] = S.lit[i];
      const a = B.a + PI / N;
      m0.makeRotationZ(a - PI / 2 + PI / 2);
      m0.setPosition(Math.cos(a) * (RB + 0.16 * X), Math.sin(a) * (RB + 0.16 * X), 0);
      m0.scale(c3.set(0.4 * K, 0.56 * K, 0.545 * K));
      discs.setMatrixAt(i, m0);
    }
    for (const k in ring) ring[k].instanceMatrix.needsUpdate = true;
    discs.instanceMatrix.needsUpdate = true;
    litA.needsUpdate = true;
    for (let k = 0; k < M; k++) plLit.array[k] = S.pull[k];
    plLit.needsUpdate = true;
    for (let i = 0; i < UP + LOW; i++) {
      const up = i < UP,
        j = up ? i : i - UP,
        D = PI / 180,
        shut = up ? 9.5 + 18 * j : -13.5 - 18 * j,
        wide = up ? 67 + 6 * j : -71 - 6 * j,
        w = cl(S.lids - S.lidLag * j, 0, 1.15),
        psi = lerp(shut, wide + (up ? 1 : -1) * 5 * X * j, w) * D + S.ep * 0.35 * ss(0, 0.5, w) * (1 - 0.18 * j),
        k = 1 + 0.021 * j;
      m0.compose(
        a3.set(0, 0, (up ? 0.5 : 0.3) * X * j + 2.3 * X),
        q.setFromEuler(e.set(-psi, 0, up ? 0 : PI, 'XYZ')),
        c3.setScalar(k),
      );
      lids.setMatrixAt(i, m0);
    }
    lids.instanceMatrix.needsUpdate = true;
    globe.updateMatrix();
    core.updateMatrix();
    yoke.updateMatrix();
    core.updateMatrixWorld();
    yoke.updateMatrixWorld();
    // short strands: each starts as a pale tendon on the front of the eye, wraps round it, and ends on a tubercle of the socket
    let c = 0;
    for (let k = 0; k < M; k++) {
      const a = pullAngle(k),
        t = S.pull[k];
      for (let f = 0; f < F; f++) {
        const w = f / (F - 1) - 0.5,
          aa = a + w * 0.34,
          ab = a + w * 0.5,
          th = 1.0 + 0.05 * Math.sin(f * 2.3) + 0.1 * Math.abs(w);
        a3.set(Math.cos(ab) * Math.sin(th), Math.sin(ab) * Math.sin(th), Math.cos(th)).applyQuaternion(
          globe.quaternion,
        );
        const A = [a3.x, a3.y, a3.z],
          B = [Math.cos(aa) * 1.98, Math.sin(aa) * 1.98, -0.3 + 0.04 * Math.cos(f * 1.9) + globe.position.z * 0],
          L = Math.hypot(...B),
          bul = 0.035 + 0.07 * t + 0.012 * Math.sin(f * 3),
          tr = 0.006 * t * Math.sin(S.time * 40 + f + k),
          gz = globe.position.z;
        short.set(
          c++,
          (u) => {
            let x = lerp(A[0], B[0] / L, u),
              y = lerp(A[1], B[1] / L, u),
              z = lerp(A[2], B[2] / L, u);
            const n =
              (lerp(1.462, L, ss(0.25, 1, u) ** 1.3) + Math.sin(u * PI) ** 1.5 * (bul + tr)) / Math.hypot(x, y, z);
            return [x * n, y * n, z * n + gz * (1 - u)];
          },
          (u) => 0.012 + (0.02 + 0.017 * t) * Math.sin(cl(u * 1.05 - 0.02, 0.03, 0.97) * PI) ** 0.9,
        );
      }
    }
    short.done();
    // long strands: from the back of the eye to the hub, wrapped round the globe
    c = 0;
    const hz = hub.position.z + 0.06;
    for (let k = 0; k < M; k++) {
      const a = pullAngle(k),
        t = S.pull[k];
      for (let f = 0; f < FL; f++) {
        const w = f / (FL - 1) - 0.5,
          ab = a + w * 0.52,
          ah = a + w * 0.5;
        a3.set(Math.cos(ab) * 1.38, Math.sin(ab) * 1.38, -0.46).applyMatrix4(globe.matrix);
        const A = [a3.x, a3.y, a3.z],
          B = [Math.cos(ah) * 0.27, Math.sin(ah) * 0.27, hz],
          bw = 0.3 + 0.06 * t;
        long.set(
          c++,
          (u) => {
            const s = Math.sin(u * PI) * bw * (1 - 0.35 * u);
            return [
              lerp(A[0], B[0], u) + Math.cos(ab) * s,
              lerp(A[1], B[1], u) + Math.sin(ab) * s,
              lerp(A[2], B[2], u),
            ];
          },
          (u) => 0.014 + (0.026 + 0.014 * t) * Math.sin(cl(u, 0.02, 0.98) * PI) ** 0.7,
        );
      }
    }
    long.done();
    if (cd !== X) {
      cd = X;
      cagePose(0.55 * X);
    }
    // optic nerve: eye, hub, then a slack loop down to the stand
    const P = (o, x, y, z) => {
      a3.set(x, y, z).applyMatrix4(o.matrixWorld);
      return [a3.x, a3.y, a3.z];
    };
    globe.updateMatrixWorld();
    hub.updateMatrixWorld();
    const crv = catmull([
      P(globe, 0, 0, -1.5),
      P(globe, 0, 0, -1.66),
      P(hub, 0, 0, 0.1),
      P(hub, 0, 0, -0.5),
      [Math.sin(S.yaw) * -1.6, -1.5, -3.25 - 0.6 * X],
      [0, -3.3, -2.5],
      [0, -4.35, -1.1],
      [0, -4.6, -0.2],
    ]);
    for (let s = 0; s < 7; s++) {
      const r = s ? 0.072 : 0;
      nerve.set(
        s,
        (u) => {
          const p = crv(u),
            t = u * 40 + (s / 6) * TAU;
          return [p[0] + Math.cos(t) * r, p[1] + Math.sin(t) * r * 0.7, p[2] + Math.sin(t) * r * 0.7];
        },
        () => (s ? 0.038 : 0.05),
      );
    }
    nerve.done();
    for (let s = 0; s < 2; s++)
      sheath.set(
        s,
        (u) => {
          const p = crv(lerp(0.4, 1, u)),
            g = 0.12 * Math.sin(u * PI) + 0.1;
          return [p[0] + (s ? g : -g), p[1] - 0.05, p[2] - 0.05 * Math.sin(u * 9 + s)];
        },
        () => 0.034,
      );
    sheath.done();
    // flexors: from the cradle to the horns on the hip shafts
    c = 0;
    for (const s of [1, -1])
      for (const z of [1, -1]) {
        P(yoke, s * 3.62, 0, z * 0.36);
        const E = [a3.x, a3.y, a3.z],
          t = cl(0.4 - z * S.pitch * 1.6);
        for (let f = 0; f < FX; f++) {
          const w = f / (FX - 1) - 0.5,
            an = 0.98 + w * 0.24,
            A = [s * Math.sin(an) * 3.86, -Math.cos(an) * 3.86, z * (0.2 + 0.04 * Math.cos(f * 2))],
            b = 0.09 + 0.07 * t;
          flex.set(
            c++,
            (u) => {
              const h = Math.sin(u * PI);
              return [
                lerp(A[0], E[0], u) + s * w * h * 0.12,
                lerp(A[1], E[1], u) + w * 0.05 * h,
                lerp(A[2], E[2], u) + z * h * (b + 0.04 * Math.sin(f * 2.4)),
              ];
            },
            (u) => 0.012 + (0.03 + 0.012 * t) * Math.sin(cl(u, 0.02, 0.98) * PI) ** 0.8,
          );
        }
      }
    flex.done();
  }
  return { root, yoke, core, globe, touch, pose, pupil, seed, tint, stand };
}
