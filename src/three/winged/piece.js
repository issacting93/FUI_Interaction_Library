/* The winged relic as a component: a sculpture grown from a drawing, in four finishes, that folds its wings. */
import { readDrawing } from './field.js';
import { shell, hollows, wy } from './form.js';
import { build as parts, CORE } from './parts.js';
import { U, mat, core as coreMat, glass, depth } from './look.js';
import { night, Film } from '../view.js';

const FIN = { blend: [0, 0, 0], bone: [1, 0, 0], armour: [0, 1, 0], jade: [0, 0, 1] };
export async function build({ THREE, renderer }, { fine }) {
  const rest = () => new Promise((r) => setTimeout(r, 0)),
    scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(24, 1, 4, 120),
    set = night(renderer(), scene),
    body = new THREE.Group();
  scene.add(body);
  const F = readDrawing(2);
  hollows(F);
  await rest();
  const g = shell(F, fine > 1 ? 2.6 : 1.8);
  await rest();
  for (const [k, a] of [
    ['tA', F.A],
    ['tB', F.B],
    ['tC', F.C],
  ]) {
    const t = new THREE.DataTexture(a, F.W, F.H);
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    U[k].value = t;
  }
  const P = parts(F),
    add = (to, geo, m, sh = true) => {
      const o = new THREE.Mesh(geo, m);
      o.castShadow = sh;
      o.receiveShadow = true;
      o.frustumCulled = false;
      o.customDepthMaterial = depth;
      to.add(o);
      return o;
    };
  add(body, g, mat.hide);
  const inner = new THREE.Group();
  body.add(inner);
  for (const k of ['bone', 'steel', 'copper', 'cable']) add(inner, P[k], mat[k]);
  add(body, P.glass, glass, false);
  const heart = new THREE.Group();
  heart.position.set(0, wy(CORE.y), CORE.z);
  heart.add(new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48).scale(...CORE.r), coreMat));
  const cage = P.cage.map((c) => {
    const o = new THREE.Mesh(c, mat.copper);
    heart.add(o);
    return o;
  });
  inner.add(heart);
  const lamp = new THREE.PointLight('#ff7e33', 5, 3.6, 1.7),
    lamp2 = new THREE.PointLight('#ff7e33', 2, 3.6, 1.7);
  lamp.position.set(0, wy(CORE.y), CORE.z);
  lamp2.position.set(0, wy(CORE.y - 30), -1.55);
  body.add(lamp, lamp2);
  U.uLive.value = 1;
  return { THREE, scene, cam, set, body, inner, cage, lamp, lamp2 };
}
export function live(m, V, el) {
  const { cl, orbit, filmOf } = el._kit,
    { THREE, scene, cam, set, body, inner, cage, lamp, lamp2 } = m,
    fin = new THREE.Vector3(...FIN[el.get('finish')]),
    want = new THREE.Vector3(),
    at = new THREE.Vector3();
  let fold = el.get('fold'),
    thick = el.get('relief');
  const names = Object.keys(FIN),
    press = () => {
      el.finish = names[(names.indexOf(el.get('finish')) + 1) % names.length];
    };
  return {
    limits: { zoom: [0.22, 1.4] },
    press,
    tap: press,
    step(dt) {
      const k = V.still ? 1 : 1 - Math.exp(-dt * 5);
      fold += (el.get('fold') - fold) * k;
      thick += (el.get('relief') - thick) * k;
      fin.lerp(want.set(...FIN[el.get('finish')]), k);
    },
    draw() {
      const t = V.still ? 0 : V.time,
        asp = V.W / V.H,
        beat = 0.8 + 0.2 * Math.sin(t * 1.6);
      U.uF.value.copy(fin);
      U.uFold.value = fold;
      U.uT.value = t;
      body.scale.z = Math.max(thick, 0.02);
      inner.visible = thick > 0.06;
      body.position.y = Math.sin(t * 0.7) * 0.05;
      lamp.intensity = 5 * beat * thick;
      lamp2.intensity = 2 * beat * thick;
      cage.forEach((c, i) => c.rotation.set(t * 0.11 * (i + 1), t * 0.17 * (i % 2 ? -1 : 1), 0));
      const z = V.zoom,
        d = (Math.max(9.9, (7.6 - 2.3 * fold) / asp) / Math.tan((12 * Math.PI) / 180)) * z;
      at.set(0, -0.35 / z, 0);
      cam.near = Math.max(0.5, d - 12);
      cam.far = d + 14;
      orbit(cam, V, at, -0.5 + V.yaw + el.get('sway') * Math.sin(t * 0.16) * 0.62, cl(0.06 + V.pit, -1.2, 1.2), d);
      set.back.visible = !V.clear;
      set.back.material.uniforms.asp.value = asp;
      filmOf(V, Film).render(scene, cam, { focus: d, aper: 0, ao: 1, time: t, ray: 0, clear: V.clear });
    },
  };
}
