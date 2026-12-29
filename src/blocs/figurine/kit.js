// Figurines en plastique arrondi : STYLE KIT du skill « roblox » de artemnovitckii/claude-animation-skills
// (MIT, voir LICENSE dans ce dossier). Extrait avec prise en charge des expressions 3D ; seuls le décor HyperFrames et les légendes
// ont été retirés. Une figurine mesure 5,2 unités et regarde vers +z. Les types sont dans kit.d.ts.
import * as THREE from 'three';

// ------------------------------------------------------------ maths
const D = Math.PI / 180, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (x) => 1 - (1 - clamp(x)) ** 3;
const easeIn = (x) => clamp(x) ** 2.4;
const back = (x) => { x = clamp(x) - 1; return 1 + 2.9 * x ** 3 + 1.9 * x ** 2; };                    // overshoots, then settles
const wobble = (a, f = 22, d = 6) => a > 0 ? Math.exp(-d * a) * Math.sin(f * a) : 0;                  // damped spring after an impact at a = 0
const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// a smooth curve through [time, value] keys; a value is a number or an array of numbers
function track(t, keys) {
  const n = keys.length, arr = Array.isArray(keys[0][1]);
  const V = (i) => arr ? keys[i][1] : [keys[i][1]];
  let out;
  if (t <= keys[0][0]) out = V(0); else if (t >= keys[n - 1][0]) out = V(n - 1);
  else {
    let i = 0; while (t > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0], s = (t - keys[i][0]) / h, s2 = s * s, s3 = s2 * s;
    const slope = (j, c) => j <= 0 || j >= n - 1 ? 0 : (V(j + 1)[c] - V(j - 1)[c]) / (keys[j + 1][0] - keys[j - 1][0]);
    out = V(i).map((a, c) => (2 * s3 - 3 * s2 + 1) * a + (s3 - 2 * s2 + s) * h * slope(i, c) + (3 * s2 - 2 * s3) * V(i + 1)[c] + (s3 - s2) * h * slope(i + 1, c));
  }
  return arr ? out : out[0];
}

// ------------------------------------------------------------ shapes and plastic
const _made = new Map();
const once = (key, fn) => { if (!_made.has(key)) _made.set(key, fn()); return _made.get(key); };
// every shape gets a soft baked gradient (darker towards the bottom) as vertex colours
function shaded(geo, k = .15) {
  geo.computeBoundingBox(); const { min, max } = geo.boundingBox, p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const v = (p.getY(i) - min.y) / Math.max(1e-6, max.y - min.y), s = 1 - k * (1 - v) ** 1.5; c.set([s, s, s], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}
// a block with soft rounded edges. prof: [[v 0..1 from the bottom, extra width]], for cuffs, hems and flares. seg: extra rings, so it can bend
function block(w, h, d, o = {}) {
  return once('b' + [w, h, d] + JSON.stringify(o), () => {
    const { r = .13, n = 4, prof = [[0, 0], [1, 0]], shade = .15, seg = 1, y0 = 0 } = o;
    const R = Math.min(r, w / 2 - .002, h / 2 - .002, d / 2 - .002), lv = [];
    const grow = (v) => { let i = 0; while (i < prof.length - 2 && v > prof[i + 1][0]) i++; const [a, x] = prof[i], [b, y] = prof[i + 1]; return lerp(x, y, clamp((v - a) / (b - a))); };
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; lv.push([-h / 2 + R * (1 - Math.cos(a)), R * (1 - Math.sin(a)), grow(0)]); }
    const vs = new Set(prof.map((p) => p[0])); for (let i = 1; i < seg; i++) vs.add(i / seg);
    for (const v of [...vs].sort((a, b) => a - b)) if (v > .001 && v < .999) lv.push([lerp(-h / 2 + R, h / 2 - R, v), 0, grow(v)]);
    for (let i = n; i >= 0; i--) { const a = i / n * Math.PI / 2; lv.push([h / 2 - R * (1 - Math.cos(a)), R * (1 - Math.sin(a)), grow(1)]); }
    const m = 4 * (n + 1), pos = [], uv = [], idx = [];
    for (const [y, ins, g] of lv) {
      const X = (w + g) / 2 - ins, Z = (d + g) / 2 - ins, cr = Math.max(R - ins, .01);
      for (let q = 0; q < 4; q++) for (let j = 0; j <= n; j++) {
        const a = (q + j / n) * Math.PI / 2, sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1;
        pos.push(sx * (X - cr) + cr * Math.cos(a), y + y0, sz * (Z - cr) + cr * Math.sin(a)); uv.push((q * (n + 1) + j) / m, (y + h / 2) / h);
      }
    }
    for (let i = 0; i < lv.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, a + m, b, b, a + m, b + m); }
    const c0 = pos.length / 3; pos.push(0, -h / 2 + y0, 0, 0, h / 2 + y0, 0); uv.push(.5, 0, .5, 1);
    const top = (lv.length - 1) * m;
    for (let j = 0; j < m; j++) { const k = (j + 1) % m; idx.push(c0, j, k, c0 + 1, top + k, top + j); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals(); return shaded(geo, shade);
  });
}
const ball = (r, o = {}) => once('s' + r + JSON.stringify(o), () => shaded(new THREE.SphereGeometry(r, 24, 18), o.shade ?? .15));
const tube = (r, h, o = {}) => once('t' + r + ',' + h + JSON.stringify(o), () => shaded(new THREE.CylinderGeometry(o.top ?? r, r, h, o.seg ?? 16), o.shade ?? .12));
const lathe = (key, pts, seg = 44, shade = .15) => once('l' + key, () => shaded(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg), shade));
const plastic = (color, o = {}) => once('m' + color + (o.map ? o.map.uuid : '') + (o.rough ?? ''), () => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? .52, metalness: 0, vertexColors: true, map: o.map || null }));
const glowing = (color, k = 1) => once('g' + color + k, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) }));
function add(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, typeof mat === 'string' ? plastic(mat) : mat);
  m.position.set(x, y, z); m.rotation.set(rx * D, ry * D, rz * D); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };
