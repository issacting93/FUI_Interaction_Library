/**
 * The drawings behind <fui-blueprint>. Geometry comes path for path from Zac's own sheets: the Orbital Iris Core component
 * library (CORE-01-A) and the Articulated Gripper Claw (GRP-07-C). Only paint was changed, to classes the component themes.
 * Every function takes `amount` (0..1) and returns SVG markup; __ID__ is replaced with an id unique to the instance.
 */
function octPoints(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i + Math.PI / 8;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}
function hexBoltSvg(cx, cy, r = 4) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return `<polygon points="${pts.join(' ')}" class="sec bg"/><circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(r * 0.42).toFixed(2)}" class="fine"/>`;
}
function radialTicksSvg(cx, cy, rIn, rOut, stepDeg = 5, majorStep = 15) {
  let out = '';
  for (let deg = 0; deg < 360; deg += stepDeg) {
    const rad = (deg * Math.PI) / 180;
    const isMaj = deg % majorStep === 0;
    const isQuad = deg % 90 === 0;
    const r2 = isQuad ? rOut + 7 : isMaj ? rOut + 4 : rOut;
    const cls = isMaj ? 'sec' : 'fine';
    out += `<line x1="${(cx + rIn * Math.cos(rad)).toFixed(2)}" y1="${(cy + rIn * Math.sin(rad)).toFixed(2)}" x2="${(cx + r2 * Math.cos(rad)).toFixed(2)}" y2="${(cy + r2 * Math.sin(rad)).toFixed(2)}" class="${cls}"/>`;
  }
  return out;
}
function housing(amount) {
  let bolts = '';
  // Outer octagonal perimeter bolts (16)
  for (let i = 0; i < 16; i++) {
    const a = (i * 22.5 * Math.PI) / 180 + Math.PI / 16;
    bolts += hexBoltSvg(250 + 186 * Math.cos(a), 250 + 186 * Math.sin(a), 4.2);
  }
  // Inner containment ring bolts (12)
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    bolts += hexBoltSvg(250 + 142 * Math.cos(a), 250 + 142 * Math.sin(a), 3.4);
  }
  // 8 Corner gusset struts
  let gussets = '';
  for (let i = 0; i < 8; i++) {
    const deg = i * 45 + 22.5;
    gussets += `
      <g transform="rotate(${deg} 250 250)">
        <path d="M 240 48 L 260 48 L 256 92 L 244 92 Z" class="prim"/>
        <line x1="250" y1="52" x2="250" y2="88" class="fine"/>
        <rect x="234" y="64" width="32" height="12" rx="1" class="sec bg"/>
        ${hexBoltSvg(241, 70, 2.5)}
        ${hexBoltSvg(259, 70, 2.5)}
      </g>`;
  }
  return `
    <g>
      <line x1="18" y1="250" x2="482" y2="250" class="axis"/>
      <line x1="250" y1="18" x2="250" y2="482" class="axis"/>
      <polygon points="${octPoints(250, 250, 224)}" class="hull"/>
      <polygon points="${octPoints(250, 250, 212)}" class="prim"/>
      <polygon points="${octPoints(250, 250, 198)}" class="sec"/>
      <circle cx="250" cy="250" r="168" class="hull"/>
      <circle cx="250" cy="250" r="158" class="sec"/>
      <circle cx="250" cy="250" r="150" class="fine"/>
      <circle cx="250" cy="250" r="132" class="hull"/>
      <circle cx="250" cy="250" r="124" class="sec"/>
      ${gussets}
      ${bolts}
    </g>
    <g class="notes">
      <path d="M 384 114 L 414 78 L 468 78" class="dim"/>
      <circle cx="384" cy="114" r="2.2" class="prim"/>
      <text x="418" y="73" class="mic">ARMOR FLANGE</text>
      <path d="M 358 312 L 406 346 L 468 346" class="dim"/>
      <circle cx="358" cy="312" r="2.2" class="prim"/>
      <text x="410" y="341" class="mic">CONTAINMENT</text>
      <text x="250" y="486" text-anchor="middle" class="num">Ø 448.0 MM OUTER OCTAGON</text>
    </g>`;
}
function blades(amount) {
  let blades = '';
  let slots = '';
  for (let i = 0; i < 12; i++) {
    const deg = i * 30;
    blades += `
      <g transform="rotate(${deg} 250 250)">
        <g transform="rotate(${(-34 * amount).toFixed(2)} 250 108)"><path d="M 250 96 C 318 106, 354 174, 304 226 C 288 182, 266 138, 250 96 Z" class="prim bg"/>
        <path d="M 255 106 C 306 118, 336 172, 300 212" class="sec"/>
        <path d="M 259 116 C 296 128, 318 168, 294 198" class="fine"/>
        </g>${hexBoltSvg(250, 108, 4.2)}
      </g>`;
    slots += `
      <g transform="rotate(${deg + 15} 250 250)">
        <path d="M 244 74 L 256 74 L 254 88 L 246 88 Z" class="sec"/>
      </g>`;
  }
  return `
    <g>
      <line x1="20" y1="250" x2="480" y2="250" class="axis"/>
      <line x1="250" y1="20" x2="250" y2="480" class="axis"/>
      <circle cx="250" cy="250" r="184" class="dash"/>
      <circle cx="250" cy="250" r="168" class="hull"/>
      <circle cx="250" cy="250" r="154" class="sec"/>
      ${slots}
      ${blades}
      <circle cx="250" cy="250" r="56" class="fine" stroke-dasharray="4 3"/>
    </g>
    <g class="notes">
      <line x1="76" y1="250" x2="424" y2="250" class="dim" marker-start="url(#__ID__arrow)" marker-end="url(#__ID__arrow)"/>
      <rect x="192" y="241" width="116" height="18" class="paper"/>
      <text x="250" y="253" text-anchor="middle" class="num">MAX Ø 420.0 MM</text>
      <path d="M 304 128 L 352 72 L 456 72" class="dim"/>
      <circle cx="304" cy="128" r="2.2" class="prim"/>
      <text x="358" y="67" class="mic">12× SHUTTER BLADE</text>
    </g>`;
}
function bearing(amount) {
  let balls = '';
  for (let i = 0; i < 24; i++) {
    const a = ((i + amount * 6) * 15 * Math.PI) / 180;
    const bx = 250 + 146 * Math.cos(a);
    const by = 250 + 146 * Math.sin(a);
    balls += `<circle cx="${bx.toFixed(2)}" cy="${by.toFixed(2)}" r="6.2" class="prim bg"/><circle cx="${bx.toFixed(2)}" cy="${by.toFixed(2)}" r="2.4" class="fine"/>`;
  }
  let degLabels = '';
  for (let deg = 0; deg < 360; deg += 45) {
    const rad = ((deg - 90) * Math.PI) / 180;
    const lx = 250 + 206 * Math.cos(rad);
    const ly = 250 + 206 * Math.sin(rad) + 3;
    degLabels += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" class="mic">${deg}°</text>`;
  }
  return `
    <g>
      <line x1="16" y1="250" x2="484" y2="250" class="axis"/>
      <line x1="250" y1="16" x2="250" y2="484" class="axis"/>
      <circle cx="250" cy="250" r="192" class="hull"/>
      <circle cx="250" cy="250" r="184" class="sec"/>
      <circle cx="250" cy="250" r="162" class="hull"/>
      <circle cx="250" cy="250" r="154" class="fine"/>
      <circle cx="250" cy="250" r="138" class="fine"/>
      <circle cx="250" cy="250" r="130" class="hull"/>
      <circle cx="250" cy="250" r="118" class="sec"/>
      ${radialTicksSvg(250, 250, 162, 174, 5, 15)}
      <g transform="rotate(${(180 * amount).toFixed(2)} 250 250)">${radialTicksSvg(250, 250, 118, 128, 10, 30)}<path class="live" d="M250 126l-6 12h12z"/></g>
      ${balls}
    </g>
    <g class="notes">
      ${degLabels}
      <text x="250" y="486" text-anchor="middle" class="num">24-BALL BEARING RACEWAY // 5° &amp; 15° SCALE</text>
    </g>`;
}
function manifold(amount) {
  let manifolds = '';
  for (let i = 0; i < 4; i++) {
    const deg = i * 90;
    manifolds += `
      <g transform="rotate(${deg} 250 250)">
        <!-- Twin curved hydraulic lines -->
        <path d="M 118 250 C 118 168, 168 118, 250 118" class="hull"/>
        <path d="M 130 250 C 130 175, 175 130, 250 130" class="prim"/>
        <!-- Junction block at cardinal -->
        <rect x="234" y="106" width="32" height="36" rx="3" class="hull bg"/>
        ${hexBoltSvg(242, 114, 2.5)}
        ${hexBoltSvg(258, 114, 2.5)}
        ${hexBoltSvg(242, 134, 2.5)}
        ${hexBoltSvg(258, 134, 2.5)}
        <!-- Clamps along arc -->
        <g transform="rotate(-45 250 250)">
          <rect x="242" y="110" width="16" height="28" rx="1" class="sec bg"/>
          <circle cx="250" cy="124" r="3" class="prim"/>
          <!-- Sensor tap node -->
          <line x1="250" y1="110" x2="250" y2="80" class="prim"/>
          <circle cx="250" cy="72" r="8" class="hull bg"/>
          <circle cx="250" cy="72" r="3.2" class="sec"/>
        </g>
      </g>`;
  }
  return `
    <g>
      <line x1="18" y1="250" x2="482" y2="250" class="axis"/>
      <line x1="250" y1="18" x2="250" y2="482" class="axis"/>
      <circle cx="250" cy="250" r="132" class="dash"/>
      <circle cx="250" cy="250" r="86" class="fine"/>
      ${manifolds}
    </g>
    <g class="notes">
      <path d="M 380 120 L 414 82 L 474 82" class="dim"/>
      <circle cx="380" cy="120" r="2.2" class="prim"/>
      <text x="418" y="77" class="mic">SENSOR TAP</text>
      <text x="250" y="484" text-anchor="middle" class="num">TWIN-LINE HYDRAULIC MANIFOLD LOOP</text>
    </g>`;
}
function driveSection(amount) {
  return `
    <g>
      <!-- Section Centerline -->
      <line x1="30" y1="250" x2="470" y2="250" class="axis"/>
      <line x1="250" y1="40" x2="250" y2="460" class="axis"/>

      <!-- Upper Housing Block (Hatched 45°) -->
      <path d="M 90 100 L 410 100 L 410 155 L 340 155 L 340 185 L 180 185 L 180 155 L 90 155 Z" class="hatch"/>
      <!-- Lower Housing Block (Hatched 45°) -->
      <path d="M 90 345 L 180 345 L 180 315 L 340 315 L 340 345 L 410 345 L 410 400 L 90 400 Z" class="hatch"/>

      <!-- Stacked Bearing Races (Upper & Lower) -->
      <rect x="192" y="185" width="44" height="32" class="hull bg"/>
      <circle cx="214" cy="201" r="10" class="prim"/>
      <rect x="284" y="185" width="44" height="32" class="hull bg"/>
      <circle cx="306" cy="201" r="10" class="prim"/>

      <rect x="192" y="283" width="44" height="32" class="hull bg"/>
      <circle cx="214" cy="299" r="10" class="prim"/>
      <rect x="284" y="283" width="44" height="32" class="hull bg"/>
      <circle cx="306" cy="299" r="10" class="prim"/>

      <!-- Central Drive Shaft -->
      <rect x="108" y="226" width="284" height="48" class="hatch back"/>
      <rect x="64" y="236" width="44" height="28" class="hull bg"/>
      <rect x="392" y="236" width="44" height="28" class="hull bg"/>

      <!-- Angled Iris Blade Cross-Section -->
      <path d="M 118 155 L 154 226 L 136 226 L 98 155 Z" class="hull bg"/>
      <path d="M 136 274 L 154 274 L 118 345 L 98 345 Z" class="hull bg"/>
    </g>
    <g class="notes">
      <text x="250" y="54" text-anchor="middle" class="lbl">SECTION A-A: IRIS BLADE DRIVE MECHANISM</text>
      <path d="M 214 201 L 178 78 L 88 78" class="dim"/>
      <text x="84" y="75" text-anchor="end" class="mic">THRUST RACE</text>
      <path d="M 306 250 L 348 206 L 456 206" class="dim"/>
      <text x="456" y="201" text-anchor="end" class="mic">DRIVE SHAFT</text>
      <text x="250" y="476" text-anchor="middle" class="num">SCALE 1:1 // HATCH: ISO-45°</text>
    </g>`;
}
function pistonSection(amount) {
  return `
    <g>
      <line x1="250" y1="30" x2="250" y2="470" class="axis"/>
      <line x1="90" y1="250" x2="410" y2="250" class="axis"/>

      <!-- Left & Right Cylinder Walls (Hatched) -->
      <path d="M 155 110 L 200 110 L 200 140 L 185 140 L 185 360 L 200 360 L 200 390 L 155 390 Z" class="hatch"/>
      <path d="M 300 110 L 345 110 L 345 390 L 300 390 L 300 360 L 315 360 L 315 140 L 300 140 Z" class="hatch"/>

      <!-- Bottom End Cap -->
      <rect x="155" y="390" width="190" height="28" class="hatch back"/>
      <circle cx="250" cy="434" r="16" class="hull bg"/>
      <circle cx="250" cy="434" r="7" class="prim"/>

      <!-- Seal Glands (Top) -->
      <rect x="200" y="110" width="26" height="30" class="hull bg"/>
      <rect x="274" y="110" width="26" height="30" class="hull bg"/>

      <g transform="translate(0 ${(66 * amount).toFixed(1)})"><!-- Piston Head & Rod -->
      <rect x="226" y="48" width="48" height="202" class="hull bg"/>
      <line x1="238" y1="48" x2="238" y2="250" class="fine"/>
      <line x1="262" y1="48" x2="262" y2="250" class="fine"/>
      <rect x="185" y="250" width="130" height="44" class="hatch back"/>
      <line x1="185" y1="262" x2="315" y2="262" class="prim"/>
      <line x1="185" y1="282" x2="315" y2="282" class="prim"/>

      </g><!-- Side Port Bosses -->
      <rect x="115" y="160" width="40" height="24" class="prim bg"/>
      <rect x="345" y="320" width="40" height="24" class="prim bg"/>
    </g>
    <g class="notes">
      <text x="250" y="28" text-anchor="middle" class="lbl">SECTION B-B: ACTUATOR PISTON ASSEMBLY</text>
      <!-- Dimension 45 -->
      <line x1="155" y1="84" x2="345" y2="84" class="dim" marker-start="url(#__ID__arrow)" marker-end="url(#__ID__arrow)"/>
      <text x="250" y="79" text-anchor="middle" class="num">45</text>
      <!-- Dimension 20 -->
      <line x1="378" y1="250" x2="378" y2="294" class="dim" marker-start="url(#__ID__arrow)" marker-end="url(#__ID__arrow)"/>
      <text x="392" y="275" class="num">20</text>
      <!-- Dimension 4 -->
      <line x1="378" y1="110" x2="378" y2="140" class="dim" marker-start="url(#__ID__arrow)" marker-end="url(#__ID__arrow)"/>
      <text x="392" y="128" class="num">4</text>
    </g>`;
}
function cutaway(amount) {
  let isoBlades = '';
  for (let i = 0; i < 8; i++) {
    const a = (i * 45 * Math.PI) / 180;
    const x1 = 250 + 110 * Math.cos(a);
    const y1 = 225 + 64 * Math.sin(a);
    const x2 = 250 + 44 * Math.cos(a + 0.85);
    const y2 = 225 + 26 * Math.sin(a + 0.85);
    isoBlades += `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${(250 + 88 * Math.cos(a + 0.45)).toFixed(1)} ${(225 + 52 * Math.sin(a + 0.45)).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" class="prim"/>`;
  }
  return `
    <g>
      <!-- Iso vertical axis -->
      <line x1="250" y1="60" x2="250" y2="440" class="axis"/>
      <!-- Back/Bottom Octagonal Base Depth -->
      <ellipse cx="250" cy="285" rx="188" ry="108" class="dash"/>
      <path d="M 62 225 L 62 285 A 188 108 0 0 0 438 285 L 438 225" class="hull"/>
      <!-- Side Rib Lines -->
      <line x1="117" y1="301" x2="117" y2="361" class="sec"/>
      <line x1="250" y1="333" x2="250" y2="393" class="prim"/>
      <line x1="383" y1="301" x2="383" y2="361" class="sec"/>
      <!-- Top Face Outer & Inner Rings -->
      <ellipse cx="250" cy="225" rx="188" ry="108" class="hull bg"/>
      <ellipse cx="250" cy="225" rx="166" ry="95" class="sec"/>
      <ellipse cx="250" cy="225" rx="134" ry="77" class="hull"/>
      <ellipse cx="250" cy="225" rx="112" ry="65" class="prim"/>
      <!-- Cutaway depth wall inside aperture -->
      <path d="M 138 225 A 112 65 0 0 1 362 225 L 362 252 A 112 65 0 0 0 138 252 Z" class="hatch"/>
      ${isoBlades}
      <ellipse cx="250" cy="225" rx="44" ry="26" class="prim bg"/>
    </g>
    <g class="notes">
      <text x="250" y="54" text-anchor="middle" class="lbl">ISOMETRIC REFERENCE VIEW (3D AXONOMETRIC)</text>
      <path d="M 382 150 L 420 112 L 472 112" class="dim"/>
      <circle cx="382" cy="150" r="2.2" class="prim"/>
      <text x="424" y="107" class="mic">HOUSING DEPTH</text>
      <text x="250" y="476" text-anchor="middle" class="num">SCALE 1:1 // CUTAWAY PROJECTION</text>
    </g>`;
}
function ram(amount, cx = 250, cy = 250, scale = 1, rotDeg = 0) {
  return `
    <g transform="translate(${cx},${cy}) rotate(${rotDeg}) scale(${scale})">
      <!-- Left Clevis Mount -->
      <path d="M -185 -18 L -145 -18 L -145 18 L -185 18 Z" class="hull bg"/>
      <circle cx="-168" cy="0" r="10" class="prim"/>
      <circle cx="-168" cy="0" r="4.5" class="sec"/>
      <!-- Piston Rod --><g transform="translate(${(-58 * (1 - amount)).toFixed(1)} 0)">
      <rect x="52" y="-11" width="92" height="22" class="prim bg"/>
      <line x1="52" y1="-6" x2="144" y2="-6" class="fine"/>
      <line x1="52" y1="6" x2="144" y2="6" class="fine"/>
      <!-- Right Eye / Pin Clevis -->
      <path d="M 144 -16 L 178 -16 A 16 16 0 0 1 178 16 L 144 16 Z" class="hull bg"/>
      <circle cx="174" cy="0" r="8" class="prim"/><circle cx="174" cy="0" r="3" class="live"/></g>
            <!-- Cylinder Barrel -->
      <rect x="-136" y="-28" width="164" height="56" rx="4" class="hull bg"/>
      <rect x="-128" y="-22" width="148" height="44" rx="2" class="sec"/>
      <line x1="-128" y1="0" x2="20" y2="0" class="fine"/>
      <!-- Tie-rods / Cooling Ribs -->
      <rect x="-112" y="-34" width="116" height="6" rx="1" class="prim bg"/>
      <rect x="-112" y="28" width="116" height="6" rx="1" class="prim bg"/>
      <line x1="-88" y1="-28" x2="-88" y2="28" class="fine"/>
      <line x1="-44" y1="-28" x2="-44" y2="28" class="fine"/>
      <line x1="-4" y1="-28" x2="-4" y2="28" class="fine"/>
      <!-- Pressure Ports -->
      <rect x="-108" y="-46" width="18" height="12" class="prim bg"/>
      <rect x="-18" y="-46" width="18" height="12" class="prim bg"/>
      <!-- Gland Seal Collar -->
      <rect x="28" y="-24" width="24" height="48" rx="2" class="hull bg"/>
      ${hexBoltSvg(40, -14, 3.2)}
      ${hexBoltSvg(40, 14, 3.2)}
      
    </g>`;
}
function actuatorRing(amount) {
  let s = '<circle cx="250" cy="250" r="142" class="dash"/><circle cx="250" cy="250" r="84" class="sec"/>';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    s += ram(amount, 250 + 138 * Math.cos(a), 250 + 138 * Math.sin(a), 0.42, i * 45);
  }
  return (
    s +
    '<g class="notes"><text x="250" y="484" text-anchor="middle" class="num">8 RADIAL ACTUATORS, 45° APART</text></g>'
  );
}
const actuator = (amount) =>
  ram(amount) +
  `<g class="notes"><text x="250" y="344" text-anchor="middle" class="num">STROKE 145 MM, 342 MM OVERALL</text><path d="M 151 204 L 151 168 L 210 168" class="dim"/><text x="215" y="171" class="mic">PRESSURE PORTS (A/B)</text><path d="M 290 226 L 312 196 L 420 196" class="dim"/><text x="318" y="191" class="mic">GLAND SEAL COLLAR</text></g>`;

