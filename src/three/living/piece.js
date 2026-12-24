/* The living relic as a component: about 690 hinged plates over beams, pistons and muscle, with a heart that drives them. */
import { readDrawing, milled } from './field.js';
import { cut, plates, hollows, wy } from './form.js';
import { build as flesh, joints, HEART } from './flesh.js';
import { U, mat, heart as heartMat, eye, depthPlate, depthBody } from './look.js';
import { embers, Film } from '../view.js';

const SKIN = { armour: [0, 0], clay: [1, 0], relic: [0, 1] },
  MOOD = { rest: [0, 0], rouse: [1, 0], open: [0.3, 1] };
export async function build({ THREE, renderer }, { fine }) {
  const rest = () => new Promise((r) => setTimeout(r, 0)),
    scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(24, 1, 4, 120),
    set = embers(renderer(), scene),
    body = new THREE.Group();
  scene.add(body);
  const F = readDrawing(2, milled(2.4));
  hollows(F);
  await rest();
  const g = plates(F, cut(F, joints(F)), fine > 1 ? 3 : 2.2);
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
  const P = flesh(F),
    add = (geo, m, sh = true, dm = depthBody) => {
      const o = new THREE.Mesh(geo, m);
      o.castShadow = sh;
      o.receiveShadow = true;
      o.frustumCulled = false;
      o.customDepthMaterial = dm;
      body.add(o);
    };
  add(g, mat.plate, true, depthPlate);
  for (const k of ['muscle', 'bone', 'frame', 'steel', 'chrome', 'rotor', 'hose']) add(P[k], mat[k]);
  add(P.eye, eye, false);
  add(P.heart, heartMat, false);
  const lamps = [
    ['#ff5a22', 3.4, 1.7, 0.1],
    ['#ff5a22', 3, 1.7, -1.5],
    ['#ff6a2a', 4.5, 1.6, 1.5],
  ].map(([c, r, f, z]) => {
    const l = new THREE.PointLight(c, 0, r, f);
    l.position.set(0, wy(HEART.y), z);
    body.add(l);
    return l;
  });
  return { THREE, scene, cam, set, lamps };
}
export function live(m, V, el) {
  const { cl, orbit, filmOf } = el._kit,
    { THREE, scene, cam, set, lamps } = m,
    ray = new THREE.Raycaster(),
    nd = new THREE.Vector2(),
    wall = new THREE.Plane(),
    hit = new THREE.Vector3(),
    nrm = new THREE.Vector3(),
    pt = new THREE.Vector3(),
    aim = new THREE.Vector3(0, 0, 12),
    look = new THREE.Vector3(),
    at = new THREE.Vector3(),
    touch = new THREE.Vector4(0, 0, 0, 0),
    shock = new THREE.Vector4(0, 0, 0.3, 99),
    skin = new THREE.Vector2(...SKIN[el.get('skin')]),
    skinTo = new THREE.Vector2();
  let curl = el.get('curl'),
    near = 0,
    breath = 0,
    pulse = 0,
    blink = 0,
    beat = 0;
  const mood0 = MOOD[el.get('mood')] || MOOD.rest;
  let [rouse, open] = mood0;
  /** Where a pointer lands on a wall through the front of the body. */
  const find = (p) => {
    nd.set(p.x, p.y);
    ray.setFromCamera(nd, cam);
    const s = Math.sign(cam.position.z) || 1;
    wall.setFromNormalAndCoplanarPoint(nrm.set(0, 0, s), pt.set(0, 0, 0.5 * s));
    return ray.ray.intersectPlane(wall, hit) && Math.abs(hit.x) < 9 ? hit : null;
  };
  const startle = (x = 0, y = 0) => {
    shock.set(x, y, 0.3, 0);
    blink = 1;
  };
  return {
    limits: { zoom: [0.24, 1.4] },
    press() {
      startle();
    },
    startle,
    tap(p) {
      const h = find(p);
      if (h) startle(h.x, h.y);
    },
    step(dt) {
      const t = V.time,
        k = V.still ? 1 : 1 - Math.exp(-dt * 4),
        slow = V.still ? 1 : 1 - Math.exp(-dt * 2.6),
        c = t % 26,
        m_ = el.get('mood'),
        [r, o] = MOOD[m_ !== 'auto' ? m_ : V.still || c < 9 ? 'rest' : c < 16 ? 'rouse' : c < 23 ? 'open' : 'rest'];
      rouse += (r - rouse) * slow;
      open += (o - open) * slow;
      curl += (el.get('curl') - curl) * k;
      skin.lerp(skinTo.set(...SKIN[el.get('skin')]), k);
      if (!V.still) {
        breath += dt * (1.15 + 1.5 * rouse);
        pulse = (pulse + dt * (0.95 + 0.95 * rouse)) % 1;
      }
      beat = Math.exp(-(((pulse - 0.1) / 0.06) ** 2)) + 0.6 * Math.exp(-(((pulse - 0.34) / 0.07) ** 2));
      shock.w += dt;
      blink *= Math.exp(-dt * 3.2);
      const h = V.over && V.ptr && !V.still ? find(V.ptr) : null;
      near += ((h ? 1 : 0) - near) * k;
      if (h) touch.set(h.x, h.y, 0.9 * Math.sign(cam.position.z), near);
      else touch.w = near;
      aim.lerp(
        h ? look.set(h.x, h.y, 2.6) : look.set(Math.sin(t * 0.5) * 3 + cam.position.x * 0.2, Math.sin(t * 0.37) * 3, 8),
        k,
      );
    },
    draw() {
      const t = V.still ? 0 : V.time,
        asp = V.W / V.H;
      U.uF.value.copy(skin);
      U.uT.value = t;
      U.uBreath.value = 0.5 + 0.5 * Math.sin(breath) + 0.3 * rouse;
      U.uBeat.value = beat;
      U.uCurl.value = curl;
      U.uRouse.value = rouse;
      U.uOpen.value = open;
      U.uTouch.value.copy(touch);
      U.uShock.value.copy(shock);
      U.uBlink.value = Math.min(1, blink * 1.6);
      U.uGaze.value.copy(aim);
      lamps[0].intensity = 3 + 4 * beat;
      lamps[1].intensity = 1.3 + 1.6 * beat;
      lamps[2].intensity = open * (2 + 4 * beat);
      const z = V.zoom,
        d = (Math.max(9.9, (7.7 - 2.2 * curl) / asp) / Math.tan((12 * Math.PI) / 180)) * z;
      at.set(0, -0.35 / z + (z < 1 ? (1 - z) * 0.5 : 0), 0);
      cam.near = Math.max(0.5, d - 12);
      cam.far = d + 14;
      orbit(cam, V, at, -0.3 + V.yaw + el.get('sway') * Math.sin(t * 0.16) * 0.5, cl(0.05 + V.pit, -1.2, 1.2), d);
      set.back.visible = !V.clear;
      set.back.material.uniforms.asp.value = asp;
      filmOf(V, Film).render(scene, cam, { focus: d, aper: 0, ao: 1, time: t, ray: 0, clear: V.clear });
    },
  };
}