// a texture drawn with canvas 2D
function paint(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ------------------------------------------------------------ faces: drawn in ink on a curved patch at the front of the head
const INK = '#221b1d';
const FACES = {   // eyes, brow tilt (+ is angry), brow lift, mouth, look [x, y]
  smile: { eyes: 'dot', brow: 0, lift: 0, mouth: 'smile' },
  happy: { eyes: 'happy', brow: -6, lift: 10, mouth: 'laugh' },
  grin: { eyes: 'dot', brow: -8, lift: 10, mouth: 'grin' },
  focus: { eyes: 'dot', brow: 20, lift: -14, mouth: 'line' },
  go: { eyes: 'dot', brow: 18, lift: -8, mouth: 'yell' },
  yell: { eyes: 'dot', brow: -16, lift: 14, mouth: 'yell' },
  yell2: { eyes: 'dot', brow: -20, lift: 22, mouth: 'YELL' },
  shock: { eyes: 'wide', brow: -14, lift: 24, mouth: 'o' },
  scared: { eyes: 'wide', brow: -24, lift: 22, mouth: 'YELL' },
  wince: { eyes: 'shut', brow: 16, lift: 0, mouth: 'teeth' },
  worry: { eyes: 'dot', brow: -20, lift: 10, mouth: 'wavy' },
  sideeye: { eyes: 'dot', brow: -14, lift: 14, mouth: 'side', look: [-30, 10] },
  awkward: { eyes: 'dot', brow: -18, lift: 20, mouth: 'teeth', look: [-30, 12] },
  blink: { eyes: 'closed', brow: 0, lift: 0, mouth: 'smile' },
  dizzy: { eyes: 'x', brow: -8, lift: 18, mouth: 'tongue' },
};
function faceTexture(name, o = {}) {
  return once('f' + name + JSON.stringify(o), () => paint(640, 360, (g) => {
    const f = FACES[name], L = f.look || [0, 0], brow = o.brow || '#4a2f22';
    g.lineCap = g.lineJoin = 'round'; g.translate(320, 176); g.scale(1.1, 1.1); g.translate(-320, -176);
    const line = (pts, w, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? (p.length > 2 ? g.quadraticCurveTo(...p) : g.lineTo(...p)) : g.moveTo(...p)); g.stroke(); };
    const oval = (x, y, rx, ry, c, sw) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); if (c) { g.fillStyle = c; g.fill(); } if (sw) { g.strokeStyle = INK; g.lineWidth = sw; g.stroke(); } };
    if (o.freckles) for (const [x, y] of [[-170, 48], [-145, 58], [-122, 46], [170, 48], [145, 58], [122, 46]]) oval(320 + x, 150 + y, 5, 5, 'rgba(160,82,40,.6)');
    if (o.blush) for (const s of [-1, 1]) oval(320 + s * 178, 206, 40, 24, 'rgba(255,90,90,.28)');
    for (const s of [-1, 1]) {
      const x = 320 + s * 104 + L[0], y = 148 + L[1];
      if (f.eyes === 'dot') { oval(x, y, 27, 42, INK); oval(x + 9, y - 16, 9, 13, '#fff'); oval(x - 8, y + 18, 5, 6, 'rgba(255,255,255,.6)'); }
      if (f.eyes === 'wide') { oval(x, y, 47, 55, '#fff', 9); oval(x + 2, y + 4, 17, 21, INK); oval(x + 8, y - 4, 6, 8, '#fff'); }
      if (f.eyes === 'happy') line([[x - 34, y + 18], [x, y - 42, x + 34, y + 18]], 14);
      if (f.eyes === 'closed') line([[x - 32, y], [x, y + 18, x + 32, y]], 12);
      if (f.eyes === 'shut') line([[x + s * 30, y - 28], [x - s * 26, y], [x + s * 30, y + 28]], 14);
      if (f.eyes === 'x') { line([[x - 28, y - 30], [x + 28, y + 30]], 15); line([[x + 28, y - 30], [x - 28, y + 30]], 15); }
      const by = 78 - f.lift, a = Math.tan(f.brow * D) * 38;                              // brows
      line([[x - 40, by + s * a], [x, by - 10, x + 40, by - s * a]], 15, brow);
    }
    const mx = 320 + L[0] * .5, my = 258;
    const hole = (w, h, y) => {                                                              // an open shouting mouth
      const m = new Path2D(); m.moveTo(mx - w, y - h * .55); m.quadraticCurveTo(mx, y - h * .95, mx + w, y - h * .55); m.bezierCurveTo(mx + w * 1.1, y + h * .6, mx + w * .55, y + h, mx, y + h); m.bezierCurveTo(mx - w * .55, y + h, mx - w * 1.1, y + h * .6, mx - w, y - h * .55); m.closePath();
      g.save(); g.fillStyle = '#8c1522'; g.fill(m); g.clip(m);
      g.fillStyle = '#ff6b74'; g.beginPath(); g.ellipse(mx, y + h * .95, w * .7, h * .62, 0, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.fillRect(mx - w, y - h, w * 2, h * .56); g.restore();
      g.strokeStyle = INK; g.lineWidth = 10; g.stroke(m);
    };
    if (f.mouth === 'smile') line([[mx - 54, my - 12], [mx, my + 34, mx + 54, my - 12]], 12);
    if (f.mouth === 'side') line([[mx - 50, my + 6], [mx - 10, my + 18, mx + 40, my - 8]], 12);
    if (f.mouth === 'line') line([[mx - 34, my + 4], [mx + 34, my + 4]], 12);
    if (f.mouth === 'wavy') line([[mx - 60, my + 8], [mx - 40, my - 20, mx - 20, my + 6], [mx, my + 30, mx + 20, my + 6], [mx + 40, my - 18, mx + 60, my + 8]], 12);
    if (f.mouth === 'o') { oval(mx, my + 6, 30, 42, '#8c1522', 10); }
    if (f.mouth === 'laugh') hole(84, 62, my - 2);
    if (f.mouth === 'yell') hole(66, 60, my - 2);
    if (f.mouth === 'YELL') hole(82, 84, my - 4);
    if (f.mouth === 'grin' || f.mouth === 'teeth') {
      const h = f.mouth === 'grin' ? 46 : 32;
      g.beginPath(); g.roundRect(mx - 78, my - 22, 156, h, f.mouth === 'grin' ? [10, 10, 40, 40] : 15); g.fillStyle = '#fff'; g.fill(); g.save(); g.clip();
      for (let i = -2; i <= 2; i++) line([[mx + i * 30, my - 30], [mx + i * 30, my + 40]], 4, 'rgba(34,27,29,.35)'); g.restore();
      g.beginPath(); g.roundRect(mx - 78, my - 22, 156, h, f.mouth === 'grin' ? [10, 10, 40, 40] : 15); g.strokeStyle = INK; g.lineWidth = 10; g.stroke();
    }
    if (f.mouth === 'tongue') { g.beginPath(); g.roundRect(mx + 2, my - 2, 46, 56, [4, 4, 23, 23]); g.fillStyle = '#ff6b74'; g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); line([[mx - 60, my - 4], [mx - 20, my + 14, mx + 60, my - 4]], 12); }
    if (o.plaster) { g.save(); g.translate(478, 222); g.rotate(-.5); g.beginPath(); g.roundRect(-40, -15, 80, 30, 14); g.fillStyle = '#f6b98a'; g.fill(); g.strokeStyle = 'rgba(120,60,30,.55)'; g.lineWidth = 4; g.stroke(); g.fillStyle = 'rgba(150,80,40,.35)'; g.fillRect(-14, -15, 28, 30); g.restore(); }
  }));
}

