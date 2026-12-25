// The fourteen records, as they stand in the Memory Archive, and the pictures that go inside the orb.
import * as THREE from '../../vendor/three.module.min.js';
const TAU = Math.PI * 2;
export const RECORDS = []; // filled from records/all.json by piece.js

const canvas = (s) => {
  const c = document.createElement('canvas');
  c.width = c.height = s;
  return [c, c.getContext('2d')];
};
const asTex = (c) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

// records without a picture get an engraved plate built from their own headline figure
const MOTIF = {
  C18: (g) => {
    for (let i = 0; i < 180; i++) {
      const a = Math.PI + (i / 180) * Math.PI,
        r = i % 30 ? (i % 10 ? 372 : 350) : 325;
      line(g, r, 395, a);
    }
  },
  IOI: (g) => {
    for (let i = 0; i < 27; i++) {
      const a = -Math.PI / 2 + (i / 27) * TAU * 0.92;
      g.globalAlpha = 1 - i / 30;
      g.beginPath();
      g.arc(0, 0, 375, a, a + 0.15);
      g.lineWidth = 34;
      g.stroke();
    }
  },
  RRM: (g) => {
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.moveTo(0, 230 + i * 16);
        g.quadraticCurveTo(s * 130, 170 + i * 20, s * 300, 215 + i * 16);
        g.stroke();
      }
  },
  HCV: (g) => {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      line(g, 250, 390, a);
      g.beginPath();
      g.arc(390 * Math.cos(a), 390 * Math.sin(a), 18, 0, TAU);
      g.stroke();
    }
    g.beginPath();
    g.arc(0, 0, 390, 0, TAU);
    g.stroke();
  },
  STP: (g) => {
    g.beginPath();
    for (let i = 0; i < 9; i++) {
      g.lineTo(-330 + i * 75, 330 - i * 26);
      g.lineTo(-255 + i * 75, 330 - i * 26);
    }
    g.stroke();
  },
  SYM: (g) => {
    for (const s of [-1, 1])
      for (const r of [230, 262, 294]) {
        g.beginPath();
        g.arc(s * 95, 0, r, 0, TAU);
        g.stroke();
      }
  },
  HUD: (g) => {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU - Math.PI / 2;
      g.beginPath();
      g.arc(335 * Math.cos(a), 335 * Math.sin(a), 48, 0, TAU);
      g.stroke();
      for (let j = 0; j < i; j++) {
        const b = (j / 7) * TAU - Math.PI / 2;
        g.globalAlpha = 0.4;
        g.beginPath();
        g.moveTo(335 * Math.cos(a), 335 * Math.sin(a));
        g.lineTo(335 * Math.cos(b), 335 * Math.sin(b));
        g.stroke();
        g.globalAlpha = 1;
      }
    }
  },
  ECO: (g) => {
    for (let k = 0; k < 8; k++) {
      g.beginPath();
      for (let i = 0; i <= 120; i++) {
        const a = (i / 120) * TAU,
          r = 190 + k * 30 + Math.sin(a * 3 + k * 0.5) * 16 + Math.sin(a * 5 - k) * 9;
        g.lineTo(r * Math.cos(a), r * Math.sin(a));
      }
      g.stroke();
    }
  },
};
const line = (g, r0, r1, a) => {
  g.beginPath();
  g.moveTo(r0 * Math.cos(a), r0 * Math.sin(a));
  g.lineTo(r1 * Math.cos(a), r1 * Math.sin(a));
  g.stroke();
};
function plate(r) {
  const [c, g] = canvas(1024),
    k = g.createRadialGradient(512, 460, 30, 512, 512, 540);
  k.addColorStop(0, '#1d3a5c');
  k.addColorStop(0.6, '#0e1a30');
  k.addColorStop(1, '#04070e');
  g.fillStyle = k;
  g.fillRect(0, 0, 1024, 1024);
  g.translate(512, 512);
  g.strokeStyle = g.fillStyle = '#f4e2b8';
  g.lineWidth = 5;
  g.save();
  MOTIF[r.code]?.(g);
  g.restore();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = '#050a14';
  g.shadowBlur = 40;
  let s = 230;
  g.font = `400 ${s}px Marcellus, serif`;
  s = Math.min(230, (230 * 560) / g.measureText(r.big).width);
  g.font = `400 ${s}px Marcellus, serif`;
  for (let i = 0; i < 3; i++) g.fillText(r.big, 0, 10);
  return c;
}

// one texture per record, made the first time it is wanted
export function shelf(still) {
  const made = new Map();
  return (i) => {
    if (made.has(i)) return made.get(i);
    const r = RECORDS[i],
      src = r.vid || r.img,
      m = { tex: null, aspect: 1, video: null, plain: 0 };
    made.set(i, m);
    const fallback = () => {
      m.tex = asTex(plate(r));
      m.aspect = 1;
      m.plain = 1;
      m.video = null;
    };
    if (!src) fallback();
    else if (src.endsWith('mp4')) {
      const v = document.createElement('video');
      Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto', src });
      v.setAttribute('playsinline', '');
      m.video = v;
      fallback();
      m.video = v;
      if (still)
        v.addEventListener('loadedmetadata', () => {
          v.currentTime = 2;
        }); // with reduced motion, one still frame
      v.addEventListener('timeupdate', () => {
        if (m.plain === 0 || !v.currentTime) return;
        m.tex = new THREE.VideoTexture(v);
        m.tex.colorSpace = THREE.SRGBColorSpace;
        m.aspect = v.videoWidth / v.videoHeight;
        m.plain = 0;
      });
    } else {
      fallback();
      new THREE.TextureLoader().load(src, (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        m.tex = t;
        m.aspect = t.image.width / t.image.height;
        m.plain = 0;
      });
    }
    return m;
  };
}
// one plain line sign per record, drawn in a box from -1 to 1
const arc = (g, x, y, r, a = 0, b = TAU) => {
    g.beginPath();
    g.arc(x, y, r, a, b);
    g.stroke();
  },
  ln = (g, ...p) => {
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  },
  dot = (g, x, y, r) => {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  };
