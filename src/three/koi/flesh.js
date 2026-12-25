/* The creature: the Longfin Koi from the armour study (koi.js). This file gives it two states along its length,
   flesh (metal, resin, teeth) and projection (amber light), with a scan plane between them, and lets it turn, rear up and feel the water. */
import * as THREE from '../../vendor/three.module.min.js';
import * as koi from './koi.js';
import { U, BONES, carry, HARD, SKIN, WEB } from './look.js';
import { TANK, CAUSTIC } from './water.js';
export const S = {
  uScan: { value: 0 },
  uTime: U.uT,
  uLure: { value: new THREE.Vector3() },
  uLureK: { value: 1 },
  uLureC: { value: new THREE.Color('#7df5cf') },
  uAmber: { value: new THREE.Color('#ff6a1e') },
  uHot: { value: 0 },
};
const PALETTE = [
    '#d9d3c8',
    '#1f2226',
    '#b23a22',
    '#101316',
    '#69737c',
    '#b9905a',
    '#15181b',
    '#7df5cf',
    '#e6e0d2',
    '#eae0c8',
  ],
  SKINC = ['#7fa8a4', '#16282c', '#4fe6d0', '#f3e6da'];
PALETTE.forEach((c, i) => U.uPal.value[i].set(c));
['uSkin', 'uShade', 'uGlow', 'uTip'].forEach((k, i) => U[k].value.set(SKINC[i]));
U.uLift.value = 0.46;
// flesh where edge < 0; the front crumbles in small cells
const EDGE = `uniform float uScan, uTime, uLureK, uHot; uniform vec3 uLure, uLureC, uAmber;
float cell(vec3 p){ p = fract(floor(p) * vec3(.1031, .1130, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float edgeAt(vec3 p){ return p.z - uScan + (cell(p * vec3(9., 9., 16.)) - .5) * .34 + (cell(p * 34.) - .5) * .10; }\n`;
/** Add the scan cut, water light and lure light to one of the study's materials. */
export function wet(mat, { cut = true, uni = {} } = {}) {
  const was = mat.onBeforeCompile,
    key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (s, r) => {
    was.call(mat, s, r);
    Object.assign(s.uniforms, S, uni);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;',
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;\n' + EDGE + CAUSTIC)
      .replace('mix(uGlow, vec3(1.), .18)', cut ? 'mix(uGlow, vec3(1.), .18)' : 'uGlow')
      .replace('#include <clipping_planes_fragment>', cut ? 'float ed = edgeAt(vP); if (ed > 0.) discard;' : '')
      .replace(
        '#include <opaque_fragment>',
        `{ vec3 nW = normalize((vec4(normal, 0.) * viewMatrix).xyz);
        ${cut ? `outgoingLight += diffuseColor.rgb * vec3(.62, 1., .94) * caustic(vW, uTime) * max(0., nW.y * .8 + .2) * 1.5;` : ''}
        vec3 L = uLure - vW; float d2 = dot(L, L); outgoingLight += diffuseColor.rgb * uLureC * uLureK * max(0., dot(nW, normalize(L)) * .75 + .25) * 1.5 / (.25 + d2);
        ${cut ? 'outgoingLight += uAmber * (exp(ed * 9.) * .9 + step(-.035, ed) * 2.) * uHot;' : ''} if (!(dot(outgoingLight, vec3(1.)) < 1e4)) outgoingLight = vec3(0.); }\n#include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => key + 'wet' + cut;
  return mat;
}
// the body is glass: the study's skin with most of its smoke let out
const GLASS = Object.fromEntries(
  Object.entries(SKIN).map(([k, v]) => [
    k,
    v.replace('mix(.95, .80, low)', 'mix(.42, .30, low)').replace('fr * .3, 0.', 'fr * .55, 0.'),
  ]),
);
const phys = (o) => new THREE.MeshPhysicalMaterial(o);
const holo = (kind, gain) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: 2,
    blending: THREE.AdditiveBlending,
    uniforms: Object.assign({ gain: { value: gain } }, U, S),
    vertexShader: `attribute vec3 aT, aB; varying vec3 vP, vT, vN, vV, vW; uniform float uOpen, uLift, uTime; ${BONES}
    void main(){ mat4 b = bone(aB); vP = position; vT = aT; vec4 p = b * vec4(position, 1.); ${kind === 'shell' ? 'p.xyz += normalize(mat3(b) * vec3(0., 1., 0.)) * uOpen * uLift * (aB.z > 1.5 ? -.8 : 1.);' : ''}
    p.x += step(.985, fract(sin(floor(position.z * 11.) * 7.1 + floor(uTime * 9.) * 3.7) * 437.)) * .10; vec4 w = modelMatrix * p; vW = w.xyz; vec4 v = viewMatrix * w; vV = -v.xyz; vN = normalize(mat3(viewMatrix * modelMatrix) * mat3(b) * normal); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec3 vP, vT, vN, vV, vW; uniform float gain; uniform vec3 uGlow; ${EDGE}
    float line(float x, float w){ float a = fwidth(x) + 1e-5; return smoothstep(a * w, a * w * .3, abs(fract(x) - .5)) * min(1., .35 / a); }
    void main(){ float ed = edgeAt(vP); if (ed < 0.) discard; float f = pow(max(0., 1. - abs(dot(normalize(vN + 1e-5), normalize(vV)))), 2.2);
    float k = ${kind === 'shell' ? '.045 + .34 * f + 1.1 * step(.9, vT.z)' : kind === 'skin' ? '.035 * f + .55 * line(vP.z * 7., 1.3) * (.35 + f)' : kind === 'web' ? '.05 + .5 * step(.9, vT.z) + .30 * line(length(vP.xz) * 8., 1.2)' : '.04 + .42 * f'};
    k *= .72 + .28 * sin(vW.y * 90. - uTime * 6.); float up = exp(-ed * 3.2); k *= 1. + 2.6 * up; k *= .86 + .14 * sin(uTime * 23. + vP.z * 3.);
    k *= .55 + .75 * smoothstep(.0, 1., .5 + .5 * sin(vP.z * 2.6 - uTime * 2.4));
    gl_FragColor = vec4(mix(uAmber, vec3(1., .62, .30), up * .6) * k * gain, 1.); }`,
  });
export function build(detail) {
  const g = koi.guts(),
    plates = koi.plates({ style: 'plated', detail, gapK: 1.1, seed: 4 }),
    root = new THREE.Group(),
    body = new THREE.Group();
  root.add(body);
  body.position.z = -koi.info.centre;
  root.scale.setScalar(0.88);
  const M = {
    shell: wet(carry(phys({ clearcoat: 0.4, clearcoatRoughness: 0.3, side: 2 }), 1, HARD)),
    frame: wet(carry(phys({ clearcoat: 0.15 }), 0, HARD)),
    skin: wet(
      carry(
        phys({
          transparent: true,
          roughness: 0.16,
          clearcoat: 1,
          clearcoatRoughness: 0.08,
          iridescence: 0.7,
          iridescenceIOR: 1.35,
          depthWrite: false,
        }),
        0,
        GLASS,
      ),
    ),
    web: wet(
      carry(
        phys({
          transparent: true,
          roughness: 0.14,
          clearcoat: 1,
          clearcoatRoughness: 0.08,
          iridescence: 1,
          iridescenceIOR: 1.38,
          iridescenceThicknessRange: [180, 420],
          side: 2,
          depthWrite: false,
        }),
        0,
        WEB,
      ),
    ),
  };
  const dep = [0, 1].map((l) => {
    const m = carry(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: 2 }), l),
      was = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      was.call(m, s);
      Object.assign(s.uniforms, S);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\n' + EDGE)
        .replace('void main() {', 'void main() { if (edgeAt(vP) > 0.) discard;');
    };
    m.customProgramCacheKey = () => 'dep' + l;
    return m;
  });
  const add = (bag, k, order, gain) => {
    const geo = bag.geometry(),
      nn = geo.attributes.normal.array;
    for (let i = 0; i < nn.length; i += 3) if (!(Math.hypot(nn[i], nn[i + 1], nn[i + 2]) > 0.01)) nn.set([0, 0, 1], i); // the skin's two poles have no normal
    const m = new THREE.Mesh(geo, M[k]);
    m.frustumCulled = false;
    m.castShadow = k !== 'web';
    m.receiveShadow = true;
    m.customDepthMaterial = dep[k === 'shell' ? 1 : 0];
    m.renderOrder = order;
    const h = new THREE.Mesh(geo, holo(k, gain));
    h.frustumCulled = false;
    h.renderOrder = 6;
    body.add(m, h);
    return bag.tris;
  };
  let tris =
    add(plates, 'shell', 0, 0.85) +
    add(g.frame, 'frame', 0, 0.5) +
    add(g.skin, 'skin', 1, 0.8) +
    add(g.web, 'web', 2, 0.8);
  // the scan plane: a thin amber hoop that rides the edge
  const hoop = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 4.2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: 2,
      blending: THREE.AdditiveBlending,
      uniforms: S,
      vertexShader:
        'varying vec2 u; void main(){ u = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 u; uniform vec3 uAmber; uniform float uHot, uTime; void main(){ vec2 q = u / vec2(1.32, 1.); float r = length(q), a = atan(q.y, q.x), e = fwidth(r); float o = smoothstep(e * 1.8, 0., abs(r - 1.92)) + .5 * smoothstep(e, 0., abs(r - 1.80));
      float t = fract(a * 60. / 6.28318); o += step(abs(r - 1.86), .035) * step(.86, t) * .7; float arc = step(.62, fract(a / 6.28318 * 3. + uTime * .05)); o += arc * step(abs(r - 1.985), .022) * .9; o += smoothstep(1.92, 0., r) * .012 + .05 * smoothstep(.30, 0., 1.92 - r) * step(r, 1.92);
      gl_FragColor = vec4(uAmber * o * uHot * .8, 1.); }`,
    }),
  );
  hoop.renderOrder = 7;
  body.add(hoop);
  // pose: the swim, plus a turn, a push, fins held wide and a mouth that asks for food
  const act = { turn: 0, spread: 0, rear: 0, push: 0, gape: 0 },
    pose0 = koi.rig.pose.bind(koi.rig);
  koi.rig.pose = (rot) =>
    pose0((n, i) => {
      const r = rot(n, i) || [0, 0, 0],
        k = +n[1],
        m = n.endsWith('L') ? -1 : 1,
        a = act.spread;
      if (n[0] === 's')
        return [
          r[0] - (k < 3 ? 0 : act.rear * 0.03),
          r[1] * (1 + act.push * 0.7) + act.turn * (k < 3 ? -0.05 : 0.05 + 0.012 * k),
          r[2],
        ];
      if (n[0] === 'p') return [r[0], r[1] - m * a * 0.1, r[2] + m * a * 0.05 + act.turn * 0.06];
      if (n[0] === 'v') return [r[0], r[1], r[2] + m * a * 0.1];
      if (n[0] === 't') return [r[0], r[1] + act.turn * 0.1 + m * a * 0.06, r[2]];
      if (n === 'jaw') return [r[0] - act.gape, 0, 0];
      return r;
    });
  U.uB.value = koi.rig.m;
  koi.info.veinRoot.forEach((r, i) => U.uRoot.value[i].set(r[0], r[1]));
  const at = (bone, p, out) =>
    out
      .set(...p)
      .applyMatrix4(koi.rig.m[koi.rig.id(bone)])
      .applyMatrix4(body.matrixWorld);
  return { root, body, act, hoop, tris, at, pose: koi.pose, length: 6.5 };
}