// ------------------------------------------------------------ hair and hats
const HEAD = { r: .76, h: 1.26 };
// a hair cap that follows the head. line(a): how far down it reaches at angle a (0 = front, 180 = back)
function hairCap(key, line, { out = .08, dome = .34, lump = () => 0, pw = .7 } = {}) {
  return once('h' + key, () => {
    const TH = 80, A = 10, B = 10, pos = [], idx = [], R = HEAD.r + out, ys = HEAD.h / 2 - .26, m = A + B + 2;
    for (let i = 0; i <= TH; i++) {
      const th = i / TH * TAU - Math.PI, L = line(Math.abs(th / D), th / D), put = (r, y) => pos.push(r * Math.sin(th), y, r * Math.cos(th));
      for (let j = 0; j <= A; j++) { const p = j / A * Math.PI / 2; put((R + lump(th, j / A * .5)) * Math.sin(p) ** pw, ys + dome * Math.max(0, Math.cos(p)) ** .85); }
      for (let j = 1; j <= B; j++) put(R + lump(th, .5 + j / B * .5), lerp(ys, L, j / B));
      put(HEAD.r - .03, L + .05);
    }
    for (let i = 0; i < TH; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, c = a + m; idx.push(a, a + 1, c, c, a + 1, c + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return shaded(g, .2);
  });
}
const HAIR = {
  short: (g, m) => add(g, hairCap('short', (a) => a < 62 ? .34 + .05 * Math.sin(a * .12) : lerp(.3, -.28, smooth(62, 130, a)), { lump: (th) => .012 * Math.sin(th * 9) }), m),
  swoop: (g, m) => add(g, hairCap('swoop', (a, s) => a < 66 ? .30 + .12 * Math.sin(s * D * 1.5 + .4) : lerp(.16, -.36, smooth(66, 120, a)), { out: .1, dome: .42, lump: (th, s) => .05 * Math.sin(th * 1.5 + 1) * (1 - s) }), m),
  bob: (g, m) => add(g, hairCap('bob', (a) => a < 52 ? .33 : lerp(.33, -.62, smooth(52, 66, a)), { out: .12, dome: .36, lump: (th, s) => s > .7 ? .05 * (s - .7) / .3 : 0 }), m),
  long: (g, m) => { add(g, hairCap('long', (a) => a < 52 ? .33 : a < 110 ? lerp(.33, -.5, smooth(52, 66, a)) : lerp(-.5, -1.45, smooth(110, 140, a)), { out: .1, lump: (th, s) => .014 * Math.sin(th * 10) * s }), m); },
  pony: (g, m) => { HAIR.short(g, m); add(g, block(.46, 1.25, .42, { r: .2, prof: [[0, -.22], [.6, .12], [1, 0]] }), m, 0, -.1, -1.02, -14); add(g, ball(.2), '#ff4f8b', 0, .46, -.86); },
  buns: (g, m) => { HAIR.short(g, m); for (const s of [-1, 1]) add(g, ball(.36), m, s * .62, .78, -.1); },
  curly: (g, m) => { const r = rng(7); add(g, hairCap('curlybase', (a) => a < 60 ? .36 : lerp(.3, -.2, smooth(60, 120, a)), { out: .06 }), m); for (let i = 0; i < 34; i++) { const a = r() * TAU, e = r(), q = .34 + .52 * Math.sqrt(1 - e * e * .8); if (Math.cos(a) > .45 && e < .45) continue; add(g, ball(.25), m, Math.sin(a) * q, .34 + e * .5, Math.cos(a) * q); } },
  spiky: (g, m) => { HAIR.short(g, m); for (let i = 0; i < 9; i++) { const a = (i - 4) * 24, row = i % 2; add(g, once('spike', () => shaded(new THREE.ConeGeometry(.2, .55, 5), .1)), m, Math.sin(a * D) * .52, .82, (row ? .28 : -.18), row ? 34 : -10, 0, -a * .55); } },
};
const HATS = {
  beanie: (g, c, pom) => {
    add(g, hairCap('beanie', () => .32, { out: .1, dome: .62, pw: .78, lump: (th) => .012 * Math.cos(th * 26) }), c);
    add(g, once('cuff', () => {
      const pts = [], n = 10; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; pts.push(new THREE.Vector2(HEAD.r + .1 + .13 * Math.cos(a) ** .6, .46 + .19 * Math.sin(a))); }
      const geo = new THREE.LatheGeometry(pts, 130), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const th = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + .016 * Math.cos(th * 32); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
      geo.computeVertexNormals(); return shaded(geo, .2);
    }), c);
    if (pom) add(g, once('pom', () => { const geo = new THREE.SphereGeometry(.31, 30, 22), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .09 * Math.sin(x * 31 + 1) * Math.sin(y * 29) * Math.sin(z * 33 + 2) + .03 * Math.sin(y * 60 + x * 40); p.setXYZ(i, x * k, y * k, z * k); } geo.computeVertexNormals(); return shaded(geo, .22); }), pom, 0, 1.2, 0);
  },
  cap: (g, c) => { add(g, hairCap('capdome', () => .28, { out: .1, dome: .44 }), c); add(g, block(1.2, .1, .8, { r: .05 }), c, 0, .33, 1.02, 8); add(g, ball(.08), c, 0, .83, 0); },
  band: (g, c) => add(g, lathe('band', [[HEAD.r + .1, .22], [HEAD.r + .13, .26], [HEAD.r + .13, .44], [HEAD.r + .1, .48]]), c),
};