const SIGN = {
  PSC: (g) => {
    [0.35, 0.8, 0.55, 1.15].forEach((h, i) => ln(g, [-0.6 + i * 0.4, 0.6], [-0.6 + i * 0.4, 0.6 - h]));
  },
  CC4: (g) => {
    for (const y of [0.45, 0, -0.45]) ln(g, [-0.5, y + 0.3], [0, y - 0.1], [0.5, y + 0.3]);
  },
  EMB: (g) => {
    g.beginPath();
    g.moveTo(0, -0.85);
    g.bezierCurveTo(0.15, -0.3, 0.65, -0.1, 0.55, 0.35);
    g.bezierCurveTo(0.45, 0.85, -0.45, 0.85, -0.55, 0.35);
    g.bezierCurveTo(-0.6, 0.05, -0.3, -0.05, -0.25, -0.35);
    g.bezierCurveTo(-0.1, -0.3, 0, -0.5, 0, -0.85);
    g.stroke();
    arc(g, 0, 0.38, 0.18);
  },
  ARO: (g) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU,
        x = Math.cos(a) * 0.68,
        y = Math.sin(a) * 0.68;
      ln(g, [x * 0.3, y * 0.3], [x * 0.8, y * 0.8]);
      dot(g, x, y, 0.1);
    }
    dot(g, 0, 0, 0.17);
  },
  FRG: (g) => {
    const h = Array.from({ length: 7 }, (_, i) => [Math.sin((i / 6) * TAU) * 0.75, -Math.cos((i / 6) * TAU) * 0.75]);
    ln(g, ...h);
    for (const i of [1, 3, 5]) ln(g, [0, 0], h[i]);
  },
  REL: (g) => {
    g.beginPath();
    g.moveTo(-0.85, 0);
    g.quadraticCurveTo(0, -0.85, 0.85, 0);
    g.quadraticCurveTo(0, 0.85, -0.85, 0);
    g.stroke();
    arc(g, 0, 0, 0.27);
    dot(g, 0, 0, 0.1);
  },
  C18: (g) => {
    arc(g, 0, 0.3, 0.72, Math.PI, TAU);
    ln(g, [-0.72, 0.3], [0.72, 0.3]);
    ln(g, [0, 0.3], [0.38, -0.12]);
  },
  IOI: (g) => {
    arc(g, 0, 0, 0.7, -Math.PI / 2, Math.PI);
    ln(g, [0, -0.7], [0, 0], [-0.7, 0]);
  },
  RRM: (g) => {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(0, -0.35);
      g.quadraticCurveTo(s * 0.4, -0.65, s * 0.78, -0.42);
      g.lineTo(s * 0.78, 0.42);
      g.quadraticCurveTo(s * 0.4, 0.2, 0, 0.5);
      g.stroke();
    }
    ln(g, [0, -0.35], [0, 0.5]);
  },
  HCV: (g) => {
    arc(g, 0, -0.08, 0.58);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI;
      ln(g, [Math.cos(a) * 0.58, -0.08 + Math.sin(a) * 0.58], [-Math.cos(a) * 0.58, -0.08 - Math.sin(a) * 0.58]);
    }
    ln(g, [-0.4, 0.8], [0, -0.08], [0.4, 0.8]);
  },
  STP: (g) => {
    ln(g, [-0.7, 0.6], [-0.7, 0.25], [-0.25, 0.25], [-0.25, -0.12], [0.2, -0.12], [0.2, -0.5], [0.7, -0.5]);
  },
  SYM: (g) => {
    arc(g, -0.26, 0, 0.5);
    arc(g, 0.26, 0, 0.5);
  },
  HUD: (g) => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2;
      arc(g, Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.19);
    }
    dot(g, 0, 0, 0.1);
  },
  ECO: (g) => {
    for (const r of [0.24, 0.48, 0.74]) {
      g.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = (i / 60) * TAU,
          q = r * (1 + 0.13 * Math.sin(a * 3 + r * 4));
        g.lineTo(q * Math.cos(a), q * Math.sin(a));
      }
      g.stroke();
    }
  },
};
export function face(i) {
  const [c, g] = canvas(256);
  g.fillStyle = '#0a0f1c';
  g.beginPath();
  g.arc(128, 128, 127, 0, TAU);
  g.fill();
  g.translate(128, 128);
  g.scale(74, 74);
  g.strokeStyle = g.fillStyle = '#f4e2b8';
  g.lineWidth = 0.11;
  g.lineCap = g.lineJoin = 'round';
  SIGN[RECORDS[i].code](g);
  return asTex(c);
}