// ---- the gripper sheet was drawn with DOM calls; this is the same small API writing strings
class Tag {
  constructor(tag, attrs) {
    this.tag = tag;
    this.attrs = attrs;
    this.kids = [];
  }
  setAttribute(k, v) {
    this.attrs[k] = v;
  }
  toString() {
    return `<${this.tag}${Object.entries(this.attrs)
      .map(([k, v]) => ` ${k}="${typeof v === 'number' ? +v.toFixed(2) : v}"`)
      .join('')}>${this.kids.join('')}</${this.tag}>`;
  }
}
function el(tag, attrs = {}, parent = null) {
  const n = new Tag(tag, attrs);
  parent?.kids.push(n);
  return n;
}
const g = (attrs, p) => el('g', attrs, p);
const line = (p, x1, y1, x2, y2, cls = 'prim') => el('line', { x1, y1, x2, y2, class: cls }, p);
const rect = (p, x, y, w, h, cls = 'prim', rx = 0) => el('rect', { x, y, width: w, height: h, rx, class: cls }, p);
const circ = (p, cx, cy, r, cls = 'prim') => el('circle', { cx, cy, r, class: cls }, p);
const path = (p, d, cls = 'prim') => el('path', { d, class: cls }, p);
function txt(p, x, y, content, cls = 'mic', anchor = 'start') {
  const t = el('text', { x, y, class: cls, 'text-anchor': anchor }, p);
  t.kids.push(content);
  return t;
}
function chamferPath(x, y, w, h, c) {
  return `M ${x + c} ${y} L ${x + w - c} ${y} L ${x + w} ${y + c} L ${x + w} ${y + h - c} L ${x + w - c} ${y + h} L ${x + c} ${y + h} L ${x} ${y + h - c} L ${x} ${y + c} Z`;
}
function hexBolt(p, cx, cy, r = 5) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  el('polygon', { points: pts.join(' '), class: 'sec bg' }, p);
  circ(p, cx, cy, r * 0.42, 'fine');
}
function radialTicks(p, cx, cy, rIn, rOut, count, majEvery = 3) {
  for (let i = 0; i < count; i++) {
    const a = (2 * Math.PI * i) / count;
    const isMaj = i % majEvery === 0;
    line(
      p,
      cx + rIn * Math.cos(a),
      cy + rIn * Math.sin(a),
      cx + (isMaj ? rOut + 4 : rOut) * Math.cos(a),
      cy + (isMaj ? rOut + 4 : rOut) * Math.sin(a),
      isMaj ? 'sec' : 'fine',
    );
  }
}
function dimLine(p, x1, y1, x2, y2, label) {
  el(
    'line',
    { x1, y1, x2, y2, class: 'dim', 'marker-start': 'url(#__ID__arrow)', 'marker-end': 'url(#__ID__arrow)' },
    p,
  );
  const mx = (x1 + x2) / 2,
    my = (y1 + y2) / 2;
  if (Math.abs(y2 - y1) > Math.abs(x2 - x1)) {
    const t = txt(p, mx - 8, my, label, 'num', 'middle');
    t.setAttribute('transform', `rotate(-90 ${mx - 8} ${my})`);
  } else {
    txt(p, mx, my - 5, label, 'num', 'middle');
  }
}
function callout(p, x1, y1, x2, y2, x3, label) {
  path(p, `M ${x1} ${y1} L ${x2} ${y2} L ${x3} ${y2}`, 'dim');
  circ(p, x1, y1, 2.4, 'prim');
  txt(p, x3 + (x3 >= x2 ? 5 : -5), y2 + 3, label, 'lbl', x3 >= x2 ? 'start' : 'end');
}

