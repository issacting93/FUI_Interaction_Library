// One shader family. Every vertex carries a palette slot, a shade and its bones, so a whole layer is one draw.
import * as THREE from '../../vendor/three.module.min.js';
import { NB } from './rig.js';
const col = () => new THREE.Color();
export const U = {
  uT: { value: 0 },
  uOpen: { value: 0 },
  uLift: { value: 0.4 },
  uDeep: { value: 0 },
  uSeed: { value: 7 },
  uB: { value: [] },
  uPal: { value: Array.from({ length: 10 }, col) },
  uSkin: { value: col() },
  uShade: { value: col() },
  uGlow: { value: col() },
  uTip: { value: col() },
  uRoot: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] },
};
export const BONES = `uniform mat4 uB[${NB}]; mat4 bone(vec3 b){ if (b.z > 1.5) b.z -= 2.; return uB[int(b.x + .5)] * (1. - b.z) + uB[int(b.y + .5)] * b.z; }\n`;
const NOISE = `float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ return vn(p) * .55 + vn(p * 2.1 + 3.7) * .3 + vn(p * 4.3 + 9.1) * .15; }
float h3(vec3 p){ p = fract(p * vec3(.1031, .1130, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float v3n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec2 e = vec2(0, 1); return mix(mix(mix(h3(i), h3(i+e.yxx), f.x), mix(h3(i+e.xyx), h3(i+e.yyx), f.x), f.y), mix(mix(h3(i+e.xxy), h3(i+e.yxy), f.x), mix(h3(i+e.xyy), h3(i+e.yyy), f.x), f.y), f.z); }
float fb3(vec3 p){ return v3n(p) * .55 + v3n(p * 2.1 + 3.7) * .3 + v3n(p * 4.3 + 9.1) * .15; }
float crease(float v, float w){ float d = abs(v - .5), a = fwidth(v) + 1e-4; return (1. - smoothstep(w, w + a * 1.4, d)) * min(1., .2 + 1.2 * w / a); }\n`;
export function carry(mat, lift, frag = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 aT, aB; varying vec3 vP; varying vec3 vT; uniform float uOpen, uLift;\n' +
          BONES,
      )
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(mat3(bone(aB)) * normal);')
      .replace(
        '#include <begin_vertex>',
        `vP = position; vT = aT; vec3 transformed = (bone(aB) * vec4(position, 1.)).xyz; ${lift ? 'transformed += normalize(mat3(bone(aB)) * vec3(0., 1., 0.)) * uOpen * uLift * (aB.z > 1.5 ? -.8 : 1.);' : ''}`,
      );
    s.fragmentShader = s.fragmentShader.replace(
      '#include <common>',
      '#include <common>\nvarying vec3 vP; varying vec3 vT; uniform vec3 uPal[10], uSkin, uShade, uGlow, uTip; uniform vec2 uRoot[3]; uniform float uDeep, uOpen, uT, uSeed;\n' +
        NOISE,
    );
    for (const [k, v] of Object.entries(frag)) s.fragmentShader = s.fragmentShader.replace(k, k + '\n' + v);
  };
  mat.customProgramCacheKey = () => lift + JSON.stringify(frag);
  return mat;
}
// hard surface: paint by slot, a tone per panel, bright worn chamfers, dirt that gathers low
export const HARD = {
  '#include <color_fragment>': `int k = int(vT.x + .5); vec3 c = uPal[k]; float metalK = k == 4 ? .92 : k == 5 ? .95 : k == 3 ? .5 : k == 1 ? .30 : .06, roughK = k == 4 ? .34 : k == 5 ? .26 : k == 6 ? .55 : k == 3 ? .6 : k == 9 ? .28 : .40;
  float gr = vn(vP.xz * 7. + vP.y * 5.) * .6 + vn(vP.xz * 31.) * .4; bool plate = k <= 2 || k == 8;
  if (plate) { c *= .90 + .18 * vT.y; float wear = step(.9, vT.z) * smoothstep(.35, .75, vn(vP.xz * 23. + vP.y * 17.)); c = mix(c, c * 1.35 + .10, step(.9, vT.z) * .30 + wear * .28); c *= mix(1., .62, step(.3, vT.z) * step(vT.z, .5)); roughK += .16 * gr - .07; }
  c *= .90 + .14 * gr; if (k == 9) c = mix(uPal[9], uPal[9] * vec3(.55, .42, .32), smoothstep(.5, 0., vT.z));
  if (k == 7) c = uGlow * 1.0; diffuseColor.rgb = c;`,
  '#include <roughnessmap_fragment>': 'roughnessFactor = roughK;',
  '#include <metalnessmap_fragment>': 'metalnessFactor = metalK;',
  '#include <emissivemap_fragment>':
    'if (k == 7) totalEmissiveRadiance += mix(uGlow, vec3(1.), .18) * (1.25 + .25 * sin(uT * 1.6 + vP.z * 2.));',
};
// skin: smoky resin on the back, clearer and lit from within below, with Specimen's creased-noise veins
export const SKIN = {
  '#include <color_fragment>': `float a = atan(vP.y, vP.x), low = smoothstep(.10, -.30, vP.y); vec3 q = vP * vec3(2.6, 2.6, 2.2) + uSeed + 20.; float w = fb3(q * .8 + 7.);
  float v1 = crease(fb3(q * 1.1 + w * .8), .0055), v2 = crease(fb3(q * 3.0 + w * 1.4 + 30.), .011), mot = v3n(q * 3.), pore = v3n(q * 22.);
  diffuseColor.rgb = mix(uShade, uSkin, clamp(.12 + low * .55 + mot * .26 + pore * .10, 0., 1.)); diffuseColor.rgb = mix(diffuseColor.rgb, uTip, v1 * .22 + v2 * .10); diffuseColor.a = mix(.95, .80, low) * (1. - .55 * uOpen);`,
  '#include <emissivemap_fragment>': `float fr = pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.4); diffuseColor.a = clamp(diffuseColor.a + fr * .3, 0., 1.); float pu = .5 + .5 * sin(vP.z * 5. - uT * 2.); totalEmissiveRadiance += uSkin * (.03 + .06 * low + fr * .16) + uGlow * (v1 * .35 + v2 * .10) * (.12 + .5 * pu * pu * pu) * (.4 + .6 * low);`,
};
// the webs between fin rays: thin film, veins run out from the fin's root
export const WEB = {
  '#include <color_fragment>': `int k = int(vT.x + .5); vec2 r = k == 0 ? uRoot[0] : k == 1 ? uRoot[1] : k == 2 ? uRoot[2] : vec2(0., 1.9); vec2 d = (k == 3 ? vec2(vP.y - .1, vP.z) : k == 4 ? vec2(abs(vP.x) + .4, vP.z) : vec2(abs(vP.x), vP.z)) - r; float an = atan(d.y, d.x), rr = length(d), lr = log(rr + .1);
  float v1 = crease(fb(vec2(an * 2.6 + 20. + .35 * lr + uSeed, lr * .95 + 40.)), .007), v2 = crease(fb(vec2(an * 5.6 + 60. - .5 * lr + uSeed, lr * 2.3 + 10.)), .006), w = fb(vP.xz * 1.6 + 5.), v3 = crease(fb(vP.xz * 5.2 + w * 2. + uSeed), .005);
  float st = pow(.5 + .5 * sin(an * 96. + fb(vP.xz * 1.3) * 5.), 9.) * smoothstep(.35, 1.1, rr); float v = max(v1, max(v2 * .7, max(v3 * .3, st * .34))), edge = step(.9, vT.z); diffuseColor.rgb = mix(uSkin, uTip, clamp(smoothstep(.3, 2.0, rr) * .45 + v * .65, 0., 1.)); diffuseColor.rgb = mix(diffuseColor.rgb, uShade, .25 * (1. - v)); diffuseColor.a = .16 + .10 * smoothstep(.6, 2.4, rr) + v * .6 + edge * .5;`,
  '#include <emissivemap_fragment>': `float fr = pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.); diffuseColor.a = clamp(diffuseColor.a + fr * .35, 0., 1.); float pu = .5 + .5 * sin(rr * 6. - uT * 1.9); totalEmissiveRadiance += uGlow * v * (.10 + .6 * pu * pu * pu) * exp(-rr * .9) + uSkin * (.05 + fr * .12);`,
};
