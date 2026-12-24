/* The memory gimbal, taken from its own page and built as one part that can sit inside another scene. */
import * as THREE from '../../vendor/three.module.min.js';
export function buildGimbal(R, scene, onHead) {
  const T = THREE,
    PI = Math.PI,
    TAU = PI * 2,
    D = PI / 180;
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
    lerp = (a, b, t) => a + (b - a) * t,
    ss = (a, b, x) => {
      x = cl((x - a) / (b - a));
      return x * x * (3 - 2 * x);
    };
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

  const holder = new T.Group();
  scene.add(holder);
  {
    // softbox studio, baked to an environment map
    const s = new T.Scene();
    s.background = new T.Color(0.3, 0.293, 0.283);
    const box = (w, h, x, y, z, c, i) => {
      const m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
    box(9, 5, 1, 9, 3, '#ffffff', 7);
    box(3, 10, 10, 2, 2, '#eef3ff', 5);
    box(2.2, 9, -9, 1, 4, '#ffd9b8', 5.5);
    box(7, 2, -3, -8, 5, '#ffb98a', 2.4);
    box(1, 8, -4, 3, 10, '#ffffff', 4);
    box(8, 1, 3, -2, -10, '#ffffff', 4);
    box(5, 3, 5, 5, 9, '#ffffff', 1.6);
    const p = new T.PMREMGenerator(R);
    scene.environment = p.fromScene(s, 0.02).texture;
  }
  const key = new T.DirectionalLight('#fff6ea', 2.1);
  key.position.set(3, 5, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 2, far: 20 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.008;
  const memLight = new T.PointLight('#fff', 0, 6, 1.6);
  scene.add(key, memLight);
  /* ---------- geometry kit ---------- */
  // revolve a closed (r,z) outline about z; crisp at corners, smooth on curves
  function rev(P, seg = 64, a0 = 0, a1 = TAU) {
    let A = 0;
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length];
      A += p[0] * q[1] - q[0] * p[1];
    });
    if (A < 0) P = P.slice().reverse();
    const n = P.length,
      E = P.map((p, i) => {
        const q = P[(i + 1) % n],
          x = q[1] - p[1],
          y = p[0] - q[0],
          l = Math.hypot(x, y) || 1;
        return [x / l, y / l];
      });
    const blend = (a, b) => {
      if (a[0] * b[0] + a[1] * b[1] < 0.82) return a;
      const x = a[0] + b[0],
        y = a[1] + b[1],
        l = Math.hypot(x, y);
      return [x / l, y / l];
    };
    const pos = [],
      nor = [],
      uv = [];
    const put = (p, m, t) => {
      const c = Math.cos(t),
        s = Math.sin(t);
      pos.push(p[0] * c, p[0] * s, p[1]);
      nor.push(m[0] * c, m[0] * s, m[1]);
      uv.push((t / TAU) * 8, p[1]);
    };
    for (let i = 0; i < n; i++) {
      const p = P[i],
        q = P[(i + 1) % n];
      if (p[0] < 1e-6 && q[0] < 1e-6) continue;
      const m0 = blend(E[i], E[(i + n - 1) % n]),
        m1 = blend(E[i], E[(i + 1) % n]);
      for (let k = 0; k < seg; k++) {
        const t = lerp(a0, a1, k / seg),
          u = lerp(a0, a1, (k + 1) / seg);
        if (p[0] > 1e-6) {
          put(p, m0, t);
          put(p, m0, u);
          put(q, m1, u);
        }
        if (q[0] > 1e-6) {
          put(p, m0, t);
          put(q, m1, u);
          put(q, m1, t);
        }
      }
    }
    if (a1 - a0 < TAU - 1e-4) {
      const tri = T.ShapeUtils.triangulateShape(
        P.map((p) => new T.Vector2(...p)),
        [],
      );
      for (const [t, s] of [
        [a0, 1],
        [a1, -1],
      ])
        for (const f of tri) {
          for (const j of s > 0 ? f : [f[2], f[1], f[0]]) {
            const p = P[j];
            pos.push(p[0] * Math.cos(t), p[0] * Math.sin(t), p[1]);
            nor.push(s * Math.sin(t), -s * Math.cos(t), 0);
            uv.push(0, 0);
          }
        }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    return g;
  }
  const tube = (ri, ro, z0, z1, c = 0.012, seg = 64, a0, a1) =>
    rev(
      [
        ...(ri > 0
          ? [
              [ri, z0 + c],
              [ri, z1 - c],
              [ri + c, z1],
            ]
          : [
              [0, z0],
              [0, z1],
            ]),
        [ro - c, z1],
        [ro, z1 - c],
        [ro, z0 + c],
        [ro - c, z0],
        ...(ri > 0 ? [[ri + c, z0]] : []),
      ],
      seg,
      a0,
      a1,
    );
  const cyl = (r, z0, z1, c = 0.01, seg = 28) => tube(0, r, z0, z1, c, seg);
  const ext = (shape, z0, z1, b = 0.012, cs = 6) => {
    const g = new T.ExtrudeGeometry(shape, {
      depth: z1 - z0 - 2 * b,
      bevelEnabled: b > 0,
      bevelSize: b,
      bevelThickness: b,
      bevelOffset: -b,
      bevelSegments: 1,
      curveSegments: cs,
    });
    g.translate(0, 0, z0 + b);
    return g;
  };
  const rbox = (w, h, z0, z1, r = 0.04, b = 0.012) => {
    const s = new T.Shape(),
      x = w / 2,
      y = h / 2;
    s.moveTo(-x + r, -y);
    s.lineTo(x - r, -y);
    s.lineTo(x, -y + r);
    s.lineTo(x, y - r);
    s.lineTo(x - r, y);
    s.lineTo(-x + r, y);
    s.lineTo(-x, y - r);
    s.lineTo(-x, -y + r);
    s.closePath();
    return ext(s, z0, z1, b);
  };
  const pol = (r, a) => new T.Vector2(r * Math.cos(a), r * Math.sin(a));
  function arcSlot(r, w, a0, a1, n = 18) {
    const p = new T.Path(),
      pts = [];
    for (let i = 0; i <= n; i++) pts.push(pol(r + w, lerp(a0, a1, i / n)));
    for (let i = 1; i < 6; i++) {
      const c = pol(r, a1),
        t = a1 + (i / 6) * PI;
      pts.push(new T.Vector2(c.x + w * Math.cos(t), c.y + w * Math.sin(t)));
    }
    for (let i = n; i >= 0; i--) pts.push(pol(r - w, lerp(a0, a1, i / n)));
    for (let i = 1; i < 6; i++) {
      const c = pol(r, a0),
        t = a0 + PI + (i / 6) * PI;
      pts.push(new T.Vector2(c.x + w * Math.cos(t), c.y + w * Math.sin(t)));
    }
    p.setFromPoints(pts);
    return p;
  }
  // toothed outline: tooth centred on angle 0
  function teeth(N, root, tip, a0 = 0, k = N) {
    const o = [],
      p = TAU / N;
    for (let i = 0; i < k; i++) {
      const c = a0 + i * p;
      for (const [f, r] of [
        [-0.5, root],
        [-0.29, root],
        [-0.13, tip],
        [0.13, tip],
        [0.29, root],
      ])
        o.push(pol(r, c + f * p));
    }
    return o;
  }
  const gearOut = (N, root, tip, bore, z0, z1) => {
    const s = new T.Shape(teeth(N, root, tip));
    const h = new T.Path();
    h.absarc(0, 0, bore, 0, TAU, true);
    s.holes.push(h);
    return ext(s, z0, z1, 0, 12);
  };
  const gearIn = (N, root, tip, ro, z0, z1) => {
    const s = new T.Shape();
    s.absarc(0, 0, ro, 0, TAU);
    const h = new T.Path(teeth(N, root, tip).reverse());
    s.holes.push(h);
    return ext(s, z0, z1, 0, 96);
  };
  const rack = (N, root, tip, back, a0, k, z0, z1) => {
    const p = TAU / N,
      o = teeth(N, root, tip, a0, k);
    for (let i = k; i >= 0; i -= 2) o.push(pol(back, a0 + (i - 0.5) * p));
    return ext(new T.Shape(o), z0, z1, 0);
  };

  /* ---------- materials ---------- */
  const M = {},
    std = (n, c, m, r, o = {}) => (M[n] = new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r, ...o }));
  std('dark', '#5b5d61', 0.88, 0.4);
  std('gun', '#a2a3a6', 1, 0.3);
  std('silver', '#d2cfc9', 1, 0.24);
  std('black', '#1b1b1e', 0.55, 0.36);
  std('brass', '#b8936c', 1, 0.27);
  std('red', '#c4141a', 0.15, 0.36);
  std('void', '#050506', 0, 0.9);
  std('mirror', '#e6e6ea', 1, 0.05);
  {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#888';
    x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      x.fillStyle = rnd() > 0.5 ? '#ddd' : '#333';
      x.beginPath();
      x.arc(rnd() * 128, rnd() * 128, 1 + rnd() * 2.6, 0, 7);
      x.fill();
    }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(3, 3);
    std('leather', '#222225', 0.1, 0.6, { bumpMap: t, bumpScale: 1.4 });
  }
  const fres = (m, lo, hi, pw = 2.2) => {
    m.transparent = true;
    m.depthWrite = false;
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),${pw.toFixed(1)});diffuseColor.a=clamp(mix(${lo.toFixed(2)},${hi.toFixed(2)},fr)+dot(outgoingLight,vec3(.22)),0.,.95);\n#include <opaque_fragment>`,
      );
    };
    return m;
  };
  M.glass = fres(new T.MeshStandardMaterial({ color: '#1c1d1e', metalness: 0, roughness: 0.03 }), 0.03, 0.42, 2.6);
  M.nylon = fres(new T.MeshStandardMaterial({ color: '#cfc8b6', metalness: 0, roughness: 0.25 }), 0.22, 0.6);
  M.film = fres(new T.MeshStandardMaterial({ color: '#6b3a1c', metalness: 0.2, roughness: 0.18, side: 2 }), 0.55, 0.85);
  M.coat = fres(
    new T.MeshPhysicalMaterial({
      color: '#1a0f1c',
      metalness: 0.1,
      roughness: 0.03,
      iridescence: 1,
      iridescenceIOR: 1.9,
      iridescenceThicknessRange: [260, 260],
      specularIntensity: 1,
    }),
    0.1,
    0.6,
    1.6,
  );
  const seeThrough = new Set(['glass', 'nylon', 'film', 'coat']);
  const envBase = 1;

  /* rigid bodies: everything that moves together, merged by material */
  const bodies = [],
    V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
    mtx = (p = [0, 0, 0], r = [0, 0, 0], s = 1) =>
      new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r, 'ZYX')), V(s, s, s));
  class Body {
    constructor(parent, ex = 0) {
      this.g = new T.Group();
      this.ex = ex;
      this.b = {};
      this.base = 0;
      parent.add(this.g);
      bodies.push(this);
    }
    add(m, g, p, r, s) {
      g = g.index ? g.toNonIndexed() : g;
      g.applyMatrix4(mtx(p, r, s));
      (this.b[m] ??= []).push(g);
      return this;
    }
    // place a z-aligned part so that it points outward along angle a
    rad(m, g, a, z = 0, rr = 0) {
      g = g.index ? g.toNonIndexed() : g;
      g.applyMatrix4(new T.Matrix4().makeRotationY(PI / 2));
      return this.add(m, g, [rr * Math.cos(a), rr * Math.sin(a), z], [0, 0, a]);
    }
    screw(x, y, z, r = 0.045, m = 'silver') {
      this.add(m, tube(r * 0.5, r, z - 0.01, z + r * 0.55, r * 0.18, 14), [x, y, 0]);
      this.add('void', cyl(r * 0.5, z - 0.01, z + r * 0.2, 0.001, 6), [x, y, 0]);
      return this;
    }
    bake() {
      this.meshes = [];
      for (const m in this.b) {
        const L = this.b[m],
          n = L.reduce((s, g) => s + g.attributes.position.count, 0),
          g = new T.BufferGeometry();
        for (const [k, z] of [
          ['position', 3],
          ['normal', 3],
          ['uv', 2],
        ]) {
          const a = new Float32Array(n * z);
          let o = 0;
          for (const q of L) {
            a.set(q.attributes[k].array, o);
            o += q.attributes[k].array.length;
          }
          g.setAttribute(k, new T.BufferAttribute(a, z));
        }
        const h = new T.Mesh(g, M[m]);
        h.castShadow = !seeThrough.has(m);
        h.receiveShadow = true;
        if (m == 'coat') h.renderOrder = 6;
        if (m == 'glass') h.renderOrder = 7;
        h.userData.m = m;
        this.g.add(h);
        this.meshes.push(h);
      }
      this.b = null;
    }
  }

  /* canvas engraving */
  function decal(w, h, draw, px = 256) {
    const c = document.createElement('canvas');
    c.width = px;
    c.height = Math.round((px * h) / w);
    const x = c.getContext('2d');
    draw(x, c.width, c.height);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshStandardMaterial({
        map: t,
        transparent: true,
        roughness: 0.5,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    m.receiveShadow = true;
    m.userData.lit = m.material;
    m.userData.ink = new T.MeshBasicMaterial({
      map: t,
      transparent: true,
      color: '#d9d6d0',
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    decals.push(m);
    return m;
  }
  const decals = [],
    F = '"Barlow Semi Condensed","Arial Narrow",Arial,sans-serif';
  const word = (t, w, h, col = '#ece8df') =>
    decal(w, h, (x, W, H) => {
      x.fillStyle = col;
      x.font = `600 ${H * 0.8}px ${F}`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(t, W / 2, H / 2);
    });

  /* ---------- the machine ---------- */
  const root = new T.Group();
  holder.add(root);
  const HR = 3,
    A0 = 90 * D,
    N6 = [0, 1, 2, 3, 4, 5];

  /* outer indexing ring */
  const ring = new Body(root, 0.9);
  ring.add(
    'gun',
    rev(
      [
        [2.86, -0.1],
        [2.86, 0.07],
        [2.9, 0.1],
        [2.95, 0.1],
        [2.95, 0.05],
        [3.05, 0.05],
        [3.05, 0.1],
        [3.1, 0.1],
        [3.14, 0.07],
        [3.14, -0.1],
        [3.1, -0.13],
        [2.9, -0.13],
      ],
      192,
    ),
  );
  ring.add('black', tube(2.952, 3.048, 0.03, 0.062, 0.002, 192));
  ring.add('dark', gearOut(240, 3.13, 3.165, 3.08, -0.085, -0.02));
  for (let i = 0; i < 48; i++) {
    const a = i * 7.5 * D + 3.75 * D;
    if (Math.abs(((a / D + 30) % 60) - 0) < 11 || (a / D + 30) % 60 > 49) continue;
    const p = pol(3.075, a);
    if (i % 2) ring.screw(p.x, p.y, 0.1, 0.022, 'silver');
  }
  for (const i of N6)
    for (const s of [-1, 1])
      ring.add(
        'void',
        tube(
          2.985,
          3.015,
          0.055,
          0.066,
          0.002,
          20,
          (i * 60 + (s < 0 ? 14 : 38)) * D + 0 * D,
          (i * 60 + (s < 0 ? 22 : 46)) * D,
        ),
      );

  /* six heads */
  const dialTex = (blank, red) =>
    decal(
      0.72,
      0.72,
      (x, W) => {
        const c = W / 2;
        x.translate(c, c);
        x.fillStyle = '#121214';
        x.beginPath();
        x.arc(0, 0, c, 0, 7);
        x.fill();
        if (red) {
          x.strokeStyle = '#c4141a';
          x.lineWidth = 9;
          x.beginPath();
          x.arc(0, 0, c - 6, 0, 7);
          x.stroke();
        }
        x.strokeStyle = '#e9e5dc';
        for (let i = 0; i < 72; i++) {
          const L = i % 6 == 0;
          x.lineWidth = L ? 3.4 : 2;
          x.beginPath();
          x.moveTo(0, -c * 0.9);
          x.lineTo(0, -c * (L ? 0.72 : 0.8));
          x.stroke();
          x.rotate(TAU / 72);
        }
        if (blank) {
          x.lineWidth = 2;
          for (const r of [0.55, 0.3, 0.16]) {
            x.beginPath();
            x.arc(0, 0, c * r, 0, 7);
            x.stroke();
          }
          x.fillStyle = '#a9a59d';
          x.font = `600 ${c * 0.17}px ${F}`;
          x.textAlign = 'center';
          for (const ch of 'UNEXPOSED · ') {
            x.fillText(ch, 0, -c * 0.37);
            x.rotate(TAU / 12);
          }
        }
      },
      512,
    );
  const heads = N6.map((i) => {
    const a = A0 + i * 60 * D,
      b = new Body(ring.g, 0),
      p = pol(HR, a);
    b.g.position.set(p.x, p.y, 0);
    b.g.rotation.z = a - A0;
    b.home = p;
    b.add(
      'dark',
      rev(
        [
          [0, -0.34],
          [0.4, -0.34],
          [0.44, -0.3],
          [0.44, -0.24],
          [0.41, -0.22],
          [0.41, -0.12],
          [0.46, -0.1],
          [0.46, 0.16],
          [0.43, 0.2],
          [0.37, 0.2],
          [0.37, 0.17],
          [0, 0.17],
        ],
        56,
      ),
    );
    b.add('silver', tube(0.37, 0.405, 0.18, 0.225, 0.012, 56));
    b.add('brass', tube(0.4, 0.425, -0.215, -0.125, 0.004, 40));
    for (let k = 0; k < 30; k++)
      b.add(
        'black',
        rbox(0.03, 0.02, -0.21, -0.13, 0.002, 0),
        [0.425 * Math.cos((k * TAU) / 30), 0.425 * Math.sin((k * TAU) / 30), 0],
        [0, 0, (k * TAU) / 30],
      );
    for (let k = 0; k < 3; k++) {
      const t = -A0 + k * 120 * D;
      b.add('silver', rbox(0.13, 0.16, -0.14, 0.25, 0.015), [0.435 * Math.cos(t), 0.435 * Math.sin(t), 0], [0, 0, t]);
      b.screw(0.425 * Math.cos(t), 0.425 * Math.sin(t), 0.25, 0.042, 'gun');
    }
    const dial = new Body(b.g, 0);
    const f = dialTex(i == 5, i == 0);
    f.position.z = 0.178;
    dial.g.add(f);
    b.dial = dial;
    if (i != 5) {
      dial.add(
        'black',
        rev(
          [
            [0.13, 0.17],
            [0.13, 0.12],
            [0.11, 0.12],
            [0.11, 0.23],
            [0.15, 0.25],
            [0.19, 0.22],
            [0.19, 0.17],
          ],
          40,
        ),
      );
      dial.add('void', cyl(0.13, 0.17, 0.185, 0.001, 30));
      dial.add(
        'coat',
        rev(
          [
            [0, 0.19],
            [0.12, 0.19],
            [0.12, 0.2],
            [0.1, 0.222],
            [0.075, 0.238],
            [0.05, 0.248],
            [0.025, 0.253],
            [0, 0.255],
          ],
          36,
        ),
      );
    }
    return b;
  });

  /* static frame: shafts, rear cradle, index mark, lock pins */
  const frame = new Body(root, -0.2);
  frame.add('dark', tube(2.1, 2.2, -0.5, -0.4, 0.02, 160));
  frame.add('gun', tube(2.2, 2.225, -0.48, -0.42, 0.004, 160));
  {
    // sculpted rear cradle, swept from the top shaft round the left to the foot
    const pts = [],
      n = 44,
      prof = [
        [-0.1, -0.04],
        [-0.07, -0.07],
        [0.07, -0.07],
        [0.1, -0.04],
        [0.1, 0.04],
        [0.07, 0.07],
        [-0.07, 0.07],
        [-0.1, 0.04],
      ],
      pos = [],
      idx = [],
      uv = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        a = lerp(88, 272, t) * D,
        r = 2.36 + 0.26 * Math.sin(t * PI) * (1 - 0.35 * t),
        w = 1 + 1.5 * Math.pow(Math.sin(t * PI * 0.9), 2) * (1 - t * 0.6),
        z = -0.62 - 0.42 * Math.sin(t * PI);
      for (const [q, k] of prof) {
        pos.push((r + q * w) * Math.cos(a), (r + q * w) * Math.sin(a), z + k * 1.5);
        uv.push(t, 0);
      }
    }
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 8; k++) {
        const a = i * 8 + k,
          b = i * 8 + ((k + 1) % 8);
        idx.push(a, b, b + 8, a, b + 8, a + 8);
      }
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    frame.add('gun', g);
  }
  for (const s of [1, -1]) {
    frame.add('gun', rbox(0.34, 0.16, -0.78, -0.3, 0.03), [-0.1, s * 2.36, 0]);
    frame.add('dark', rbox(0.24, 0.2, -0.46, 0.1, 0.03), [0, s * 2.36, 0]);
    const a = s * 90 * D;
    frame.rad('silver', cyl(0.06, 1.95, 2.3), a);
    frame.rad('dark', cyl(0.1, 2.24, 2.5, 0.02), a);
    frame.rad('brass', cyl(0.075, 2.18, 2.25), a);
    frame.add('silver', cyl(0.035, -0.02, 0.34), [-0.24, s * 2.0, 0], [(-s * PI) / 2, 0, 0]);
    frame.add('dark', tube(0.03, 0.075, -0.0, 0.06, 0.01, 24), [-0.24, s * 2.1, 0], [(-s * PI) / 2, 0, 0]);
    frame.screw(-0.16, s * 2.36, -0.3, 0.04);
  }
  {
    const t = new T.Shape([new T.Vector2(-0.13, -0.08), new T.Vector2(0.13, -0.08), new T.Vector2(0, 0.15)]);
    frame.add('silver', ext(t, 0.1, 0.13, 0.01), [0, 2.36, 0], [0, 0, 0], 1.16);
    frame.add('red', ext(t, 0.12, 0.165, 0.014), [0, 2.365, 0]);
  }
  frame.add('dark', tube(0.22, 0.5, -1.05, -0.95, 0.02, 48), [-1.35, 0.1, 0]);
  frame.add('black', tube(0.3, 0.44, -0.96, -0.93, 0.004, 48), [-1.35, 0.1, 0]);
  for (const i of N6) {
    if (i % 3 == 0) continue;
    const a = A0 + i * 60 * D;
    frame.rad('dark', cyl(0.085, 2.06, 2.24, 0.015), a);
    frame.rad('brass', cyl(0.062, 2.23, 2.29, 0.01), a);
    frame.add('dark', rbox(0.16, 0.14, -0.45, 0.06, 0.02), [2.14 * Math.cos(a), 2.14 * Math.sin(a), 0], [0, 0, a]);
  }
  const pins = N6.map((i) => {
    const a = A0 + i * 60 * D,
      b = new Body(frame.g, 0);
    b.a = a;
    b.rad('silver', cyl(0.034, 2.1, 2.56), a);
    b.rad('gun', cyl(0.062, 2.3, 2.42, 0.012, 22), a);
    b.rad('brass', cyl(0.045, 2.44, 2.5), a);
    return b;
  });
  const shoes = [0, PI].map((a) => {
    const b = new Body(frame.g, 0);
    b.a = a;
    b.rad('silver', cyl(0.05, 2.3, 2.66), a);
    b.rad(
      'dark',
      rev(
        [
          [0, 2.6],
          [0.09, 2.6],
          [0.13, 2.7],
          [0.17, 2.84],
          [0.17, 2.855],
          [0, 2.855],
        ],
        4,
      ),
      a,
    );
    return b;
  });

  /* knobs on the pitch axis */
  const knobs = [0, PI].map((a) => {
    const b = new Body(frame.g, 0);
    b.a = a;
    b.rad('dark', tube(0.05, 0.25, 2.1, 2.32, 0.03, 48), a);
    b.rad('silver', tube(0.2, 0.262, 2.08, 2.11, 0.01, 48), a);
    b.rad('black', cyl(0.12, 2.32, 2.42, 0.02), a);
    for (let k = 0; k < 40; k++) {
      const g = new T.BoxGeometry(0.03, 0.02, 0.17);
      g.rotateX(0.5);
      g.translate(0.255, 0, 2.21);
      g.rotateZ((k * TAU) / 40);
      b.rad('dark', g, a);
    }
    const g = rbox(0.14, 0.34, 2.12, 2.3, 0.03);
    g.translate(0, 0.3, 0);
    b.rad('dark', g, a);
    return b;
  });

  /* middle ring: pitches on the knobs */
  const mid = new Body(frame.g, 0.75);
  {
    const bump = (a) => {
      a = (((a / D) % 180) + 180) % 180;
      return ss(98, 110, a) * (1 - ss(158, 170, a));
    }; // raised sectors, upper left and lower right
    const o = [],
      n = [],
      K = 220;
    for (let i = 0; i < K; i++) {
      const a = (i / K) * TAU,
        b = bump(a) * 0.09;
      o.push(pol(1.9 + b, a));
      n.push(pol(1.74 + b, a));
    }
    const s = new T.Shape(o);
    s.holes.push(new T.Path(n.reverse()));
    for (const [c, w, r] of [
      [134, 16, 1.91],
      [156, 5, 1.91],
      [314, 16, 1.91],
      [336, 5, 1.91],
    ])
      s.holes.push(arcSlot(r, 0.028, (c - w / 2) * D, (c + w / 2) * D));
    for (const c of [24, 72, 204, 252]) s.holes.push(arcSlot(1.855, 0.018, (c - 9) * D, (c + 9) * D));
    mid.add('dark', ext(s, -0.09, 0.09, 0.018));
    mid.add('gun', rack(180, 1.75, 1.7, 1.77, 12 * D, 27, -0.05, 0.05));
    mid.add('gun', rack(180, 1.75, 1.7, 1.77, 192 * D, 27, -0.05, 0.05));
  }
  for (const a of [90, 270]) {
    const y = a == 90 ? 1 : -1;
    mid.add('silver', rbox(0.5, 0.15, 0.02, 0.13, 0.03), [0, y * 1.82, 0]);
    for (let k = 0; k < 4; k++) mid.screw(-0.18 + k * 0.12, y * 1.82, 0.13, 0.04);
  }
  for (const s of [-1, 1]) {
    // engraved pivot blocks
    mid.add('leather', rbox(0.52, 0.6, -0.24, 0.27, 0.07, 0.02), [s * 1.92, 0, 0]);
    mid.add('silver', rbox(0.5, 0.62, -0.05, -0.02, 0.07, 0.004), [s * 1.92, 0, 0]);
    for (const y of [-0.17, 0.17]) mid.screw(s * 1.92, y, 0.27, 0.055);
    const w = word(s < 0 ? 'FRG' : 'CC4', 0.26, 0.12);
    w.position.set(s * 1.92 - (s < 0 ? -0.08 : 0.08), 0, 0.276);
    mid.g.add(w);
  }
  for (const a of [135, 315]) {
    const x = 1.92 * Math.cos(a * D),
      y = 1.92 * Math.sin(a * D);
    mid.add('black', rbox(0.36, 0.44, -0.16, 0.26, 0.04), [x, y, 0], [0, 0, a * D]);
    for (let k = 0; k < 4; k++)
      mid.add(
        'dark',
        rbox(0.045, 0.4, 0.25, 0.3, 0.005, 0.006),
        [x + (k - 1.5) * 0.08 * Math.cos(a * D), y + (k - 1.5) * 0.08 * Math.sin(a * D), 0],
        [0, 0, a * D],
      );
    mid.screw(x + 0.2 * Math.cos(a * D + PI / 2), y + 0.2 * Math.sin(a * D + PI / 2), 0.29, 0.045);
  }
  for (const a of [45, 225]) {
    const x = 1.9 * Math.cos(a * D),
      y = 1.9 * Math.sin(a * D);
    mid.add('dark', rbox(0.44, 0.44, -0.14, 0.2, 0.05), [x, y, 0], [0, 0, a * D]);
    for (const [u, v] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const c = Math.cos(a * D),
        s = Math.sin(a * D);
      mid.screw(x + (u * c - v * s) * 0.165, y + (u * s + v * c) * 0.165, 0.2, 0.03);
    }
  }
  const spools = [45, 225].map((a) => {
    const b = new Body(mid.g, 0);
    b.g.position.set(1.9 * Math.cos(a * D), 1.9 * Math.sin(a * D), 0);
    b.add('silver', tube(0.11, 0.145, 0.19, 0.235, 0.01, 36));
    b.add('silver', tube(0.055, 0.09, 0.19, 0.225, 0.008, 30));
    b.add('brass', cyl(0.035, 0.19, 0.25));
    b.add('void', cyl(0.11, 0.19, 0.205, 0.001));
    b.add('red', rbox(0.02, 0.05, 0.2, 0.24, 0.002, 0.002), [0, 0.128, 0]);
    return b;
  });
  /* pawl arms, which rock at every detent */
  const pawls = [
    [150, 1],
    [330, 1],
  ].map(([a]) => {
    const b = new Body(mid.g, 0.25),
      p = pol(2.12, a * D);
    b.g.position.set(p.x, p.y, 0.02);
    b.a = a * D;
    const s = new T.Shape(),
      o = [],
      q = [];
    for (let i = 0; i <= 20; i++) {
      const t = (a - (32 * i) / 20) * D;
      o.push(pol(2.17, t));
      q.push(pol(2.06, t));
    }
    s.setFromPoints([...o, ...q.reverse()]);
    s.holes.push(arcSlot(2.115, 0.016, (a - 25) * D, (a - 7) * D));
    b.add('dark', ext(s, -0.04, 0.05, 0.012), [-p.x, -p.y, 0]);
    for (const t of [a, a - 32]) {
      const e = pol(2.115, t * D);
      b.add('dark', cyl(0.11, -0.06, 0.09, 0.015), [e.x - p.x, e.y - p.y, 0]);
      b.add('silver', tube(0.03, 0.075, 0.08, 0.12, 0.01, 30), [e.x - p.x, e.y - p.y, 0]);
      b.add(
        'black',
        rbox(0.09, 0.26, -0.05, 0.05, 0.02),
        [
          e.x - p.x + 0.12 * Math.cos((t - 90) * D + (t == a ? PI : 0)),
          e.y - p.y + 0.12 * Math.sin((t - 90) * D + (t == a ? PI : 0)),
          0,
        ],
        [0, 0, t * D],
      );
    }
    return b;
  });

  /* inner carrier: yaws on the vertical shafts */
  const inner = new Body(mid.g, 0.6);
  inner.add(
    'dark',
    rev(
      [
        [1.44, -0.34],
        [1.44, 0.16],
        [1.47, 0.19],
        [1.56, 0.19],
        [1.6, 0.15],
        [1.6, 0.02],
        [1.56, -0.02],
        [1.56, -0.2],
        [1.6, -0.24],
        [1.6, -0.34],
      ],
      144,
    ),
  );
  inner.add('gun', tube(1.44, 1.462, 0.17, 0.2, 0.004, 144));
  inner.add('brass', tube(1.555, 1.575, -0.19, -0.03, 0.004, 96));
  for (let i = 0; i < 24; i++) {
    const p = pol(1.525, (i * 15 + 7.5) * D);
    inner.screw(p.x, p.y, 0.19, 0.022);
  }
  for (const s of [1, -1]) {
    inner.rad('silver', cyl(0.05, 1.58, 1.76), (s * PI) / 2);
    inner.rad('dark', cyl(0.3, 1.6, 1.65, 0.012, 40), (s * PI) / 2);
    inner.rad('gun', cyl(0.2, 1.65, 1.68, 0.008, 40), (s * PI) / 2);
    inner.add('black', rbox(0.8, 0.05, -0.12, 0.12, 0.01), [0, s * 1.625, 0]);
    for (const x of [-0.36, 0.36]) inner.add('dark', cyl(0.055, -0.05, 0.06), [x, s * 1.63, 0.0], [PI / 2, 0, 0]);
  }
  inner.add('void', tube(0.5, 1.45, -0.5, -0.46, 0.01, 72));
  inner.add(
    'black',
    rev(
      [
        [0.95, -0.46],
        [1.44, -0.34],
        [1.44, -0.3],
        [0.95, -0.42],
      ],
      96,
    ),
  );
  for (let k = 0; k < 6; k++) {
    const a = (k * 60 + 15) * D;
    inner.add('dark', rbox(0.4, 0.05, -0.46, -0.41, 0.01), [1.0 * Math.cos(a), 1.0 * Math.sin(a), 0], [0, 0, a]);
  }
  /* spider holding the lens sleeve: two steel pistons, two clear ones */
  for (const [a, c] of [
    [45, 0],
    [225, 0],
    [135, 1],
    [315, 1],
  ]) {
    const t = a * D,
      z = 0.3;
    inner.add('dark', rbox(0.2, 0.24, 0.1, 0.38, 0.03), [1.5 * Math.cos(t), 1.5 * Math.sin(t), 0], [0, 0, t]);
    inner.screw(1.5 * Math.cos(t), 1.5 * Math.sin(t), 0.38, 0.045);
    inner.rad('silver', cyl(0.045, 0.6, 1.45), t, z);
    if (c) {
      inner.rad(
        'nylon',
        rev(
          [
            [0, 0.78],
            [0.1, 0.78],
            [0.15, 0.84],
            [0.16, 1.0],
            [0.13, 1.1],
            [0.07, 1.13],
            [0, 1.13],
          ],
          36,
        ),
        t,
        z,
      );
      inner.rad('brass', cyl(0.06, 1.14, 1.2), t, z);
    } else {
      inner.rad('black', cyl(0.17, 0.92, 1.2, 0.03, 40), t, z);
      inner.rad('silver', tube(0.1, 0.178, 0.99, 1.02, 0.006, 40), t, z);
      inner.rad('gun', cyl(0.12, 0.76, 0.93, 0.02, 36), t, z);
      inner.rad('brass', cyl(0.075, 1.2, 1.3, 0.01), t, z);
      if (a == 225) inner.rad('red', tube(0.09, 0.2, 1.2, 1.225, 0.006, 44), t, z);
    }
  }
  inner.add('dark', tube(0.56, 0.68, 0.05, 0.42, 0.025, 80));
  inner.add('silver', tube(0.55, 0.69, 0.12, 0.135, 0.004, 80));

  /* internal drive gear and its two pinions (98:14) */
  const NR = 98,
    NP = 14,
    RR = 1.41,
    RP = (RR * NP) / NR - 0.0;
  const drive = new Body(inner.g, -0.3);
  drive.add('gun', gearIn(NR, 1.43, 1.352, 1.44, -0.02, 0.1));
  drive.add('dark', tube(1.36, 1.438, -0.2, -0.03, 0.01, 96));
  for (let i = 0; i < 60; i++) {
    const L = i % 5 == 0;
    drive.add('silver', rbox(L ? 0.05 : 0.03, 0.008, -0.03, -0.024, 0.001, 0), [1.395, 0, 0], [0, 0, 0]);
    const g = drive.b.silver.pop();
    g.applyMatrix4(new T.Matrix4().makeRotationZ(i * 6 * D));
    drive.b.silver.push(g);
  }
  const pinions = [100, 190, 280, 10].map((a) => {
    const b = new Body(inner.g, -0.3);
    b.phi = a * D;
    const p = pol(RR - 0.021 - RP, a * D);
    b.g.position.set(p.x, p.y, 0);
    b.add('brass', gearOut(NP, RP - 0.034, RP + 0.036, 0.05, -0.02, 0.1));
    b.add('silver', cyl(0.05, -0.4, 0.15));
    b.add('dark', tube(0.05, 0.1, 0.1, 0.13, 0.008, 24));
    b.add('red', cyl(0.014, 0.125, 0.136, 0.002, 10), [0.075, 0, 0]);
    return b;
  });

  /* film disc with perforations, six frames */
  const film = new Body(inner.g, -0.75);
  {
    const s = new T.Shape();
    s.absarc(0, 0, 1.18, 0, TAU);
    const h = new T.Path();
    h.absarc(0, 0, 0.52, 0, TAU, true);
    s.holes.push(h);
    for (let i = 0; i < 48; i++) {
      const a = (i + 0.5) * 7.5 * D;
      for (const r of [1.11]) {
        const c = pol(r, a),
          e = new T.Path(),
          u = 0.024,
          v = 0.034,
          co = Math.cos(a),
          si = Math.sin(a);
        e.setFromPoints(
          [
            [u, v],
            [u, -v],
            [-u, -v],
            [-u, v],
          ].map(([p, q]) => new T.Vector2(c.x + p * co - q * si, c.y + p * si + q * co)),
        );
        s.holes.push(e);
      }
    }
    film.add('film', ext(s, -0.21, -0.2, 0, 64));
    film.add('silver', tube(0.5, 0.55, -0.225, -0.185, 0.006, 64));
    film.add('gun', tube(1.165, 1.19, -0.22, -0.19, 0.004, 96));
    for (const i of N6) {
      const a = A0 + i * 60 * D;
      film.add('black', tube(0.64, 1.02, -0.203, -0.196, 0.001, 14, a - 20 * D, a + 20 * D));
      film.add('mirror', tube(0.7, 0.96, -0.199, -0.193, 0.001, 14, a - 14 * D, a + 14 * D));
    }
  }
  /* half-moon mirror shutter */
  const shut = new Body(inner.g, -1.1);
  shut.add('mirror', tube(0.2, 1.0, -0.33, -0.315, 0.004, 60, 0, 170 * D));
  shut.add('black', tube(0.2, 1.0, -0.33, -0.32, 0.004, 60, 180 * D, 190 * D));
  shut.add('gun', tube(0.1, 0.32, -0.36, -0.29, 0.012, 40));
  /* pull-down claw: crank, rod, slider */
  const crank = new Body(inner.g, 0);
  crank.g.position.set(-1.0, -0.42, 0);
  crank.add('dark', cyl(0.15, -0.1, -0.05, 0.01, 36));
  crank.add('silver', tube(0.11, 0.14, -0.052, -0.04, 0.004, 36));
  crank.add('brass', cyl(0.028, -0.05, 0.02), [0.085, 0, 0]);
  const rod = new Body(inner.g, 0);
  rod.add('silver', rbox(0.4, 0.045, -0.03, -0.005, 0.02, 0.004), [0.2, 0, 0]);
  rod.add('silver', tube(0.02, 0.045, -0.035, 0, 0.006, 20));
  rod.add('silver', tube(0.02, 0.045, -0.035, 0, 0.006, 20), [0.4, 0, 0]);
  const claw = new Body(inner.g, 0);
  claw.add('gun', rbox(0.09, 0.3, -0.08, 0.01, 0.02), [0, 0.1, 0]);
  claw.add('silver', rbox(0.12, 0.03, -0.19, -0.05, 0.004, 0.004), [-0.06, 0.2, 0]);
  claw.add('silver', rbox(0.12, 0.03, -0.19, -0.05, 0.004, 0.004), [-0.06, 0.12, 0]);
  claw.screw(0, 0, 0.01, 0.035, 'brass');
  inner.add('gun', rbox(0.03, 0.7, -0.1, -0.05, 0.005, 0.004), [-1.05, 0.05, 0]);
  inner.add('gun', rbox(0.03, 0.7, -0.1, -0.05, 0.005, 0.004), [-0.93, 0.05, 0]);

  /* lens barrel, sliding in the sleeve */
  const lens = new Body(inner.g, 1.0);
  lens.add(
    'black',
    rev(
      [
        [0.33, -0.3],
        [0.33, 0.86],
        [0.36, 0.92],
        [0.44, 0.96],
        [0.5, 0.94],
        [0.52, 0.88],
        [0.52, 0.74],
        [0.55, 0.7],
        [0.55, -0.3],
      ],
      96,
    ),
  );
  lens.add('void', tube(0.29, 0.335, -0.1, 0.7, 0.004, 64));
  lens.add('void', cyl(0.33, -0.12, -0.08, 0.001, 48));
  for (let k = 0; k < 5; k++)
    lens.add(
      'black',
      rev(
        [
          [0.33, 0.76 + k * 0.03],
          [0.33, 0.785 + k * 0.03],
          [0.318 + k * 0.004, 0.77 + k * 0.03],
        ],
        64,
      ),
    );
  lens.add('silver', tube(0.5, 0.53, 0.79, 0.81, 0.004, 96));
  /* armoured collar: three swept plates */
  const petals = [90, 210, 330].map((a) => {
    const b = new Body(lens.g, 0.1);
    b.a = a * D;
    const o = [],
      q = [];
    for (let i = 0; i <= 24; i++) {
      const t = (a - 46 + (92 * i) / 24) * D,
        f = i / 24;
      o.push(pol(0.66 + 0.07 * f * f * f * f, t));
      q.push(pol(0.53, t));
    }
    o.push(pol(0.82, (a + 47) * D));
    b.add('black', ext(new T.Shape([...o, ...q.reverse()]), 0.5, 0.72, 0.022));
    b.add('silver', tube(0.655, 0.668, 0.56, 0.575, 0.003, 30, (a - 44) * D, (a + 30) * D));
    const s = pol(0.6, (a - 30) * D);
    b.screw(s.x, s.y, 0.72, 0.035, 'gun');
    const e = pol(0.6, (a + 28) * D);
    b.screw(e.x, e.y, 0.72, 0.02);
    return b;
  });
  {
    // blown glass shell around the barrel
    const o = [],
      n = 26;
    for (let i = 0; i <= n; i++) {
      const t = lerp(-0.52, 1, i / n) * PI * 0.5 + 0.0;
      o.push([0.62 + 0.36 * Math.cos(t), 0.42 + 0.34 * Math.sin(t)]);
    }
    const q = o.map(([r, z]) => [0.62 + (r - 0.62) * 0.93, 0.42 + (z - 0.42) * 0.93]).reverse();
    const g = new Body(lens.g, 0.45);
    g.add('glass', rev([...o, ...q], 96));
    for (let k = 0; k < 4; k++)
      g.add('nylon', cyl(0.05, 0.3, 0.5), [0.84 * Math.cos((k * 90 + 80) * D), 0.84 * Math.sin((k * 90 + 80) * D), 0]);
    g.add('gun', tube(0.93, 0.99, 0.24, 0.29, 0.01, 96));
    lens.shell = g;
  }
  lens.add(
    'coat',
    rev(
      [
        [0, 0.88],
        [0.33, 0.88],
        [0.33, 0.89],
        ...Array.from({ length: 12 }, (_, i) => {
          const t = i / 11;
          return [0.32 * (1 - t), 0.89 + 0.115 * (1 - (1 - t) * (1 - t))];
        }),
      ],
      72,
    ),
  );
  /* nine-blade iris */
  const blades = [];
  {
    const s = new T.Shape();
    s.moveTo(-0.19, 0);
    s.lineTo(0.17, 0);
    s.lineTo(0.2, 0.12);
    s.lineTo(0.1, 0.2);
    s.lineTo(-0.1, 0.21);
    s.lineTo(-0.21, 0.12);
    s.closePath();
    for (let i = 0; i < 9; i++) {
      const b = new Body(lens.g, 0.15);
      b.a = i * 40 * D;
      b.add('gun', ext(s, -0.003, 0.003, 0));
      blades.push(b);
    }
    lens.add('void', tube(0.33, 0.52, 0.69, 0.71, 0.001, 64));
  }
  /* f-stops on the drive barrel */
  [
    ['1.4', 118],
    ['2', 140],
    ['2.8', 164],
    ['4', 188],
    ['5.6', 212],
  ].forEach(([t, a], i) => {
    const m = word(t, 0.16, 0.08, i == 1 ? '#ff3b34' : '#e9e5dc');
    m.position.set(1.525 * Math.cos(a * D + 0.13), 1.525 * Math.sin(a * D + 0.13), 0.196);
    m.rotation.z = a * D + 0.13 - PI / 2;
    inner.g.add(m);
  });

  bodies.forEach((b) => {
    b.bake();
    b.o = b.g.position.clone();
  });

  /* ---------- memories: clouds of light ---------- */
  const NPT = 15000;
  const gens = {
    Tree() {
      const o = [],
        seg = [];
      const grow = (p, d, l, w, k) => {
        const q = p.clone().addScaledVector(d, l);
        seg.push([p, q, w, k]);
        if (k > 6) return;
        const n = k < 1 ? 3 : 2 + (rnd() > 0.72);
        for (let i = 0; i < n; i++) {
          const e = d
            .clone()
            .add(V(rnd() - 0.5, rnd() * 0.34 - 0.06, rnd() - 0.5).multiplyScalar(k < 1 ? 2.3 : 1.75))
            .normalize();
          grow(q, e, l * (0.72 + rnd() * 0.14), w * 0.62, k + 1);
        }
      };
      grow(V(0, -1.05, 0), V(0.06, 1, 0).normalize(), 0.44, 0.06, 0);
      const tips = seg.filter((s) => s[3] > 4);
      for (let i = 0; i < NPT; i++) {
        if (i < NPT * 0.3) {
          const s = seg[i < NPT * 0.12 ? Math.floor(rnd() * 4) : Math.floor(rnd() * seg.length)],
            t = rnd(),
            a = rnd() * TAU;
          o.push(
            lerp(s[0].x, s[1].x, t) + s[2] * Math.cos(a),
            lerp(s[0].y, s[1].y, t),
            lerp(s[0].z, s[1].z, t) + s[2] * Math.sin(a),
            0.45,
          );
        } else if (i < NPT * 0.9) {
          const s = tips[Math.floor(rnd() * tips.length)],
            r = 0.085 * Math.cbrt(rnd()),
            a = rnd() * TAU,
            b = Math.acos(2 * rnd() - 1);
          o.push(
            s[1].x + r * Math.sin(b) * Math.cos(a),
            s[1].y + r * Math.cos(b),
            s[1].z + r * Math.sin(b) * Math.sin(a),
            0.5 + rnd() * 0.5,
          );
        } else {
          const a = rnd() * TAU,
            r = Math.sqrt(rnd()) * 0.95;
          o.push(r * Math.cos(a), -1.05 + 0.03 * Math.sin(r * 9 + a * 2), r * Math.sin(a), 0.35);
        }
      }
      return o;
    },
    Tide() {
      const o = [];
      for (let i = 0; i < NPT; i++) {
        const row = Math.floor(rnd() * 52) / 51;
        o.push((rnd() * 2 - 1) * 1.15, -0.12, (row * 2 - 1) * 1.05, 0.35 + rnd() * 0.5);
      }
      return o;
    },
    Moth() {
      const o = [],
        wing = (t, u, up) => {
          const a = up ? lerp(-8, 68, t) * D : lerp(-78, -4, t) * D,
            L = up
              ? 1.12 * Math.pow(Math.sin((t * 0.82 + 0.16) * PI), 0.45) * (0.8 + 0.28 * t)
              : 0.78 * Math.pow(Math.sin((t * 0.86 + 0.1) * PI), 0.5) * (1 + 0.05 * Math.sin(t * 26));
          return [Math.cos(a) * L * u + 0.05, Math.sin(a) * L * u + (up ? 0.05 : -0.02)];
        };
      for (let i = 0; i < NPT; i++) {
        const s = rnd() > 0.5 ? 1 : -1,
          k = rnd();
        if (k < 0.08) {
          const t = rnd(),
            a = rnd() * TAU,
            r = 0.075 * Math.sin(cl(t * 0.95 + 0.05) * PI);
          o.push(r * Math.cos(a), lerp(-0.48, 0.3, t), r * Math.sin(a), 0.9);
        } else if (k < 0.1) {
          const t = rnd();
          o.push(s * (0.03 + 0.26 * t * t), 0.3 + 0.36 * t, 0.02, 0.9);
        } else {
          const up = rnd() > 0.38;
          let t = rnd(),
            u = Math.sqrt(rnd()),
            b = 0.3;
          if (k < 0.34) {
            t = (Math.floor(t * 9) + 0.5) / 9;
            b = 0.8;
          } else if (k < 0.5) {
            u = 0.985 + rnd() * 0.03;
            b = 1;
          } else if (k < 0.6) {
            u = 0.78 + 0.02 * Math.sin(t * 40);
            b = 0.85;
          } else if (k < 0.68) {
            t = 0.55 + 0.1 * Math.cos(rnd() * TAU);
            u = 0.56 + 0.09 * Math.sin(rnd() * TAU);
            b = 1;
          }
          const [x, y] = wing(t, u, up);
          o.push(s * x, y, 0, b);
        }
      }
      return o;
    },
    Stairwell() {
      const o = [],
        n = 42;
      for (let i = 0; i < NPT; i++) {
        const k = Math.floor(rnd() * n),
          q = rnd(),
          a0 = k * 17 * D,
          y = -1.1 + (k * 2.2) / n,
          h = 2.2 / n;
        let a, r, yy;
        if (q < 0.5) {
          a = a0 + rnd() * 17 * D;
          r = 0.24 + rnd() * 0.56;
          yy = y;
          if (rnd() < 0.55) {
            if (rnd() < 0.6) a = a0;
            else r = rnd() < 0.6 ? 0.8 : 0.24;
          }
        } else if (q < 0.68) {
          a = a0;
          r = 0.24 + rnd() * 0.56;
          yy = y - rnd() * h;
        } else if (q < 0.84) {
          a = a0 + rnd() * 17 * D;
          r = 0.8;
          yy = y + 0.3 + (h * (a - a0)) / (17 * D);
        } else if (q < 0.95) {
          a = a0;
          r = 0.8;
          yy = y + rnd() * 0.3;
        } else {
          a = rnd() * TAU;
          r = 0.05;
          yy = -1.1 + rnd() * 2.4;
        }
        o.push(r * Math.cos(a), yy, r * Math.sin(a), q < 0.5 ? 0.45 : q < 0.84 ? 0.75 : 1);
      }
      return o;
    },
    Moon() {
      const o = [],
        C = Array.from({ length: 60 }, () => {
          const a = rnd() * TAU,
            z = 2 * rnd() - 1,
            r = Math.sqrt(1 - z * z);
          return [V(r * Math.cos(a), z, r * Math.sin(a)), 0.05 + 0.24 * rnd() * rnd() * rnd() + 0.03];
        });
      for (let i = 0; i < NPT; i++) {
        const z = 1 - (2 * (i + 0.5)) / NPT,
          a = i * 2.399963,
          r = Math.sqrt(1 - z * z),
          p = V(r * Math.cos(a), z, r * Math.sin(a));
        let h = 0,
          b = 0.4 + 0.12 * Math.sin(p.x * 4 + 1) * Math.sin(p.y * 3 + p.z * 4);
        for (const [c, s] of C) {
          const d = p.distanceTo(c) / s;
          if (d < 1) {
            h -= 0.03 * (1 - d * d);
            b *= 0.45;
          } else if (d < 1.3) {
            h += 0.02;
            b = 0.95;
          }
        }
        p.multiplyScalar(0.96 + h);
        o.push(p.x, p.y, p.z, b);
      }
      return o;
    },
    Unexposed() {
      const o = [];
      for (let i = 0; i < NPT; i++) {
        const a = rnd() * TAU,
          z = 2 * rnd() - 1,
          r = Math.cbrt(rnd()) * 1.15,
          s = Math.sqrt(1 - z * z);
        o.push(r * s * Math.cos(a), r * z, r * s * Math.sin(a), rnd() * 0.4);
      }
      return o;
    },
  };
  const mems = [
    ['Tree', '#ffb59a'],
    ['Tide', '#8fd6de'],
    ['Moth', '#ffcf86'],
    ['Stairwell', '#ffe9d2'],
    ['Moon', '#dfe4ea'],
    ['Unexposed', '#b9b4ac'],
  ].map(([n, c], i) => ({ n, c: new T.Color(c), k: i, d: new Float32Array(gens[n]()) }));
  const pg = new T.BufferGeometry();
  pg.setAttribute('position', new T.BufferAttribute(new Float32Array(NPT * 3), 3));
  const aA = new T.BufferAttribute(mems[5].d.slice(), 4),
    aB = new T.BufferAttribute(mems[0].d.slice(), 4);
  pg.setAttribute('a', aA);
  pg.setAttribute('b', aB);
  {
    const r = new Float32Array(NPT * 4);
    for (let i = 0; i < r.length; i++) r[i] = rnd() * 2 - 1;
    pg.setAttribute('r', new T.BufferAttribute(r, 4));
  }
  const pu = {
    t: { value: 0 },
    mx: { value: 0 },
    ka: { value: 5 },
    kb: { value: 0 },
    ca: { value: mems[5].c.clone() },
    cb: { value: mems[0].c.clone() },
    blur: { value: 0 },
    px: { value: 1 },
    size: { value: 1 },
    al: { value: 1 },
  };
  const cloud = new T.Points(
    pg,
    new T.ShaderMaterial({
      uniforms: pu,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec4 a,b,r;uniform float t,mx,ka,kb,blur,px,size;uniform vec3 ca,cb;varying vec3 c;varying float w;
vec3 mv(vec4 q,float k){vec3 p=q.xyz;
 if(k<.5){float h=max(p.y+.5,0.);p.x+=.022*h*sin(t*1.1+p.y*3.+r.x*.6);p.z+=.018*h*cos(t*.9+p.x*4.);if(r.w>.965){float f=fract(t*.07+r.x*.5+.5);p=vec3(p.x+f*.35*r.y,mix(p.y,-1.04,f),p.z+.2*sin(f*9.+r.z*3.));}}
 else if(k<1.5){float s=p.z*2.6-t*.95;float g=.55+.45*sin(p.x*1.1+t*.2);p.y+=.3*g*pow(.5+.5*sin(s),2.2)+.05*sin(p.x*5.+t*1.3+p.z*3.)+.02*sin(p.x*13.-t*2.);p.z-=.14*g*cos(s);}
 else if(k<2.5){float f=sin(t*2.1)*.55+.35;float s=sign(p.x),x=abs(p.x);float fl=f*(1.+.25*x);p.x=s*x*cos(fl);p.z+=x*sin(fl);p.y+=.05*sin(t*2.1+1.6);p=vec3(p.x,p.y*.8-p.z*.5,p.z*.86+p.y*.5);}
 else if(k>4.5){p+=.12*vec3(sin(t*.5+r.x*6.),sin(t*.43+r.y*6.),cos(t*.37+r.z*6.));}
 return p;}
void main(){float d=clamp(mx*1.5-(r.w*.25+.25),0.,1.);d=d*d*(3.-2.*d);vec3 p=mix(mv(a,ka),mv(b,kb),d);float m=4.*d*(1.-d);
 p+=r.xyz*m*.32;float an=m*1.2;p.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*p.xz;p+=r.xyz*blur*blur*.55;
 float br=mix(a.w,b.w,d);vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;gl_PointSize=max(1.2*px,size*px*(1.+br*.9)*(1.+blur*2.6)*(1.+.5*step(.94,r.y)));
 float tw=.8+.2*sin(t*6.+r.x*40.);c=mix(ca,cb,d)*(.25+br*1.05)*tw;w=1./(1.+blur*blur*9.);}`,
      fragmentShader: `varying vec3 c;varying float w;uniform float al;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(c*al*w*(1.-r*r),1.);}`,
    }),
  );
  cloud.frustumCulled = false;
  cloud.renderOrder = 5;
  lens.g.add(cloud);
  const beam = new T.Mesh(
    rev(
      [
        [0.27, 0.96],
        [1.5, 4.6],
      ],
      72,
    ),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: 2,
      uniforms: { c: pu.cb, i: { value: 0 }, t: pu.t },
      vertexShader:
        'varying vec3 p,n,e;void main(){p=position;n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(position,1.);e=-q.xyz;gl_Position=projectionMatrix*q;}',
      fragmentShader:
        'varying vec3 p,n,e;uniform vec3 c;uniform float i,t;void main(){float f=abs(dot(normalize(n),normalize(e)));float z=(p.z-.96)/3.64;float s=.75+.25*sin(atan(p.y,p.x)*9.+t*.4)*sin(atan(p.y,p.x)*5.-t*.23);gl_FragColor=vec4(c*i*s*pow(1.-z,1.6)*(.25+f)*.3,1.);}',
    }),
  );
  beam.renderOrder = 4;
  lens.g.add(beam);
  const glow = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d'),
      g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.25, '#ffffff55');
    g.addColorStop(1, '#fff0');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  })();
  const flare = new T.Sprite(
    new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }),
  );
  flare.position.z = 1.05;
  flare.scale.setScalar(1.6);
  flare.renderOrder = 8;
  lens.g.add(flare);
  /* ---------- sound ---------- */
  let ac = null,
    sound = false,
    nb;
  const click = (f, q, g, dur) => {
    if (!sound || !ac) return;
    const s = ac.createBufferSource();
    s.buffer = nb;
    const b = ac.createBiquadFilter();
    b.type = 'bandpass';
    b.frequency.value = f * (0.94 + Math.random() * 0.12);
    b.Q.value = q;
    const v = ac.createGain(),
      t = ac.currentTime;
    v.gain.setValueAtTime(g, t);
    v.gain.exponentialRampToValueAtTime(0.0004, t + dur);
    s.connect(b).connect(v).connect(ac.destination);
    s.start(t, Math.random());
    s.stop(t + dur);
  };
  const thud = () => {
    if (!sound || !ac) return;
    const o = ac.createOscillator(),
      v = ac.createGain(),
      t = ac.currentTime;
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.13);
    v.gain.setValueAtTime(0.4, t);
    v.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(v).connect(ac.destination);
    o.start();
    o.stop(t + 0.21);
    click(2300, 3, 0.7, 0.06);
    click(900, 4, 0.5, 0.09);
  };

  /* ---------- state ---------- */
  const S = {
    t: 0,
    ring: 0,
    rv: 0,
    goal: 0,
    lock: 1,
    iris: 0,
    iv: 0,
    open: 1,
    focus: 0.5,
    fv: 0,
    user: 0.5,
    hunt: 0,
    exp: 1,
    expGoal: 0,
    dark: 0,
    proj: 0,
    run: false,
    wait: 0.0,
    shake: 0,
    sv: 0,
    sh: 0,
    shv: 0,
    yaw: 0,
    yv: 0,
    pit: 0,
    pv: 0,
    gy: -0.05,
    gp: 0.03,
    next: 1,
    mem: 0,
    mix: 0,
    drag: null,
    az: -0.36,
    el: 0.1,
    zoom: 1,
    azG: -0.36,
    elG: 0.1,
    look: 'object',
    pawl: 0,
    pav: 0,
    tick: 0,
    cz: 0,
    hud: true,
    hd: 1,
    fov: 26,
  };
  const spr = (x, v, g, k, c, dt) => {
    v += (k * (g - x) - c * v) * dt;
    return [x + v * dt, v];
  };
  const idx = () => ((Math.round(-S.goal / (60 * D)) % 6) + 6) % 6;
  function label() {
    const i = idx();
    onHead(mems[i].n, i + 1);
  }
  function advance(n = 1) {
    S.goal = Math.round((S.goal - n * 60 * D) / (60 * D)) * 60 * D;
    S.drag = null;
    label();
  }
  function load(i) {
    if (S.mem === i) return;
    aA.array.set(aB.array);
    aB.array.set(mems[i].d);
    aA.needsUpdate = aB.needsUpdate = true;
    pu.ka.value = pu.kb.value;
    pu.kb.value = i;
    pu.ca.value.copy(pu.cb.value);
    pu.cb.value.copy(mems[i].c);
    S.mix = 0;
    S.mem = i;
  }
  function step(dt) {
    S.t += dt;
    const t = S.t;
    // intermittent movement: unlock, index, lock, expose
    const off = S.goal - S.ring,
      settled = !S.drag && Math.abs(off) < 0.006 && Math.abs(S.rv) < 0.05,
      was = S.lock;
    S.lock = cl(S.lock + (settled ? dt / 0.13 : -dt / 0.16));
    if (S.lock < 0.06 && !S.drag) {
      [S.ring, S.rv] = spr(S.ring, S.rv, S.goal, 95, 14.5, dt);
      S.rv = cl(S.rv, -5.2, 5.2);
    }
    if (settled && S.lock > 0) {
      S.ring = S.goal;
      S.rv = 0;
    }
    if (was < 1 && S.lock >= 1) {
      S.sv += 0.9;
      S.pav += 5;
      S.hunt = 0.42 * (S.mem % 2 ? 1 : -1);
      S.fv += 1;
      thud();
      load(idx());
    }
    if (was >= 1 && S.lock < 1) click(3200, 5, 0.45, 0.04);
    const tk = Math.floor(S.ring / (5 * D));
    if (tk !== S.tick) {
      S.tick = tk;
      click(1900, 7, 0.3, 0.03);
      S.pav += 1.3;
    }
    S.open = S.lock >= 1 ? 1 : 0;
    [S.iris, S.iv] = spr(S.iris, S.iv, S.open, S.open ? 70 : 420, S.open ? 11 : 38, dt);
    S.mix = cl(S.mix + dt * (S.iris > 0.3 ? 0.62 : 0.25));
    if (S.run && S.lock >= 1) {
      S.wait += dt;
      if (S.wait > (S.look == 'project' ? 2.6 : 0.75)) {
        S.wait = 0;
        advance();
      }
    } else S.wait = 0;
    S.hunt *= Math.exp(-dt * 2.4);
    [S.focus, S.fv] = spr(S.focus, S.fv, S.user + S.hunt * Math.cos(t * 7), 60, 11, dt);
    [S.shake, S.sv] = spr(S.shake, S.sv, 0, 900, 16, dt);
    [S.pawl, S.pav] = spr(S.pawl, S.pav, 0, 380, 16, dt);
    S.shv = lerp(S.shv, S.run ? 16 : S.lock < 1 ? 11 : 0, 1 - Math.exp(-dt * 3));
    S.sh += S.shv * dt;
    S.exp = lerp(S.exp, S.expGoal, 1 - Math.exp(-dt * 3.4));
    S.proj = lerp(S.proj, S.look == 'project' ? 1 : 0, 1 - Math.exp(-dt * 2.6));
    // the eye looks about, in small saccades
    S.next -= dt;
    if (S.next < 0 && !still) {
      S.next = 1.4 + rnd() * 2.6;
      S.gy = (rnd() - 0.5) * 0.42;
      S.gp = (rnd() - 0.5) * 0.3;
    }
    const q = 1 - S.proj * 0.88;
    [S.yaw, S.yv] = spr(S.yaw, S.yv, S.gy * q, 46, 10, dt);
    [S.pit, S.pv] = spr(S.pit, S.pv, S.gp * q, 46, 10, dt);
    pose(t);
  }

  function pose(t) {
    const e = S.exp * S.exp * (3 - 2 * S.exp);
    for (const b of bodies) b.g.position.z = b.o.z + b.ex * e * 1.5;
    const un = 1 - ss(0, 1, S.lock);
    root.position.set(S.shake * 0.12, still ? 0 : 0.035 * Math.sin(t * 0.8), 0);
    root.rotation.set(0, 0, S.shake * 0.05);
    ring.g.rotation.z = S.ring;
    for (const h of heads) h.dial.g.rotation.z = -S.ring * 2 + S.focus * 0.0;
    for (const p of pins) {
      const r = -un * 0.24;
      p.g.position.x = Math.cos(p.a) * r;
      p.g.position.y = Math.sin(p.a) * r;
    }
    for (const p of shoes) {
      const r = -un * 0.34;
      p.g.position.x = Math.cos(p.a) * r;
    }
    mid.g.rotation.x = S.pit;
    inner.g.rotation.y = S.yaw;
    for (const k of knobs) k.g.rotation.x = S.pit * 3;
    for (const s of spools) s.g.rotation.z = S.ring * 4;
    pawls.forEach((p, i) => (p.g.rotation.z = S.pawl * 0.8));
    const dr = (S.focus - 0.5) * 2.4 + S.ring * 0.5;
    drive.g.rotation.z = dr;
    const pp = TAU / NP;
    for (const p of pinions) p.g.rotation.z = p.phi + ((dr - p.phi) * NR) / NP + pp / 2;
    film.g.rotation.z = S.ring;
    shut.g.rotation.z = S.sh;
    const ca = S.sh;
    crank.g.rotation.z = ca;
    const cx = -1 + 0.085 * Math.cos(ca),
      cy = -0.42 + 0.085 * Math.sin(ca),
      kx = -0.99,
      ky = cy + Math.sqrt(0.16 - (kx - cx) ** 2);
    rod.g.position.x = cx;
    rod.g.position.y = cy;
    rod.g.rotation.z = Math.atan2(ky - cy, kx - cx);
    claw.g.position.x = kx;
    claw.g.position.y = ky;
    lens.g.position.z = lens.o.z + lens.ex * e * 1.5 + (S.focus - 0.5) * 0.34 + S.proj * 0.12;
    const io = cl(S.iris, -0.02, 1.08),
      d = lerp(0.0, 0.285, io * (0.72 + 0.28 * S.proj));
    blades.forEach((b, i) => {
      b.g.rotation.set(0, 0, b.a + io * 0.7);
      b.g.rotateY(0.035);
      const a = b.a + io * 0.7 + PI / 2;
      b.g.position.x = Math.cos(a) * d;
      b.g.position.y = Math.sin(a) * d;
      b.g.position.z = 0.735 + b.ex * e * 1.5;
    });
    petals.forEach((p) => {
      const o = S.proj * 0.13 + (1 - io) * -0.0;
      p.g.position.x = Math.cos(p.a) * o;
      p.g.position.y = Math.sin(p.a) * o;
      p.g.rotation.z = (1 - io) * 0.22 + S.proj * 0.3;
    });
    lens.shell.g.rotation.z = -dr * 0.6;
    // light
    const pr = ss(0, 1, S.proj),
      a = cl(io);
    pu.t.value = t;
    pu.mx.value = S.mix;
    pu.blur.value = Math.abs(S.focus - 0.5) * 2;
    pu.al.value = lerp((S.mem == 1 ? 0.3 : 0.6) * a, (0.3 + 0.4 * a) * (S.mem == 0 ? 0.5 : 0.85), pr);
    cloud.position.z = lerp(0.36, 4.7, pr);
    const sc = lerp(0.25, 1.72, pr);
    cloud.scale.setScalar(sc);
    cloud.rotation.set((1 - pr) * (S.mem == 1 ? 0.75 : 0.12), still ? 0.4 : t * 0.16, 0);
    pu.size.value = lerp(0.75, 1.35, pr);
    beam.material.uniforms.i.value = pr * a * (0.93 + 0.07 * Math.sin(t * 31));
    beam.visible = pr > 0.01;
    flare.material.opacity = pr * a * 0.6;
    flare.material.color.copy(pu.cb.value);
    const w = cloud.getWorldPosition(V());
    memLight.position.copy(w).lerp(lens.g.getWorldPosition(V()), 0.35);
    memLight.color.copy(pu.cb.value);
    memLight.intensity = pr * (5 + 6 * a);
    const ev = lerp(1.15, 0.35, pr);
    for (const m in M) M[m].envMapIntensity = ev;
    decals.forEach((d) => (d.userData.lit.envMapIntensity = ev));
    key.intensity = lerp(2.1, 0.4, pr);
  }

  cloud.layers.set(1);
  beam.layers.set(1);
  flare.layers.set(1);
  label();
  return {
    holder,
    key,
    root,
    S,
    step,
    advance,
    label,
    idx,
    mems,
    pu,
    cl,
    thud,
    setUser(v) {
      S.user = v;
      S.hunt = 0;
    },
    sound(on) {
      sound = on;
      if (!on) return;
      try {
        if (!ac) {
          ac = new (window.AudioContext || webkitAudioContext)();
          nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
          const d = nb.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        ac.resume();
        thud();
      } catch (x) {}
    },
  };
}
