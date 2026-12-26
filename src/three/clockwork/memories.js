// The fourteen records, as they stand in the Memory Archive, and the pictures that go inside the orb.
import * as THREE from '../../vendor/three.module.min.js';
const TAU = Math.PI * 2;
export const RECORDS = []; // filled from records/all.json by piece.js

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV'];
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
  k.addColorStop(0, '#7a4a26');
  k.addColorStop(0.6, '#3a2015');
  k.addColorStop(1, '#160c08');
  g.fillStyle = k;
  g.fillRect(0, 0, 1024, 1024);
  g.translate(512, 512);
  g.strokeStyle = g.fillStyle = '#f0d294';
  g.lineWidth = 5;
  g.save();
  MOTIF[r.code]?.(g);
  g.restore();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = '#1a0d07';
  g.shadowBlur = 40;
  let s = 230;
  g.font = `600 ${s}px Cinzel, serif`;
  s = Math.min(230, (230 * 560) / g.measureText(r.big).width);
  g.font = `600 ${s}px Cinzel, serif`;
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
// the face of a record's pod: black enamel, a scale, its numeral and code
export function face(i) {
  const [c, g] = canvas(256),
    r = RECORDS[i];
  g.fillStyle = '#0f0d0b';
  g.fillRect(0, 0, 256, 256);
  g.translate(128, 128);
  g.strokeStyle = g.fillStyle = '#ecd6a2';
  g.lineWidth = 2.5;
  for (let k = 0; k < 48; k++) line(g, k % 4 ? 108 : 98, 118, (k / 48) * TAU);
  g.beginPath();
  g.arc(0, 0, 92, 0, TAU);
  g.stroke();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 66px Cinzel, serif';
  g.fillText(r.code, 0, -4);
  g.font = '600 27px Cinzel, serif';
  g.fillStyle = '#c79a52';
  g.fillText(ROMAN[i], 0, 50);
  g.fillText('·', 0, -52);
  return asTex(c);
}