// ------------------------------------------------------------ the people
const legGeo = (w) => once('leg' + w, () => {             // one soft block that can bend at the knee (two bones)
  const g = block(w, 2, .94, { r: .12, seg: 14, y0: -1, shade: .2 }).clone(), p = g.attributes.position, si = [], sw = [];
  for (let i = 0; i < p.count; i++) { const k = 1 - smooth(-1.32, -.68, p.getY(i)); si.push(0, 1, 0, 0); sw.push(1 - k, k, 0, 0); }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); return g;
});
const BADGE = {
  bolt: [[.12, .5], [-.3, -.06], [-.04, -.06], [-.14, -.5], [.3, .1], [.04, .1]],
  star: [...Array(10)].map((_, i) => { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? .19 : .44; return [Math.cos(a) * r, Math.sin(a) * r]; }),
  heart: [...Array(26)].map((_, i) => { const a = i / 26 * TAU; return [.026 * 16 * Math.sin(a) ** 3, .026 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; }),
};
const badge = (name) => once('badge' + name, () => shaded(new THREE.ExtrudeGeometry(new THREE.Shape(BADGE[name].map((p) => new THREE.Vector2(...p))), { depth: .04, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), .1));
const stripes = (a, b, n = 5) => once('stripes' + a + b + n, () => paint(16, 256, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = 0; i < n; i++) g.fillRect(0, (i + .3) * h / n, w, h / n * .42); }));
// makeKid({ skin, shirt, stripe, pants, shoes, hair: ['short', '#333'], hat: ['beanie', colour, pompom], hoodie, badge: ['bolt', colour], pack, sleeveBand, skirt, glasses, face: { plaster, freckles, blush } })
function makeKid(s) {
  const K = { spec: s, root: group(null) };
  const skin = s.skin || '#f5c79f', shirt = s.stripe ? plastic('#ffffff', { map: stripes(s.shirt, s.stripe) }) : plastic(s.shirt), sleeve = s.stripe ? plastic('#ffffff', { map: stripes(s.shirt, s.stripe, 3) }) : shirt;
  K.squash = group(K.root); K.tilt = group(K.squash, 0, 2, 0); K.trunk = group(K.tilt);
  // torso
  add(K.trunk, block(2, 2, 1, { r: .13, y0: 1, seg: 4, prof: s.hoodie ? [[0, .1], [.1, .13], [.15, .01], [1, 0]] : [[0, .05], [.05, .05], [.08, 0], [1, 0]] }), shirt);
  if (s.hoodie) {
    add(K.trunk, block(1.28, .58, .12, { r: .06, prof: [[0, .1], [1, -.14]] }), shirt, 0, .6, .53);
    add(K.trunk, once('hood', () => { const g = new THREE.TorusGeometry(.66, .2, 12, 40); g.rotateX(Math.PI / 2); g.scale(1, .8, .86); return shaded(g, .2); }), shirt, 0, 2.0, -.04, -7);
    add(K.trunk, ball(.5), shirt, 0, 1.92, -.6).scale.set(1.35, .85, .7);
    for (const x of [-1, 1]) { add(K.trunk, tube(.045, .62), s.string || '#ffffff', x * .3, 1.5, .53); add(K.trunk, ball(.075), s.string || '#ffffff', x * .3, 1.17, .55); }
  } else add(K.trunk, once('collar', () => { const g = new THREE.TorusGeometry(.6, .075, 10, 36); g.rotateX(Math.PI / 2); g.scale(1, .8, .72); return shaded(g, .1); }), s.collar || s.shirt, 0, 2, .02);
  if (s.badge) add(K.trunk, badge(s.badge[0]), s.badge[1], 0, s.hoodie ? 1.16 : 1.12, .5).scale.setScalar(s.hoodie ? .62 : .9);
  if (s.dungarees) { add(K.trunk, block(1.3, 1.0, .1, { r: .05 }), s.dungarees, 0, .62, .5); for (const x of [-1, 1]) { add(K.trunk, block(.24, 1.1, .08, { r: .04 }), s.dungarees, x * .56, 1.5, .5); add(K.trunk, ball(.08), '#ffe08a', x * .56, 1.02, .58); } }
  if (s.pack) {
    add(K.trunk, block(1.6, 1.7, .62, { r: .2 }), s.pack, 0, 1.05, -.86); add(K.trunk, block(1.2, .7, .2, { r: .09 }), s.pack, 0, .7, -1.2);
    for (const x of [-1, 1]) add(K.trunk, block(.24, 1.62, 1.2, { r: .08 }), s.pack, x * .74, 1.27, 0);
  }
  // head
  K.neck = group(K.trunk, 0, 1.98, 0); K.head = group(K.neck, 0, .63, 0);
  const b = .2, hh = HEAD.h / 2, pr = [[0, -hh]]; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pr.push([HEAD.r - b + b * Math.sin(a), -hh + b - b * Math.cos(a)]); } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pr.push([HEAD.r - b + b * Math.cos(a), hh - b + b * Math.sin(a)]); } pr.push([0, hh]);
  add(K.head, lathe('head', pr, 48, .12), skin);
  K.faceMat = new THREE.MeshStandardMaterial({ map: faceTexture('smile', s.face), transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const fm = new THREE.Mesh(once('facegeo', () => new THREE.CylinderGeometry(HEAD.r + .004, HEAD.r + .004, .92, 30, 1, true, -62 * D, 124 * D)), K.faceMat); fm.position.y = -.03; fm.receiveShadow = true; K.head.add(fm);
  if (s.hair) HAIR[s.hair[0]](K.head, plastic(s.hair[1], { rough: .62 }));
  if (s.hat) HATS[s.hat[0]](K.head, plastic(s.hat[1], { rough: .7 }), s.hat[2] ? plastic(s.hat[2], { rough: .85 }) : null);
  if (s.glasses) for (const x of [-1, 1]) { add(K.head, once('rim', () => shaded(new THREE.TorusGeometry(.2, .035, 10, 30), .1)), s.glasses, x * .26, .1, .76, 0, x * 18); add(K.head, block(.05, .05, .6, { r: .02 }), s.glasses, x * .68, .12, .45, 0, x * -14); }
  // arms: sleeve block + hand block, with an elbow
  for (const [side, x] of [['L', -1], ['R', 1]]) {
    const sh = group(K.trunk, x * 1.475, 1.7, 0); K['arm' + side] = sh;
    add(sh, block(.93, 1.14, .98, { r: .13, y0: -.27, prof: s.hoodie ? [[0, .12], [.14, .15], [.22, .02], [1, 0]] : [[0, .07], [.1, .07], [.14, 0], [1, 0]] }), sleeve);
    if (s.sleeveBand) add(sh, block(.945, .2, .995, { r: .05 }), s.sleeveBand, 0, -.2, 0);
    const el = group(sh, 0, -.68, 0); K['elbow' + side] = el; add(el, block(.82, 1.02, .84, { r: .14, y0: -.38 }), skin);
    // legs: one bending block + shoe
    const leg = group(K.tilt, x * .505, 0, 0); K['leg' + side] = leg;
    const hip = new THREE.Bone(), knee = new THREE.Bone(); knee.position.y = -1; hip.add(knee);
    const mesh = new THREE.SkinnedMesh(legGeo(.97), plastic(s.skirt ? skin : s.pants)); mesh.add(hip); mesh.bind(new THREE.Skeleton([hip, knee])); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; leg.add(mesh);
    K['knee' + side] = knee;
    add(knee, block(1.02, .36, 1.12, { r: .12 }), s.shoes || '#f4f4f4', 0, -.83, .05); add(knee, block(1.06, .13, 1.17, { r: .06 }), s.sole || '#ffffff', 0, -.95, .05);
  }
  if (s.skirt) add(K.tilt, block(2.08, .95, 1.06, { r: .1, prof: [[0, .7], [1, 0]] }), s.skirt, 0, -.28, 0);
  K.root.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh) o.frustumCulled = true; });
  return K;
}
const setFace = (K, name) => { if (K.expression) K.expression(name); else K.faceMat.map = faceTexture(name, K.spec.face); };

