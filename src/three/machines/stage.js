/* What the four turning machines share once built: a camera on a sphere with named views, and an anti-aliased draw to the
   element's canvas that keeps each material's own tone and colour handling. */
import * as THREE from '../../vendor/three.module.min.js';

export function stage(R, V, el, o) {
  const { scene, cam, views } = o,
    ray = new THREE.Raycaster(),
    at = new THREE.Vector3(),
    want = new THREE.Vector3();
  let rt = null,
    now = null;
  const copy = new THREE.ShaderMaterial({
    uniforms: { t: { value: null } },
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'varying vec2 u; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, u); }',
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), copy),
    flat = new THREE.Scene(),
    eye = new THREE.Camera();
  quad.frustumCulled = false;
  flat.add(quad);
  const view = () => views[el.get('view')] || views.front;
  // distance that shows the whole machine in a box of any shape
  const far = (v) => v.d ?? Math.max(v.h, v.w / Math.max(0.2, cam.aspect)) / (2 * Math.tan((cam.fov * Math.PI) / 360));
  const place = (k) => {
    const v = view();
    cam.aspect = V.W && V.H ? V.W / V.H : 1;
    const d = far(v) * (v.d ? Math.max(1, (o.square || 1) / cam.aspect) : 1);
    want.set(...v.c);
    if (!now) {
      now = { yaw: v.yaw, pitch: v.pitch, d };
      at.copy(want);
    }
    now.yaw += (v.yaw - now.yaw) * k;
    now.pitch += (v.pitch - now.pitch) * k;
    now.d += (d - now.d) * k;
    at.lerp(want, k);
    const y = now.yaw + V.yaw,
      p = now.pitch + V.pit,
      r = now.d * V.zoom,
      c = Math.cos(p);
    cam.position.set(at.x + Math.sin(y) * c * r, at.y + Math.sin(p) * r, at.z + Math.cos(y) * c * r);
    cam.lookAt(at);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  };
  const cast = (p) => {
    ray.setFromCamera(new THREE.Vector2(p.x, p.y), cam);
    return ray;
  };
  return {
    step(dt) {
      o.step(dt);
      place(V.still ? 1 : 1 - Math.exp(-dt * 4.2));
      if (o.look && !V.still) o.look(V.over && V.ptr ? V.ptr : { x: 0, y: 0 });
    },
    draw() {
      place(0);
      if (!rt || rt.width !== V.W || rt.height !== V.H) {
        rt?.dispose();
        rt = new THREE.WebGLRenderTarget(V.W, V.H, { samples: 4 });
        // drawn as the screen would be: tone curve and sRGB applied by each material
        rt.isXRRenderTarget = true;
        rt.texture.colorSpace = THREE.SRGBColorSpace;
        rt.texture.internalFormat = 'RGBA8';
      }
      const studio = !V.clear;
      for (const m of o.ground) m.visible = studio;
      R.toneMapping = THREE.ACESFilmicToneMapping;
      R.toneMappingExposure = o.exposure;
      R.outputColorSpace = THREE.SRGBColorSpace;
      R.setRenderTarget(rt);
      R.setClearColor(studio && o.backdrop ? o.backdrop : 0x000000, studio ? 1 : 0);
      R.clear();
      R.render(scene, cam);
      R.toneMapping = THREE.NoToneMapping;
      R.toneMappingExposure = 1;
      R.outputColorSpace = THREE.LinearSRGBColorSpace;
      copy.uniforms.t.value = rt.texture;
      R.setRenderTarget(null);
      R.setClearColor(0, 0);
      R.clear();
      R.render(flat, eye);
    },
    set: (n) => o.set?.(n),
    press: () => o.press(),
    tap: (p) => {
      const c = cast(p);
      o.tap(c.ray, c);
    },
    advance: (n = 1) => o.advance(n),
    dispose() {
      o.dispose?.();
      rt?.dispose();
      copy.dispose();
      quad.geometry.dispose();
    },
  };
}
