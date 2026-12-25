/* Finishes: the same model in another material. `suit` teaches every solid material in a model to be white ceramic or black carbon as
   well as itself; `wear` picks which one the next draw uses. A material's part (shell, frame, steel, gilt and so on) is read from its own colour
   and metalness, so a new piece needs no list. Lights and accents stay ember in the scene, and the last pass recolours them. */
import * as THREE from '../vendor/three.module.min.js';

export const FINISHES = ['ceramic', 'carbon'];
/** The light each finish brings, in sRGB from 0 to 1. */
export const LIGHT = { ceramic: [0.42, 1, 0.3], carbon: [0.7, 1, 0.12] };
const HOT = '#ff6414';
// each part: colour, roughness, metalness, lacquer, and its surface: 0 plain, 1 hexagon weave, 2 carbon twill, 3 weave with panel seams
const LOOKS = {
  ceramic: {
    shell: ['#d3d9dc', 0.27, 0, 0.9, 3],
    plate: ['#d3d9dc', 0.27, 0, 0.9, 1],
    frame: ['#15181b', 0.42, 0.35, 0.5, 2],
    metal: ['#4a5056', 0.36, 0.9, 0, 0],
    steel: ['#c4cacf', 0.2, 1, 0, 0],
    gilt: ['#d2bd96', 0.24, 1, 0, 0],
    soft: ['#0c0d0f', 0.5, 0, 0.3, 0],
    fibre: ['#1d2024', 0.36, 0.2, 0.6, 2],
    accent: [HOT, 0.32, 0, 0.6, 0],
  },
  carbon: {
    shell: ['#363f45', 0.36, 0.2, 0.5, 3],
    plate: ['#363f45', 0.36, 0.2, 0.5, 1],
    frame: ['#15191c', 0.46, 0.35, 0.3, 2],
    metal: ['#4a535a', 0.36, 0.9, 0, 0],
    steel: ['#98a3aa', 0.24, 1, 0, 0],
    gilt: [HOT, 0.38, 0, 0.5, 0],
    soft: ['#070809', 0.55, 0, 0.3, 0],
    fibre: [HOT, 0.42, 0, 0.5, 0],
    accent: [HOT, 0.34, 0, 0.6, 0],
  },
};
// the turning machines colour one material by slot: main second accent under frame brass rubber glow pale tooth cast
const SLOTS = ['plate', 'frame', 'accent', 'soft', 'metal', 'gilt', 'soft', 'accent', 'steel', 'steel', 'frame'];

const uFin = { value: 0 };
export const FIN = uFin;
/** Choose the finish for the next draw. Any name that is not in the list is the model as it was made. */
export const wear = (name) => (uFin.value = FINISHES.indexOf(name) + 1);

const hsl = {};
function partOf(m) {
  if (m.userData.part) return m.userData.part;
  const { h, s, l } = m.color.getHSL(hsl, THREE.SRGBColorSpace),
    red = h < 0.1 || h > 0.94;
  if (m.map) return m.emissiveMap ? null : 'plate';
  if (l > 0.98) return null; // it paints itself
  if (m.metalness > 0.5) return s > 0.25 ? 'gilt' : l > 0.72 ? 'steel' : 'metal';
  if (s > 0.4 && red) return l > 0.38 ? 'accent' : l > 0.2 ? 'fibre' : null; // darker than that is a lamp
  return l > 0.5 ? 'shell' : l > 0.24 ? 'metal' : 'soft';
}
const row = (part, tint) =>
  FINISHES.map((f) => {
    const [c, ...n] = LOOKS[f][part];
    return { c: new THREE.Color(tint && c === HOT ? tint : c), n: new THREE.Vector4(...n) };
  });