// ------------------------------------------------------------ poses. Limbs are [swing forwards, out to the side, bend]. "L" is the left side of the picture when the kid faces the camera
const REST = { x: 0, y: 0, z: 0, yaw: 0, tilt: 0, side: 0, lean: 0, twist: 0, roll: 0, sq: 1, air: false, armL: [0, 5, 6], armR: [0, 5, 6], legL: [0, 0, 0], legR: [0, 0, 0], head: [0, 0, 0], face: 'smile' };
// pose(kid, {...}): y is the surface under the feet (air: false keeps the lowest foot on it). sq < 1 squashes, > 1 stretches. head is [nod, turn, tip]
function pose(K, p) {
  p = { ...REST, ...p };
  K.root.position.set(p.x, p.y, p.z); K.root.rotation.y = p.yaw * D;
  const foot = (l) => -(Math.cos(l[0] * D) + Math.cos((l[0] - l[2]) * D) + .5 * Math.abs(Math.sin((l[0] - l[2]) * D))) * Math.cos(l[1] * D);
  K.tilt.position.y = p.air ? 2 : -Math.min(foot(p.legL), foot(p.legR));
  K.tilt.rotation.set(p.tilt * D, 0, p.side * D);
  K.squash.scale.set(1 / Math.sqrt(p.sq), p.sq, 1 / Math.sqrt(p.sq));
  K.trunk.rotation.set(p.lean * D, p.twist * D, p.roll * D);
  for (const [S, x] of [['L', -1], ['R', 1]]) {
    const a = p['arm' + S], l = p['leg' + S];
    K['arm' + S].rotation.set(-a[0] * D, 0, x * a[1] * D); K['elbow' + S].rotation.x = -a[2] * D;
    K['leg' + S].rotation.set(-l[0] * D, 0, x * l[1] * D); K['knee' + S].rotation.x = l[2] * D;
  }
  K.neck.rotation.set(p.head[0] * D, p.head[1] * D, p.head[2] * D, 'YXZ'); setFace(K, p.face);
}
// blend two poses; k 0..1
function mix(a, b, k) {
  a = { ...REST, ...a }; b = { ...REST, ...b }; if (k <= 0) return a; if (k >= 1) return b;
  const o = {}; for (const q in a) o[q] = typeof a[q] === 'number' ? lerp(a[q], b[q], k) : Array.isArray(a[q]) ? a[q].map((v, i) => lerp(v, b[q][i], k)) : k < .5 ? a[q] : b[q]; return o;
}
const POSES = {
  stand: (t, s = 0) => ({ armL: [2 * Math.sin(t * 3 + s), 6, 8], armR: [-2 * Math.sin(t * 3 + s), 6, 8], lean: Math.sin(t * 3 + s), head: [0, 4 * Math.sin(t * 1.3 + s), 0] }),
  sit: (t, s = 0) => ({ air: true, legL: [88, 2, 80], legR: [88, 2, 80], armL: [42, 2, 34], armR: [42, 2, 34], lean: 4, head: [5, 5 * Math.sin(t * 2 + s), 0] }),
  run: (ph) => { const s = Math.sin(ph), c = Math.cos(ph); return { legL: [12 + 60 * s, 2, 16 + 78 * Math.max(0, c)], legR: [12 - 60 * s, 2, 16 + 78 * Math.max(0, -c)], armL: [10 - 80 * s, 12, 66], armR: [10 + 80 * s, 12, 66], lean: 13, twist: 15 * s, roll: 5 * c, head: [-10, -10 * s, -4 * c], face: 'focus' }; },
  hop: (k, m = 1) => { const b = Math.sin(Math.PI * clamp(k)), A = [26 + 52 * b, 4, 10 + 34 * b], B = [-8 - 56 * b, 5, 14 + 46 * b], u = [64 + 92 * b, 14, 16], d = [-30 - 36 * b, 22 + 20 * b, 26]; return { air: true, legL: m > 0 ? A : B, legR: m > 0 ? B : A, armL: m > 0 ? d : u, armR: m > 0 ? u : d, lean: 8 + 8 * b, roll: -5 * m * b, twist: -10 * m * b, head: [-10, 0, 0], face: 'focus' }; },
  leap: (k) => {                                                                            // the big heroic one: reach, hang, brace
    const A = { armL: [150, 16, 8], armR: [168, 14, 6], legL: [58, 6, 20], legR: [-56, 4, 26], lean: 12, head: [-16, 0, 0], face: 'go' };
    const B = { armL: [176, 40, 14], armR: [182, 42, 14], legL: [78, 16, 58], legR: [-34, 12, 74], lean: -4, head: [-4, 0, 4], face: 'happy' };
    const C = { armL: [104, 62, 12], armR: [96, 66, 12], legL: [36, 8, 12], legR: [22, 8, 18], lean: 8, head: [8, 0, 0], face: 'go' };
    return { ...(k < .5 ? mix(A, B, smooth(.08, .45, k)) : mix(B, C, smooth(.55, .95, k))), air: true }; },
  crouch: () => ({ legL: [52, 8, 92], legR: [46, 8, 88], armL: [-58, 14, 20], armR: [-58, 14, 20], lean: 30, head: [-26, 0, 0], sq: .95, face: 'focus' }),
  land: () => ({ legL: [56, 14, 96], legR: [40, 14, 84], armL: [58, 46, 10], armR: [50, 48, 10], lean: 24, head: [-14, 0, 0], sq: .86, face: 'wince' }),
  cheer: (t, s = 0) => { const b = Math.sin(t * 13 + s); return { armL: [174 + 8 * b, 22 + 12 * b, 10], armR: [174 - 8 * b, 22 + 12 * b, 10], lean: -4, roll: 4 * Math.sin(t * 6.5 + s), head: [-8, 0, 5 * Math.sin(t * 6.5 + s)], legL: [4, 5, 6 + 6 * b], legR: [4, 5, 6 + 6 * b], face: 'happy' }; },
  yell: (t, s = 0) => { const b = Math.sin(t * 17 + s), c = Math.sin(t * 17 + s + 1.4); return { armL: [160 + 20 * b, 26 + 14 * c, 16], armR: [160 - 20 * b, 26 + 14 * b, 16], lean: -2 + 4 * c, roll: 5 * b, head: [-6 + 5 * b, 0, -4 * b], legL: [5 + 5 * b, 4, 10 + 6 * b], legR: [5 - 5 * b, 4, 10 - 6 * b], face: b > 0 ? 'yell2' : 'yell' }; },
  panic: (t, s = 0) => { const b = Math.sin(t * 21 + s); return { armL: [134, -12, 118 + 5 * b], armR: [134, -12, 118 - 5 * b], lean: 5, twist: 10 * b, head: [-4, 10 * b, 0], legL: [12, 2, 22 + 8 * b], legR: [12, 2, 22 - 8 * b], face: 'scared' }; },
  point: (t, s = 0) => { const b = Math.sin(t * 14 + s); return { armL: [30, 26, 30], armR: [88 + 7 * b, 2, 2], lean: 6 + 2 * b, twist: -12, head: [0, 8, 4 * b], face: b > -.2 ? 'yell2' : 'yell' }; },
  balance: (t, s = 0) => { const b = Math.sin(t * 9 + s), c = Math.cos(t * 12 + s); return { armL: [8 * c, 84 + 16 * b, 8], armR: [-8 * c, 84 - 16 * b, 8], roll: 9 * b, lean: 5 * c, legL: [0, 0, 4], legR: [52 + 9 * c, 12, 74], head: [0, 0, -10 * b], face: b > 0 ? 'scared' : 'worry' }; },
  flail: (t, s = 0) => { const b = t * 24 + s; return { air: true, armL: [(b / D) % 360, 34, 8], armR: [(b / D + 150) % 360, 34, 8], legL: [44 * Math.sin(b * .9), 12, 40], legR: [-44 * Math.sin(b * .9), 12, 40], lean: -10, head: [-12, 0, 8 * Math.sin(b * .5)], face: 'scared' }; },
  shrug: () => ({ armL: [40, 46, 62], armR: [40, 46, 62], lean: -3, roll: 4, head: [4, -30, -8], legL: [0, 5, 4], legR: [0, 5, 4], face: 'awkward' }),
};
// hopPath(t, stops, heights): stops are ground contacts { t0, t1, a: [x, z], b: [x, z], y(t) }; between two stops the kid flies in an arc
function hopPath(t, stops, heights) {
  let i = 0; while (i < stops.length - 1 && t >= stops[i + 1].t0) i++;
  const S = stops[i], N = stops[i + 1];
  if (!N || t <= S.t1) { const k = clamp((t - S.t0) / Math.max(1e-6, S.t1 - S.t0)); return { air: false, i, k, a: t - S.t0, left: S.t1 - t, x: lerp(S.a[0], S.b[0], k), z: lerp(S.a[1], S.b[1], k), y: S.y(t) }; }
  const k = (t - S.t1) / (N.t0 - S.t1), h = heights[i];
  return { air: true, i, k, a: t - S.t1, x: lerp(S.b[0], N.a[0], k), z: lerp(S.b[1], N.a[1], k), y: lerp(S.y(S.t1), N.y(N.t0), k) + h * 4 * k * (1 - k) };
}
// makePieces(spec): the same kid as six loose blocks. popPieces(P, a, from, floor): a = seconds since the pop, floor = height they float at
function makePieces(s) {
  const K = makeKid(s), root = group(null), out = [];
  for (const [g, c, at, v, rest] of [[K.neck, [0, .63, 0], [0, 4.6, 0], [-.75, 13.8, -.9], [-34, 14, 8]], [K.trunk, [0, 1, 0], [0, 3, 0], [.5, 9.6, -2.2], [-78, 8, 14]],
    [K.armL, [0, -.5, 0], [-1.5, 3.2, 0], [-1.2, 12.2, -.2], [20, 30, 84]], [K.armR, [0, -.5, 0], [1.5, 3.2, 0], [2.5, 11.8, -.8], [-30, -24, -72]],
    [K.legL, [0, -1, 0], [-.5, 1, 0], [-1.5, 9.8, 3.2], [-68, 40, 10]], [K.legR, [0, -1, 0], [.5, 1, 0], [-.1, 9.2, 4.6], [-74, -52, 0]]]) {
    const w = group(root), off = group(w, -c[0], -c[1], -c[2]); g.position.set(0, 0, 0); off.add(g); out.push({ w, at, v, rest });
  }
  return { root, parts: out, kid: K };
}
function popPieces(P, a, from, floor, G = 34) {
  P.root.visible = a >= 0; if (a < 0) return;
  P.parts.forEach((q, i) => {
    const y0 = from[1] + q.at[1], vy = q.v[1], f = floor + (i === 0 ? .55 : .12), hit = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * G * (y0 - f)))) / G, b = a - hit, k = clamp(a / hit);
    const go = b < 0 ? a : hit + (1 - Math.exp(-3.2 * b)) / 3.2 * .45;
    const y = b < 0 ? y0 + vy * a - G * a * a / 2 : f - .75 * wobble(b, 9, 3.4) + .07 * Math.sin(b * 3.1 + i * 2);
    q.w.position.set(from[0] + q.at[0] * .8 + q.v[0] * go, y, from[2] + q.at[2] + q.v[2] * go);
    const s = 1 - clamp(k * (i === 0 ? 1.5 : 1.15)), r = q.rest, rock = b > 0 ? 10 * Math.exp(-1.2 * b) * Math.sin(b * 7 + i) + 4 * Math.sin(b * 2.6 + i) : 0, spin = i % 2 ? 1 : -1;
    if (i === 0) q.w.rotation.set((r[0] * smooth(.75, 1.1, a / hit) + 9 * Math.sin(a * 9) * s + rock * .6) * D, (r[1] + 26 * Math.sin(a * 7) * s) * D, (r[2] * k - 30 * Math.sin(a * 8) * (1 - k) + rock) * D);   // the head stays upright and faces us
    else q.w.rotation.set((r[0] * k + 400 * spin * s * k * 1.6 + rock) * D, (r[1] * k + 200 * spin * s * k) * D, (r[2] * k + 240 * spin * s * k + rock) * D);
    q.w.scale.setScalar(1 + .22 * Math.exp(-11 * a) * Math.sin(Math.min(a * 30, Math.PI)));
  });
}

