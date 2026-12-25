/* Drawing: a 3D piece as ink on paper. The piece's own scene is drawn once into a picture that holds, for every pixel, the way the surface
   faces, how far away it is and which part it belongs to. A second pass rules a line wherever one of those jumps: heavy round the outside,
   lighter where one part passes in front of another, fine along a crease. Nothing is traced by hand, so the drawing moves with the model.
   A cut takes away everything in front of a plane and hatches what it went through. */
import * as THREE from '../vendor/three.module.min.js';

const uLine = { value: 0 },
  uCut = { value: new THREE.Vector4(0, 0, 0, 0) },
  uInv = { value: new THREE.Matrix4() },
  uSize = { value: new THREE.Vector2() };
let count = 0;

const HEAD = 'uniform float uLine, uLineId; uniform vec4 uLineCut; uniform mat4 uLineInv; uniform vec2 uLineSize;\n';
/** What a material writes while it is being traced: facing, part and distance. */
const tail = (lit, map) => `
if (uLine > .5) {
  vec4 lq = uLineInv * vec4(gl_FragCoord.xy / uLineSize * 2. - 1., gl_FragCoord.z * 2. - 1., 1.);
  vec3 lp = lq.xyz / lq.w;
  vec3 ln = ${lit ? 'normalize(nonPerturbedNormal)' : 'normalize(cross(dFdx(lp), dFdy(lp)))'};
  if (dot(uLineCut.xyz, uLineCut.xyz) > 0. && dot(lp, uLineCut.xyz) > uLineCut.w) discard;
  if (ln.z < 0.) ln = -ln;
  float part = uLineId;
  ${map ? '#ifdef USE_MAP\n  part += .1 * step(.4, dot(sampledDiffuseColor.rgb, vec3(.33)));\n#endif' : ''}
  if (!gl_FrontFacing && dot(uLineCut.xyz, uLineCut.xyz) > 0.) { part += 4.; ln = vec3(0., 0., 1.); }
  gl_FragColor = vec4(ln.xy, part, -lp.z);
}`;
/** The place where main() ends. */
function endOfMain(s) {
  let i = s.search(/void\s+main\s*\(/);
  i = s.indexOf('{', i);
  for (let d = 0; i < s.length; i++) {
    if (s[i] === '{') d++;
    else if (s[i] === '}' && !--d) return i;
  }
  return -1;
}
function teach(m) {
  if (m.userData.traced) return;
  m.userData.traced = true;
  const lit = !!m.isMeshStandardMaterial,
    was = m.onBeforeCompile,
    key = m.customProgramCacheKey(),
    id = { value: (count++ * 0.618034) % 1 };
  m.onBeforeCompile = function (s, r) {
    was.call(this, s, r);
    Object.assign(s.uniforms, { uLine, uLineId: id, uLineCut: uCut, uLineInv: uInv, uLineSize: uSize });
    const f = s.fragmentShader,
      e = endOfMain(f);
    s.fragmentShader = HEAD + f.slice(0, e) + tail(lit, !m.isShaderMaterial) + f.slice(e);
  };
  m.customProgramCacheKey = () => `${key}|line`;
  m.needsUpdate = true;
}

let G = null;
function tools() {
  if (G) return G;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      t: { value: null },
      px: { value: new THREE.Vector2() },
      ink: { value: new THREE.Vector3(1, 1, 1) },
      w: { value: 1 },
      weight: { value: 1 },
      tone: { value: 1 },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u; uniform sampler2D t; uniform vec2 px; uniform vec3 ink; uniform float w, weight, tone;
      vec4 at(vec2 p){ return texture2D(t, p); }
      vec3 nor(vec4 a){ return vec3(a.xy, sqrt(max(0., 1. - dot(a.xy, a.xy)))); }
      float has(vec4 a){ return step(.0001, a.w); }
      // outline, step, crease for one pixel at one width
      vec3 edges(vec2 p, vec4 c, float r){
        vec3 e = vec3(0.); vec3 n = nor(c);
        for (int i = 0; i < 4; i++) {
          vec2 d = (i == 0 ? vec2(1., 0.) : i == 1 ? vec2(0., 1.) : i == 2 ? vec2(.707, .707) : vec2(.707, -.707)) * px * r;
          vec4 a = at(p + d), b = at(p - d);
          float ha = has(a), hb = has(b), hc = has(c);
          e.x = max(e.x, max(abs(ha - hc), abs(hb - hc)));
          if (ha * hb * hc > 0.) {
            // a flat surface seen at a slant changes evenly, so only a change in the slope counts
            float bend = abs(1. / a.w + 1. / b.w - 2. / c.w) * c.w;
            e.y = max(e.y, smoothstep(.006, .016, bend));
            float turn = 1. - min(dot(n, nor(a)), dot(n, nor(b)));
            e.z = max(e.z, max(smoothstep(.1, .32, turn), .85 * step(.02, max(abs(a.z - c.z), abs(b.z - c.z)))));
          }
        }
        return e;
      }
      float rule(float x, float gap, float wide){ float f = abs(fract(x / gap) - .5) * gap; return 1. - smoothstep(wide * .5, wide * .5 + .7, f); }
      void main(){
        float sum = 0.;
        for (int i = 0; i < 4; i++) {
          vec2 p = u + (vec2(mod(float(i), 2.), floor(float(i) / 2.)) - .5) * .5 * px;
          vec4 c = at(p);
          vec3 thin = edges(p, c, .5 * w * weight), wide = edges(p, c, 1.05 * w * weight);
          float l = max(max(wide.x, wide.y * .95), thin.z * .62);
          if (c.w > 0.) {
            vec3 n = nor(c); vec2 q = gl_FragCoord.xy / w;
            float lit = dot(n, normalize(vec3(-.45, .6, .66)));
            if (c.z > 3.) l = max(l, .8 * rule(q.x + q.y, 7., .8));
            else {
              l = max(l, tone * .3 * rule(q.x - q.y, 4.6, .55) * smoothstep(.34, .1, lit));
              l = max(l, tone * .3 * rule(q.x + q.y, 4.6, .55) * smoothstep(-.02, -.25, lit));
            }
          }
          sum += l;
        }
        float a = sum * .25;
        gl_FragColor = vec4(ink * a, a);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const rt = new THREE.WebGLRenderTarget(4, 4, {
    type: THREE.HalfFloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
  });
  return (G = { mat, scene, rt, eye: new THREE.Camera(), cam: new THREE.PerspectiveCamera(), hidden: [] });
}

/** Floors and skies are the room a piece stands in, not the piece: very large, and either flat or seen from inside. */
function isRoom(o, d) {
  const g = o.geometry;
  if (o.isInstancedMesh || !g.attributes.position) return false;
  if (!g.boundingSphere) g.computeBoundingSphere();
  if (g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < d * 0.9) return false;
  if (!g.boundingBox) g.computeBoundingBox();
  const s = g.boundingBox.getSize(new THREE.Vector3());
  return o.material.side === THREE.BackSide || Math.min(s.x, s.y, s.z) < 0.02 * Math.max(s.x, s.y, s.z);
}
/** The point of the model at x, y in the picture. If nothing is there, the nearest thing that is. */
function under(R, g, x, y, { back, d }) {
  const n = Math.min(121, g.rt.width, g.rt.height),
    { width: w, height: h } = g.rt,
    cx = Math.round(Math.min(w - n, Math.max(0, x * w - n / 2))),
    cy = Math.round(Math.min(h - n, Math.max(0, (1 - y) * h - n / 2))),
    px = new Uint16Array(n * n * 4);
  R.readRenderTargetPixels(g.rt, cx, cy, n, n, px);
  let best = 1e9,
    p = [x * w, (1 - y) * h],
    z = d;
  for (let i = 0; i < n * n; i++) {
    const far = THREE.DataUtils.fromHalfFloat(px[i * 4 + 3]);
    if (!far) continue;
    const q = [cx + (i % n) + 0.5, cy + Math.floor(i / n) + 0.5],
      off = Math.hypot(q[0] - x * w, q[1] - (1 - y) * h);
    if (off < best) [best, p, z] = [off, q, far];
  }
  const v = new THREE.Vector3((p[0] / w) * 2 - 1, (p[1] / h) * 2 - 1, 0.5).applyMatrix4(uInv.value);
  return v.multiplyScalar(-z / v.z).applyMatrix4(back);
}

const at = new THREE.Vector3(),
  fw = new THREE.Vector3();

/**
 * Run a piece's own draw function, but keep only its scene, as lines.
 *   ink     [r, g, b] from 0 to 1
 *   px      device pixels in one page pixel, so lines keep their weight
 *   weight  1 is the normal pen
 *   tone    0 to 1, the hatching in the shade
 *   view    { x, y, size }: a part of the picture, magnified. x and y from 0 to 1, size is the part's width
 *   look    { yaw }: stand level with the piece at this angle, in radians, for a second view
 *   cut     true to cut the piece in half where the camera looks, and hatch the cut
 *   probe   [[x, y], ...]: read which point of the model is under each place in the picture. Slow, so not for every frame
 * Returns { toScreen, points, unit }: a matrix from the model to the picture, the probed points, and how tall the picture is in model units.
 */
export function trace(R, W, H, draw, { ink = [1, 1, 1], px = 1, weight = 1, tone = 1, view, look, cut, probe } = {}) {
  const g = tools(),
    real = R.render,
    auto = R.shadowMap.autoUpdate;
  // twice the pixels keeps fine teeth apart; a very large drawing has enough already
  const k = W * H > 1.6e6 ? 1 : W * H > 6e5 ? 1.5 : 2,
    w = Math.round(W * k),
    h = Math.round(H * k);
  if (g.rt.width !== w || g.rt.height !== h) g.rt.setSize(w, h);
  R.setRenderTarget(g.rt);
  R.setClearColor(0, 0);
  R.clear();
  const info = { toScreen: new THREE.Matrix4(), points: null, unit: 1 };
  R.render = function (scene, cam) {
    if (!cam.isPerspectiveCamera || cam.layers.mask !== 1 || scene.overrideMaterial) return;
    const c = g.cam.copy(cam, false);
    cam.updateMatrixWorld();
    c.matrixAutoUpdate = false;
    c.position.setFromMatrixPosition(cam.matrixWorld);
    c.quaternion.setFromRotationMatrix(cam.matrixWorld);
    cam.getWorldDirection(fw);
    const d = Math.max(0.1, -c.position.dot(fw));
    at.copy(c.position).addScaledVector(fw, d);
    if (look) {
      // stand somewhere else at the same distance, looking at the same point
      c.position.set(Math.sin(look.yaw) * d, 0, Math.cos(look.yaw) * d).add(at);
      c.up.set(0, 1, 0);
      c.updateMatrix(); // lookAt reads the position from here
      c.matrixWorldNeedsUpdate = true;
      c.lookAt(at);
    }
    c.updateMatrix();
    c.matrixWorld.copy(c.matrix);
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    c.aspect = W / H;
    if (view)
      c.setViewOffset(
        1000,
        1000,
        (view.x - view.size / 2) * 1000,
        (view.y - view.size / 2) * 1000,
        view.size * 1000,
        view.size * 1000,
      );
    else c.clearViewOffset();
    c.updateProjectionMatrix();
    info.unit = 2 * d * Math.tan((cam.fov * Math.PI) / 360);
    info.toScreen.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    info.back = c.matrixWorld.clone();
    info.d = d;
    uInv.value.copy(c.projectionMatrixInverse);
    uSize.value.set(w, h);
    // in the camera's own space the plane through the middle is simply a distance
    if (cut) uCut.value.set(0, 0, 1, -d);
    else uCut.value.set(0, 0, 0, 0);
    scene.traverse((o) => {
      const room = o.isMesh && isRoom(o, d);
      if (!o.isMesh && !o.isSprite && !o.isPoints && !o.isLine) return;
      for (const m of [o.material].flat()) {
        if (o.isMesh && !room && !m.transparent && !(m.transmission > 0) && m.depthWrite && m.depthTest) teach(m);
        else if (m.visible) {
          m.visible = false;
          g.hidden.push(m);
        }
      }
    });
    const bg = scene.background,
      ac = R.autoClear,
      rt = R.getRenderTarget();
    scene.background = null;
    R.autoClear = false;
    R.shadowMap.autoUpdate = false;
    uLine.value = 1;
    R.setRenderTarget(g.rt);
    try {
      real.call(R, scene, c);
    } finally {
      uLine.value = 0;
      scene.background = bg;
      R.autoClear = ac;
      R.setRenderTarget(rt);
      for (const m of g.hidden.splice(0)) m.visible = true;
    }
  };
  try {
    draw(R);
  } finally {
    R.render = real;
    R.shadowMap.autoUpdate = auto;
  }
  if (probe) info.points = probe.map(([x, y]) => under(R, g, x, y, info));
  const u = g.mat.uniforms;
  u.t.value = g.rt.texture;
  u.px.value.set(1 / W, 1 / H);
  u.ink.value.set(...ink);
  u.w.value = px;
  u.weight.value = weight;
  u.tone.value = tone;
  R.toneMapping = THREE.NoToneMapping;
  R.autoClear = true;
  R.setRenderTarget(null);
  R.setViewport(0, 0, W, H);
  R.setClearColor(0, 0);
  R.clear();
  R.render(g.scene, g.eye);
  return info;
}