function gripper(amount) {
  const root = new Tag('g', {}),
    layer = () => el('g', {}, root);
  // Main Gripper Coordinate Center
  const CX = 760,
    CY = 580;

  // =====================================================================
  // (1) HEAVY CHAMFERED OUTER ARMOR HOUSING & MOUNTING FLANGES
  // =====================================================================
  const lHousing = layer('layer-housing');
  line(lHousing, 220, CY, 1280, CY, 'axis');
  line(lHousing, CX, 140, CX, 1020, 'axis');

  // Outer & inner chamfered armor shell
  path(lHousing, chamferPath(340, 210, 760, 740, 46), 'hull');
  path(lHousing, chamferPath(358, 228, 724, 704, 38), 'prim');
  path(lHousing, chamferPath(374, 244, 692, 672, 32), 'sec');
  path(lHousing, chamferPath(388, 258, 664, 644, 26), 'fine');

  // Recessed corner gussets
  const corners = [
    [340, 210, 1, 1],
    [1100, 210, -1, 1],
    [340, 950, 1, -1],
    [1100, 950, -1, -1],
  ];
  corners.forEach(([x, y, sx, sy]) => {
    const cg = g({ transform: `translate(${x},${y}) scale(${sx},${sy})` }, lHousing);
    path(cg, 'M 46 0 L 142 0 L 122 24 L 56 24 L 24 56 L 24 122 L 0 142 L 0 46 Z', 'hatch');
    hexBolt(cg, 42, 42, 7.5);
    hexBolt(cg, 88, 12, 4.2);
    hexBolt(cg, 12, 88, 4.2);
  });

  // Right Rear Structural Bulkhead Mounting Flange
  rect(lHousing, 960, 290, 122, 580, 'hull bg', 4);
  rect(lHousing, 976, 308, 90, 544, 'sec');
  for (let y = 330; y <= 830; y += 50) {
    hexBolt(lHousing, 1021, y, 5.5);
  }
  // Ribbed bulkhead cutouts
  rect(lHousing, 984, 355, 22, 160, 'hatch back');
  rect(lHousing, 984, 645, 22, 160, 'hatch back');

  // Left jaw aperture opening frame
  rect(lHousing, 326, 420, 32, 320, 'hull bg', 2);
  line(lHousing, 340, 420, 340, 740, 'sec');

  // Top & Bottom mounting flange ears
  [210, 926].forEach((fy) => {
    rect(lHousing, 580, fy - (fy === 210 ? 24 : 0), 280, 24, 'hull bg', 2);
    for (let bx = 610; bx <= 830; bx += 55) hexBolt(lHousing, bx, fy + (fy === 210 ? -12 : 12), 4.5);
  });

  // =====================================================================
  // (3) CENTRAL HYDRAULIC PISTON RAM & CONDUIT HOSES
  // =====================================================================
  const lConduits = layer('layer-conduits');
  // Twin flexible conduit hoses looping from bulkhead to actuator manifold
  [-1, 1].forEach((s) => {
    const yOff = s * 112;
    path(lConduits, `M 960 ${CY + yOff} C 890 ${CY + yOff}, 880 ${CY + s * 64}, 810 ${CY + s * 64}`, 'hull');
    path(
      lConduits,
      `M 960 ${CY + yOff + s * 14} C 896 ${CY + yOff + s * 14}, 886 ${CY + s * 78}, 810 ${CY + s * 78}`,
      'prim',
    );
    // Hose clamps
    rect(lConduits, 892, CY + s * 74 - 12, 14, 24, 'sec bg', 1);
    hexBolt(lConduits, 960, CY + yOff + s * 7, 6);
  });

  const lRam = layer('layer-ram');
  // Hydraulic cylinder housing
  rect(lRam, 730, CY - 56, 230, 112, 'hull bg', 5);
  rect(lRam, 744, CY - 44, 202, 88, 'sec', 2);
  // Cooling fins along barrel
  for (let x = 768; x <= 924; x += 18) {
    line(lRam, x, CY - 56, x, CY - 44, 'prim');
    line(lRam, x, CY + 44, x, CY + 56, 'prim');
  }
  // Gland seal collar
  rect(lRam, 692, CY - 48, 38, 96, 'hull bg', 3);
  hexBolt(lRam, 711, CY - 32, 4.5);
  hexBolt(lRam, 711, CY + 32, 4.5);
  // Chrome piston rod and yoke: they slide so the struts keep their length as the jaws turn
  const turn = (9.5 * amount * Math.PI) / 180,
    dx0 = 568 - 760,
    dy0 = 156 - 185;
  const pin = {
    x: 760 + dx0 * Math.cos(turn) - dy0 * Math.sin(turn),
    y: 185 + dx0 * Math.sin(turn) + dy0 * Math.cos(turn),
  };
  const yoke = pin.x - Math.sqrt(Math.max(0, 128.4 ** 2 - (pin.y - 28) ** 2));
  // Chrome piston rod connecting to jaw yoke
  rect(lRam, yoke, CY - 22, 692 - yoke, 44, 'hull bg');
  line(lRam, yoke, CY - 12, 692, CY - 12, 'fine');
  line(lRam, yoke, CY + 12, 692, CY + 12, 'fine');
  // Front actuator yoke hub
  circ(lRam, yoke, CY, 36, 'hull bg');
  circ(lRam, yoke, CY, 22, 'prim');
  circ(lRam, yoke, CY, 10, 'live');
  radialTicks(lRam, yoke, CY, 22, 30, 16, 4);

  // =====================================================================
  // (2) DUAL ARTICULATED UPPER & LOWER PINCER JAWS (+ PHANTOM)
  // =====================================================================
  function drawJaw(parent, side, clsHull, clsPrim, isPhantom = false) {
    const jg = g({ transform: `translate(0,0)` }, parent);
    const pivotX = 760,
      pivotY = CY + side * 185;
    const rotDeg = isPhantom ? side * 18 : side * 9.5 * amount;
    const inner = g({ transform: `rotate(${rotDeg} ${pivotX} ${pivotY})` }, jg);

    // Main curved pincer jaw body
    const s = side;
    path(
      inner,
      `M ${pivotX + 26} ${pivotY} L ${pivotX - 42} ${pivotY + s * 38} L 540 ${CY + s * 195} L 392 ${CY + s * 98} L 424 ${CY + s * 58} L 552 ${CY + s * 138} L 690 ${pivotY - s * 28} Z`,
      isPhantom ? 'ghost' : clsHull,
    );

    if (!isPhantom) {
      // Internal structural bevel & rib
      path(inner, `M 692 ${pivotY - s * 8} L 548 ${CY + s * 168} L 428 ${CY + s * 88}`, clsPrim);
      // Beveled serrated grip jaw pad
      const pad = g({}, inner);
      path(pad, `M 424 ${CY + s * 58} L 512 ${CY + s * 112} L 498 ${CY + s * 128} L 410 ${CY + s * 74} Z`, 'hatch');
      // Serrated grip teeth
      for (let i = 0; i < 6; i++) {
        const tx = 428 + i * 13;
        const ty = CY + s * (61 + i * 8);
        path(pad, `M ${tx} ${ty} L ${tx - 4} ${ty - s * 9} L ${tx + 6} ${ty - s * 5}`, 'prim');
      }
      // Micro-rivets along jaw spine
      [
        [465, 118],
        [508, 148],
        [568, 174],
        [634, 176],
      ].forEach(([rx, ry]) => {
        circ(inner, rx, CY + s * ry, 2.4, 'sec');
      });
      hexBolt(inner, 568, CY + s * 156, 7);
      // Pivot clevis bearing housing
      circ(inner, pivotX, pivotY, 44, 'hull bg');
      circ(inner, pivotX, pivotY, 32, 'prim');
      circ(inner, pivotX, pivotY, 16, 'hull');
      circ(inner, pivotX, pivotY, 6, 'sec');
      radialTicks(inner, pivotX, pivotY, 32, 39, 18, 3);
    }
  }

  const lPhantom = layer('layer-phantom');
  drawJaw(lPhantom, -1, 'ghost', 'ghost', true);
  drawJaw(lPhantom, 1, 'ghost', 'ghost', true);

  const lJaws = layer('layer-jaws');
  drawJaw(lJaws, -1, 'hull bg', 'sec', false);
  drawJaw(lJaws, 1, 'hull bg', 'sec', false);

  // =====================================================================
  // (4) SIDE-MOUNTED TACTICAL SENSOR PODS & ALIGNMENT TICKS
  // =====================================================================
  const lSensors = layer('layer-sensors');
  [-1, 1].forEach((s) => {
    const sy = CY + s * 280;
    const sg = g({ transform: `translate(410, ${sy})` }, lSensors);
    rect(sg, 0, -24, 96, 48, 'hull bg', 4);
    circ(sg, 26, 0, 12, 'prim');
    circ(sg, 26, 0, 5, 'sec');
    rect(sg, 50, -12, 34, 24, 'sec', 2);
    for (let i = 0; i < 4; i++) line(sg, 56 + i * 7, -8, 56 + i * 7, 8, 'fine');
  });
  // Precision edge alignment ticks along aperture opening
  for (let ty = 435; ty <= 725; ty += 15) {
    line(lSensors, 326, ty, ty % 45 === 0 ? 314 : 320, ty, ty % 45 === 0 ? 'sec' : 'fine');
  }

  // Struts from the yoke to each jaw's pin
  [-1, 1].forEach((s) => {
    line(lJaws, yoke, CY + s * 28, pin.x, CY + s * pin.y, 'hull');
    circ(lJaws, yoke, CY + s * 28, 5, 'prim bg');
  });

  const notes = el('g', { class: 'notes' }, root);
  dimLine(notes, 340, 152, 1100, 152, '760 MM LONG');
  dimLine(notes, 278, 210, 278, 950, '740 MM HIGH');
  dimLine(notes, 392, 1012, 760, 1012, '368 MM REACH');
  callout(notes, 456, CY - 82, 390, 118, 120, 'SERRATED GRIP JAW');
  callout(notes, 845, CY - 42, 920, 120, 1180, 'HYDRAULIC RAM');
  callout(notes, 796, CY - 208, 910, 250, 1160, 'PIVOT BEARING');
  callout(notes, 1062, 740, 1140, 820, 1240, 'CHASSIS');
  callout(notes, 458, CY + 280, 380, 990, 120, 'SENSOR POD');
  return String(root);
}
function pivotSection() {
  const lSecAA = new Tag('g', {});

  const sg = g({ transform: 'translate(10, 20)' }, lSecAA);
  rect(sg, 0, 0, 480, 460, 'sec', 6);
  txt(sg, 240, 32, 'SECTION A-A: CLAW PIVOT PIN ASSEMBLY', 'lbl', 'middle');
  line(sg, 240, 56, 240, 416, 'axis');
  line(sg, 60, 236, 420, 236, 'axis');
  // Outer clevis walls (hatched)
  rect(sg, 96, 118, 288, 54, 'hatch');
  rect(sg, 96, 300, 288, 54, 'hatch');
  // Bearing races
  rect(sg, 148, 172, 184, 28, 'hull bg');
  rect(sg, 148, 272, 184, 28, 'hull bg');
  // Roller bearings
  for (let bx = 172; bx <= 308; bx += 34) {
    circ(sg, bx, 186, 10, 'prim');
    circ(sg, bx, 286, 10, 'prim');
  }
  // Central hardened pivot pin
  rect(sg, 184, 86, 112, 300, 'hatch back');
  rect(sg, 166, 86, 148, 22, 'hull bg');
  rect(sg, 166, 364, 148, 22, 'hull bg');
  dimLine(sg, 184, 418, 296, 418, 'Ø 48.0 MM PIN');
  txt(sg, 240, 444, 'ISO-45° HATCHING // HARDENED STEEL', 'mic', 'middle');

  return String(lSecAA);
}