// ------------------------------------------------------------ props (all stand on y = 0 at the origin of their group)
const PROPS = {
  desk: (parent, x, z, yaw = 0, { paper = true, pencil = '#ffc928' } = {}) => {           // top at y 2.36
    const g = group(parent, x, 0, z); g.rotation.y = yaw * D;
    add(g, block(3.3, .24, 2.3, { r: .09 }), '#f0c27a', 0, 2.24, 0); add(g, block(3.0, .34, 2.0, { r: .06 }), '#8f9bab', 0, 1.98, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) add(g, tube(.1, 2, { shade: .2 }), '#8f9bab', a * 1.38, 1, b * .88);
    if (paper) add(g, block(.95, .025, 1.25, { r: .01, shade: 0 }), '#ffffff', -.25, 2.375, .1, 0, 14);
    if (pencil) add(g, tube(.05, .95, { seg: 6 }), pencil, .72, 2.41, .1, 90, 0, 24);
    return g; },
  chair: (parent, x, z, yaw = 0, color = '#2f7be0') => {                                  // seat at y 1.5
    const g = group(parent, x, 0, z); g.rotation.y = yaw * D;
    add(g, block(1.9, .18, 1.7, { r: .08 }), color, 0, 1.41, 0); add(g, block(1.9, 1.05, .18, { r: .08 }), color, 0, 2.5, -.86, -7);
    for (const a of [-1, 1]) { add(g, tube(.075, 1.4), '#8f9bab', a * .78, .68, .65); add(g, tube(.075, 2.6), '#8f9bab', a * .78, 1.28, -.78); }
    return g; },
  bigDesk: (parent, x, z) => {                                                              // the teacher's desk, top at y 2.9
    const g = group(parent, x, 0, z), wood = '#a8673a', dark = '#8a4f2a';
    add(g, block(5.6, .32, 2.9, { r: .12 }), '#c98850', 0, 2.74, 0);
    for (const s of [-1, 1]) { add(g, block(1.5, 2.55, 2.5, { r: .1 }), wood, s * 1.9, 1.3, 0); for (const f of [-1, 1]) for (let i = 0; i < 2; i++) { add(g, block(1.2, .95, .1, { r: .05 }), dark, s * 1.9, .8 + i * 1.15, f * 1.27); add(g, ball(.1), '#ffd667', s * 1.9, .8 + i * 1.15, f * 1.36); } }
    add(g, block(2.4, 1.5, .16, { r: .05 }), dark, 0, 1.85, 0); return g; },
  globe: (parent, x, y, z) => {
    const g = group(parent, x, y, z), map = once('globemap', () => paint(512, 256, (c) => { c.fillStyle = '#2f93e6'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#62c454'; const r = rng(5); for (let i = 0; i < 9; i++) { const a = r() * 512, b = 50 + r() * 150; for (let j = 0; j < 7; j++) { c.beginPath(); c.ellipse(a + (r() - .5) * 80, b + (r() - .5) * 60, 14 + r() * 24, 10 + r() * 18, r() * 3, 0, TAU); c.fill(); } } }));
    add(g, tube(.42, .12), '#8a4f2a', 0, .06, 0); add(g, tube(.06, .4), '#ffd667', 0, .3, 0); add(g, once('gring', () => shaded(new THREE.TorusGeometry(.66, .045, 8, 40, Math.PI), .1)), '#ffd667', 0, 1.08, 0, 0, 0, -68);
    g.userData.ball = add(g, ball(.58), plastic('#ffffff', { map }), 0, 1.08, 0); return g; },
  apple: (parent, x, y, z) => { const g = group(parent, x, y, z); add(g, lathe('apple', [[0, .06], [.12, 0], [.25, .06], [.33, .26], [.28, .46], [.12, .54], [0, .47]], 24), '#f0382f'); add(g, tube(.025, .2), '#6b4226', .02, .6, 0, 0, 0, -12); add(g, block(.2, .04, .12, { r: .02 }), '#59b84a', .13, .64, 0, 0, 0, 24); return g; },
  books: (parent, x, y, z, yaw = 0, colors = ['#e84a5f', '#2aa7a0', '#f6b73c']) => { const g = group(parent, x, y, z); g.rotation.y = yaw * D; colors.forEach((c, i) => { const b = group(g, (i % 2) * .08, .14 + i * .27, 0); b.rotation.y = (i * 13 - 10) * D; add(b, block(1.25, .25, .9, { r: .05 }), c); add(b, block(1.2, .17, .86, { r: .02 }), '#fff6e0', .05, 0, .03); }); return g; },
  cup: (parent, x, y, z) => { const g = group(parent, x, y, z); add(g, tube(.24, .55, { top: .27 }), '#2aa7a0', 0, .28, 0); ['#ffc928', '#f0382f', '#59b84a'].forEach((c, i) => add(g, tube(.045, .8, { seg: 6 }), c, (i - 1) * .1, .7, i % 2 * .08, i * 7 - 6, 0, (1 - i) * 13)); return g; },
  backpack: (parent, x, z, color) => { const g = group(parent, x, 0, z); add(g, block(1.2, 1.4, .7, { r: .22, y0: .7 }), color); add(g, block(.9, .6, .2, { r: .09 }), color, 0, .45, .4); add(g, block(.5, .1, .1, { r: .04 }), '#ffffff', 0, .68, .5); return g; },
  clock: (parent, x, y, z, hh = 9, mm = 0) => { const g = group(parent, x, y, z), map = once('clock' + hh + mm, () => paint(256, 256, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); c.translate(128, 128); c.strokeStyle = INK; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * TAU / 12); c.lineWidth = i % 3 ? 5 : 10; c.beginPath(); c.moveTo(0, -104); c.lineTo(0, -90); c.stroke(); c.restore(); } for (const [a, l, w] of [[(hh + mm / 60) / 12, 54, 13], [mm / 60, 80, 9]]) { c.save(); c.rotate(a * TAU); c.lineWidth = w; c.beginPath(); c.moveTo(0, 8); c.lineTo(0, -l); c.stroke(); c.restore(); } }));
    add(g, tube(.95, .2, { seg: 40 }), INK, 0, 0, 0, 90); const f = add(g, once('disc', () => shaded(new THREE.CircleGeometry(.84, 40), 0)), plastic('#ffffff', { map }), 0, 0, .11); f.castShadow = false; return g; },
  window: (parent, x, y, z, yaw = 0) => { const g = group(parent, x, y, z); g.rotation.y = yaw * D;
    const map = once('view', () => paint(256, 320, (c) => { const s = c.createLinearGradient(0, 0, 0, 320); s.addColorStop(0, '#58b4ff'); s.addColorStop(1, '#c4ecff'); c.fillStyle = s; c.fillRect(0, 0, 256, 320); c.fillStyle = '#fff'; for (const [a, b, r] of [[70, 110, 26], [100, 96, 34], [136, 112, 26], [200, 190, 18], [222, 182, 24]]) { c.beginPath(); c.arc(a, b, r, 0, TAU); c.fill(); } c.fillStyle = '#6fcb5c'; c.beginPath(); c.ellipse(80, 340, 170, 80, 0, 0, TAU); c.fill(); c.fillStyle = '#57b548'; c.beginPath(); c.ellipse(230, 345, 150, 74, 0, 0, TAU); c.fill(); }));
    const v = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.6), new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.12, 1.12, 1.12) })); g.add(v);
    for (const [w, h, a, b] of [[4.3, .36, 0, 2.4], [4.6, .4, 0, -2.4], [.36, 4.9, -1.95, 0], [.36, 4.9, 1.95, 0], [.16, 4.6, 0, 0], [3.8, .16, 0, .3]]) add(g, block(w, h, .3, { r: .05 }), '#ffffff', a, b, .08); return g; },
  door: (parent, x, z) => { const g = group(parent, x, 0, z); add(g, block(3.9, 7.6, .24, { r: .06 }), '#ffffff', 0, 3.8, 0); add(g, block(3.2, 7.1, .3, { r: .05 }), '#b8713f', 0, 3.6, .04); for (const b of [1.9, 5.3]) add(g, block(2.2, 2.3, .1, { r: .05 }), '#a5612f', 0, b, .2); add(g, ball(.17), '#ffd667', 1.2, 3.5, .32); return g; },
  poster: (parent, x, y, z, yaw, draw, w = 2.6, h = 3.4) => { const g = group(parent, x, y, z); g.rotation.y = yaw * D; add(g, block(w, h, .06, { r: .02, shade: .05 }), '#ffffff'); const m = new THREE.Mesh(new THREE.PlaneGeometry(w - .24, h - .24), new THREE.MeshStandardMaterial({ map: paint(256, Math.round(256 * (h - .24) / (w - .24)), draw), roughness: .7 })); m.position.z = .04; m.receiveShadow = true; g.add(m); return g; },
  bunting: (parent, x0, x1, y, z, n = 12) => { const c = ['#ff5040', '#ffc928', '#22c08b', '#2f7be0', '#ff6f91']; for (let i = 0; i < n; i++) { const k = (i + .5) / n, s = new THREE.Mesh(once('flag', () => shaded(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, -.95)]), { depth: .04, bevelEnabled: false }), .1)), plastic(c[i % 5])); s.position.set(lerp(x0, x1, k), y - .9 * (1 - (2 * ((k * 2) % 1) - 1) ** 2), z); s.castShadow = true; parent.add(s); } },
  shelf: (parent, x, z, yaw = 0, w = 6) => { const g = group(parent, x, 0, z); g.rotation.y = yaw * D; const r = rng(Math.round(x * 7 + z * 13) | 1), cs = ['#e84a5f', '#2aa7a0', '#f6b73c', '#4a7fe0', '#8d55ff', '#59b84a', '#ff8fb0'];
    add(g, block(w, .2, 1.4, { r: .05 }), '#e0aa63', 0, 3.5, 0); add(g, block(w, .2, 1.4, { r: .05 }), '#e0aa63', 0, 1.8, 0); add(g, block(w, 3.5, .16, { r: .04 }), '#c98d4c', 0, 1.75, -.6); for (const s of [-1, 0, 1]) add(g, block(.2, 3.5, 1.4, { r: .05 }), '#e0aa63', s * (w / 2 - .1), 1.75, 0);
    for (const y of [.1, 1.9]) for (let q = -w / 2 + .5; q < w / 2 - .4;) { const b = .2 + r() * .2, h = .9 + r() * .5; if (Math.abs(q) > .25 && r() > .12) add(g, block(b, h, .9, { r: .04 }), cs[Math.floor(r() * cs.length)], q, y + h / 2, 0, 0, 0, r() > .85 ? 9 : 0); q += b + .03; } return g; },
};

export {D, clamp, lerp, smooth, easeOut, easeIn, back, wobble, rng, track, _made, once, shaded, block, ball, tube, lathe, plastic, glowing, add, group, paint, INK, FACES, faceTexture, HEAD, hairCap, HAIR, HATS, legGeo, BADGE, badge, stripes, makeKid, setFace, REST, pose, mix, POSES, hopPath, makePieces, popPieces, PROPS};