const SURFACE = `
vec2 finUV(vec3 p,vec3 n){n=abs(n);return n.z>n.x&&n.z>n.y?p.xy:n.y>n.x?p.xz:p.zy;}
float finHex(vec2 p){const vec2 s=vec2(1.,1.7320508);vec2 a=mod(p,s)-s*.5,b=mod(p-s*.5,s)-s*.5,g=abs(dot(a,a)<dot(b,b)?a:b);return max(g.x*.5+g.y*.8660254,g.x)*2.;}
float finLine(float x,float w,float f){return (1.-smoothstep(w,w+f,abs(fract(x)-.5)))*min(1.,3.*w/(f+w));}
/** How much light the surface keeps here, and how rough it is on top of the material. */
vec2 finSkin(float kind,vec3 p,vec3 n){
 if(kind<.5)return vec2(1.,0.);
 vec2 q=finUV(p,n);float fw=length(fwidth(q));
 if(kind>1.5&&kind<2.5){vec2 t=q*26.;float up=mod(floor(t.x)+floor(t.y),4.)<2.?1.:0.,see=1.-smoothstep(.2,.7,fw*26.);return vec2(1.+(up-.5)*.5*see,(.5-up)*.22*see);}
 float see=1.-smoothstep(.12,.45,fw*30.),cell=smoothstep(.8,.97,finHex(q*30.));vec2 o=vec2(1.-.17*cell*see,.16*cell*see);
 if(kind>2.5){float l=max(finLine(p.y*.62+.21,.0042,fwidth(p.y)*.9),finLine(p.x*.5,.0036,fwidth(p.x)*.8)*step(.35,abs(n.z)));o.x*=1.-.72*l;o.y+=.3*l;}
 return o;}`;

/** Teach one material the finishes. With slots its part is read per pixel, from the slot in aT.x. */
export function dressed(m, slots, tint) {
  if (m.userData.finish) return m;
  const parts = slots ? slots : [partOf(m)];
  if (!parts[0]) return m;
  m.userData.finish = true;
  const rows = parts.map((p) => row(p, tint)),
    n = rows.length,
    list = (k) => FINISHES.flatMap((_, f) => rows.map((r) => r[f][k])),
    was = m.onBeforeCompile,
    key = m.customProgramCacheKey();
  const uniforms = { uFin, uFinC: { value: list('c') }, uFinN: { value: list('n') } };
  m.onBeforeCompile = function (s, r) {
    was.call(this, s, r);
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace(
      'void main() {',
      'varying vec3 vFinP, vFinN;\nvoid main() { vFinP = position; vFinN = normal;',
    );
    s.fragmentShader = s.fragmentShader
      .replace(
        'void main() {',
        `varying vec3 vFinP, vFinN; uniform float uFin; uniform vec3 uFinC[${n * 2}]; uniform vec4 uFinN[${n * 2}];${SURFACE}\nvoid main() {`,
      )
      .replace(
        '#include <lights_physical_fragment>',
        `vec4 finN = vec4(0.);
if (uFin > .5) {
  int fi = (uFin > 1.5 ? ${n} : 0)${slots ? ' + int(vT.x + .5)' : ''}; finN = uFinN[fi]; vec2 fs = finSkin(finN.w, vFinP, vFinN);
  diffuseColor.rgb = uFinC[fi] * fs.x; roughnessFactor = clamp(finN.x + fs.y, .05, 1.); metalnessFactor = finN.y;
  ${slots ? 'diffuseColor.rgb *= mix(1., uFin > 1.5 ? 2.2 : 1.12, step(.9, vT.z)) * mix(1., .6, step(.3, vT.z) * step(vT.z, .5));' : ''}
#ifdef USE_MAP
  // printed parts: black on white, or lit on black
  float ink = 1. - smoothstep(.12, .5, dot(sampledDiffuseColor.rgb, vec3(.3, .6, .1)));
  if (uFin < 1.5) diffuseColor.rgb *= 1. - .95 * ink; else totalEmissiveRadiance += vec3(1., .13, .01) * ink * .8;
#endif
  // black on a dark page still needs an outline
  if (uFin > 1.5) totalEmissiveRadiance += vec3(.45, .56, .62) * .36 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);
}
#include <lights_physical_fragment>
if (uFin > .5) {
#ifdef USE_CLEARCOAT
  material.clearcoat = finN.z;
#endif
#ifdef USE_SHEEN
  material.sheenColor = vec3(0.);
#endif
}`,
      );
  };
  m.customProgramCacheKey = () => `${key}|fin${n}`;
  m.needsUpdate = true;
  return m;
}
/** Teach a whole model. `slots` changes parts of the slot list; `tint` is the accent for a piece whose lights are not ember. */
export function suit(root, { slots = {}, tint, skip } = {}) {
  const list = SLOTS.map((p, i) => slots[i] || p),
    see = (m, g) => {
      if (!m?.isMeshStandardMaterial || m.transparent || skip?.(m)) return;
      dressed(m, g?.attributes.aT ? list : null, tint);
    };
  root.traverse((o) => {
    if (o.isMesh) for (const m of [o.material].flat()) see(m, o.geometry);
  });
}