const SQUARE = '0 0 500 500';
/** Part name to its viewBox, what it shows, and its drawing. `moves` says what `amount` does, if anything. */
export const PARTS = {
  housing: { box: SQUARE, title: 'Octagonal housing', draw: housing },
  blades: { box: SQUARE, title: 'Iris blades', moves: 'turns the blades on their pins', draw: blades },
  bearing: { box: SQUARE, title: 'Bearing ring', moves: 'rolls the balls and turns the inner scale', draw: bearing },
  actuator: { box: SQUARE, title: 'Actuator', moves: 'extends the rod', draw: actuator },
  'actuator-ring': { box: SQUARE, title: 'Ring of eight actuators', moves: 'extends the rods', draw: actuatorRing },
  manifold: { box: SQUARE, title: 'Manifold loop', draw: manifold },
  'drive-section': { box: SQUARE, title: 'Blade drive, section', draw: driveSection },
  'piston-section': { box: SQUARE, title: 'Piston, section', moves: 'moves the piston', draw: pistonSection },
  cutaway: { box: SQUARE, title: 'Iris core, cutaway', draw: cutaway },
  gripper: { box: '-80 90 1450 950', title: 'Gripper claw', moves: 'closes the jaws', draw: gripper },
  'pivot-section': { box: SQUARE, title: 'Claw pivot, section', draw: pivotSection },
};
