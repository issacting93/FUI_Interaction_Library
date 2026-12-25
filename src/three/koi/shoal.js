/* The shoal: six other Forge species, drawn only as light. Each outline is a set of thick lines; the fish steer by a few simple rules. */
import * as THREE from '../../vendor/three.module.min.js';
import { SPECIES } from './shoal-data.js';
import { S } from './flesh.js';
import { TANK } from './water.js';
const { R, H } = TANK,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export class Shoal {
  constructor(per) {
    this.group = new THREE.Group();
    this.fish = [];
    this.res = { value: new THREE.Vector2(1, 1) };
    this.sets = [];
    let sd = 5;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (const [name, lines] of Object.entries(SPECIES)) {
      const a = [],
        b = [],
        c = [],
        ix = [];
      for (const l of lines)
        for (let i = 0; i + 3 < l.length; i += 2) {
          const n = a.length / 3;
          for (const [e, s] of [
            [0, -1],
            [0, 1],
            [1, 1],
            [1, -1],
          ]) {
            a.push(l[i] / 1000, l[i + 1] / 1000, 0);
            b.push(l[i + 2] / 1000, l[i + 3] / 1000, 0);
            c.push(e, s);
          }
          ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
        }
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
      g.setAttribute('b', new THREE.Float32BufferAttribute(b, 3));
      g.setAttribute('c', new THREE.Float32BufferAttribute(c, 2));
      g.setIndex(ix);
      const m = new THREE.InstancedBufferAttribute(new Float32Array(per * 16), 16),
        k = new THREE.InstancedBufferAttribute(new Float32Array(per * 2), 2);
      m.setUsage(THREE.DynamicDrawUsage);
      k.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('iM', m);
      g.setAttribute('iK', k);
      g.instanceCount = per;
      const mesh = new THREE.Mesh(
        g,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: 2,
          blending: THREE.AdditiveBlending,
          uniforms: { ...S, res: this.res },
          vertexShader: `attribute vec3 b; attribute vec2 c, iK; attribute mat4 iM; uniform vec2 res; uniform float uTime; varying vec3 q; varying float s, w; vec3 flex(vec3 p){ float x = abs(p.x), t = uTime * (2.2 + iK.y * 1.6) + iK.x * 20.; p.z += sin(t - x * 5.) * pow(x, 1.2) * .75; p.x += sin(t * .9 + p.y * 7.) * .05 * smoothstep(.2, -.5, p.y); return p; }
          void main(){ vec4 A = projectionMatrix * viewMatrix * iM * vec4(flex(position), 1.), B = projectionMatrix * viewMatrix * iM * vec4(flex(b), 1.); vec2 d = normalize((B.xy / B.w - A.xy / A.w) * res + 1e-5), n = vec2(-d.y, d.x); vec4 P = c.x < .5 ? A : B; w = res.y / 900. * .75 + .45; P.xy += (n * c.y + d * (c.x * 2. - 1.) * .5) * w * 2. / res * P.w; q = mix(position, b, c.x); s = c.y; w = iK.y; gl_Position = P; }`,
          fragmentShader:
            'varying vec3 q; varying float s, w; uniform vec3 uAmber; uniform float uTime; void main(){ float a = smoothstep(1., .25, abs(s)); a *= .55 + .45 * sin(q.y * 14. - uTime * 5. + w * 9.); a *= step(.03, fract(q.y * 3. + uTime * .4)); gl_FragColor = vec4(mix(uAmber, vec3(1., .60, .26), .4) * a * .95, 1.); }',
        }),
      );
      mesh.frustumCulled = false;
      mesh.renderOrder = 5;
      this.group.add(mesh);
      this.sets.push({ m, k });
      for (let i = 0; i < per; i++) {
        const an = rnd() * 6.283,
          r = 2 + rnd() * 1.4,
          dir = V(-Math.sin(an), (rnd() - 0.5) * 0.3, Math.cos(an));
        this.fish.push({
          set: this.sets.length - 1,
          i,
          p: V(Math.cos(an) * r, (rnd() * 2 - 1) * (H - 0.7), Math.sin(an) * r),
          v: dir.multiplyScalar(0.4),
          size: (0.5 + rnd() * 0.34) * (name.includes('koi') || name === 'serpent' ? 1.35 : 1),
          k: rnd(),
          up: V(0, 1, 0),
        });
      }
    }
  }
  step(dt, axes, scare, lure) {
    const f = V(),
      X = V(),
      Y = V(),
      Z = V(),
      M = new THREE.Matrix4(),
      d = V();
    for (const a of this.fish) {
      f.set(-a.p.z, 0, a.p.x).normalize().multiplyScalar(0.22);
      f.y += Math.sin(S.uTime.value * 0.3 + a.k * 30) * 0.16;
      const r = Math.hypot(a.p.x, a.p.z);
      if (r > R - 1.0) {
        const q = (r - R + 1.0) * 2.6;
        f.x -= (a.p.x / r) * q;
        f.z -= (a.p.z / r) * q;
      }
      if (Math.abs(a.p.y) > H - 0.9) f.y -= Math.sign(a.p.y) * (Math.abs(a.p.y) - H + 0.9) * 3;
      // keep off the koi: one line from nose to tail, one from fin tip to fin tip
      for (const axis of axes) {
        const t = Math.max(0, Math.min(1, d.copy(a.p).sub(axis.a).dot(axis.d) / axis.d.lengthSq()));
        d.copy(a.p).sub(axis.a).addScaledVector(axis.d, -t);
        const l = d.length() || 1;
        if (l < axis.r) f.addScaledVector(d, ((axis.r - l) * 3) / l);
        if (scare > 0.01) f.addScaledVector(d, (scare * 2.5) / (l * l + 0.3));
      }
      d.copy(lure).sub(a.p);
      const u = d.length();
      if (u > 1.3 && u < 3 && a.k > 0.8) f.addScaledVector(d, 0.1 / u);
      for (const b of this.fish)
        if (b !== a) {
          d.copy(a.p).sub(b.p);
          const q = d.lengthSq();
          if (q < 1.6) f.addScaledVector(d, 0.55 * (1.6 - q));
        }
      a.v.addScaledVector(f, dt);
      const sp = a.v.length(),
        max = 0.42 + scare * 2.4;
      if (sp > max) a.v.multiplyScalar(1 - Math.min(1, dt * 4) * (1 - max / sp));
      if (sp < 0.2) a.v.multiplyScalar(1.03);
      a.p.addScaledVector(a.v, dt);
      const rr = Math.hypot(a.p.x, a.p.z),
        m = R - 0.35;
      if (rr > m) {
        a.p.x *= m / rr;
        a.p.z *= m / rr;
      }
      a.p.y = Math.max(-H + 0.45, Math.min(H - 0.45, a.p.y));
      Y.copy(a.v).normalize();
      a.up.lerp(Y, Math.min(1, dt * 3)).normalize();
      Y.copy(a.up);
      Z.set(a.p.x, 0, a.p.z).normalize();
      X.crossVectors(Y, Z).normalize();
      Z.crossVectors(X, Y);
      M.makeBasis(X.multiplyScalar(a.size), Y.multiplyScalar(a.size), Z.multiplyScalar(a.size)).setPosition(a.p);
      const s = this.sets[a.set];
      M.toArray(s.m.array, a.i * 16);
      s.k.setXY(a.i, a.k, Math.min(1, a.v.length() * 0.5));
    }
    for (const s of this.sets) {
      s.m.needsUpdate = true;
      s.k.needsUpdate = true;
    }
  }
}
