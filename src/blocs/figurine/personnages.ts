// La distribution de la série en figurines blocs : Marc, Momo et les habitants.
// Repères : 1 unité ≈ 34 cm, une figurine mesure 5,2 unités et regarde vers +z.
import * as THREE from 'three';
import {FACES, HEAD, add, ball, block, clamp, faceTexture, group, lathe, lerp, makeKid, once, paint, plastic, pose, shaded, tube, type Figurine, type Pose, type Tenue} from './kit';

Object.assign(FACES, {
  neutre: {eyes: 'dot', brow: 0, lift: 0, mouth: 'line'},
  neutreClin: {eyes: 'closed', brow: 0, lift: 0, mouth: 'line'},
  blase: {eyes: 'dot', brow: 4, lift: -10, mouth: 'line', look: [0, 6]},
  coin: {eyes: 'dot', brow: -4, lift: 8, mouth: 'line', look: [-30, 0]},
  coinDroit: {eyes: 'dot', brow: -4, lift: 8, mouth: 'line', look: [30, 0]},
  gene: {eyes: 'dot', brow: -20, lift: 18, mouth: 'wavy', look: [26, -14]},
  parle: {eyes: 'dot', brow: -4, lift: 6, mouth: 'yell'},
  parleDur: {eyes: 'dot', brow: 16, lift: -6, mouth: 'yell'},
  dur: {eyes: 'dot', brow: 20, lift: -14, mouth: 'line'},
  mache: {eyes: 'happy', brow: -4, lift: 4, mouth: 'wavy'},
  croque: {eyes: 'shut', brow: 6, lift: 4, mouth: 'YELL'},
  fige: {eyes: 'wide', brow: -14, lift: 24, mouth: 'line'},
  larme: {eyes: 'wide', brow: -24, lift: 14, mouth: 'wavy'},
  bas: {eyes: 'dot', brow: -10, lift: 8, mouth: 'line', look: [0, 26]},
});

export type Acteur = {
  k: Figurine;
  root: THREE.Group;
  /** paumes : on y accroche un objet, l'axe −y prolonge le bras */
  mainG: THREE.Group;
  mainD: THREE.Group;
  /** hauteur ajoutée sous les pieds (patins) */
  semelle: number;
  poser: (p: Pose) => void;
};

const acteur = (t: Tenue, o: {semelle?: number; visage?: (nom: string) => THREE.Texture} = {}): Acteur => {
  const k = makeKid(t);
  const mainG = group(k.elbowL, 0, -.92, .08);
  const mainD = group(k.elbowR, 0, -.92, .08);
  const semelle = o.semelle ?? 0;
  return {
    k, root: k.root, mainG, mainD, semelle,
    poser: (p) => {
      pose(k, {...p, y: (p.y ?? 0) + semelle});
      if (o.visage) k.faceMat.map = o.visage(p.face ?? 'neutre');
    },
  };
};

const oreilles = (k: Figurine, couleur: string, r: number, x: number, y: number, dedans?: string) => {
  for (const s of [-1, 1]) {
    add(k.head, ball(r), couleur, s * x, y, -.02).scale.set(.45, 1, .85);
    if (dedans) add(k.head, ball(r * .66), dedans, s * (x + .04), y, .12).scale.set(.42, 1, .8);
  }
};

export {creerMarc} from './marc';

/** le visage du singe : masque clair et museau sous les traits habituels */
const visageMomo = (nom: string) => once('momo' + nom, () => paint(640, 360, (g) => {
  g.fillStyle = '#e8ab6b';
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(320 + s * 100, 150, 118, 112, 0, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.ellipse(320, 268, 196, 100, 0, 0, Math.PI * 2); g.fill();
  g.drawImage(faceTexture(nom, {brow: '#2a1710'}).image as HTMLCanvasElement, 0, 0);
  g.fillStyle = '#221b1d';
  g.beginPath(); g.ellipse(320, 206, 30, 18, 0, 0, Math.PI * 2); g.fill();
}));

export const creerMomo = (): Acteur => {
  const a = acteur({skin: '#6b3a22', shirt: '#ee3f36', collar: '#ee3f36', pants: '#1f4a86', shoes: '#19b9c4', sole: '#fff4e0', sleeveBand: '#ffb52e', hat: ['cap', '#18aebb']}, {semelle: .5, visage: visageMomo});
  const {k} = a;
  oreilles(k, '#6b3a22', .42, .98, .02, '#f0a184');
  add(k.head, ball(.13), '#ff5a45', 0, .98, 0);
  // médaillon banane
  add(k.trunk, tube(.44, .06, {seg: 32}), '#fff4d8', 0, 1.14, .52, 90);
  add(k.trunk, once('banane', () => { const g = new THREE.TorusGeometry(.24, .075, 10, 20, Math.PI * .8); g.rotateZ(Math.PI * 1.1); return shaded(g, .1); }), '#ffb300', 0, 1.24, .58);
  add(k.trunk, block(2.08, .18, 1.08, {r: .05}), '#23262e', 0, .05, 0);
  add(k.trunk, block(.3, .2, .08, {r: .03}), '#f0a72e', 0, .05, .55);
  // patins
  for (const g of [k.kneeL, k.kneeR]) {
    add(g, block(.3, .2, 1.3, {r: .05}), '#ff4d3a', 0, -1.1, .05);
    for (const z of [-.42, 0, .42]) add(g, tube(.19, .26, {seg: 18}), '#ffc637', 0, -1.31, z + .05, 0, 0, 90);
    add(g, tube(.17, .24, {seg: 14}), '#e8402f', 0, -1.08, .78, 0, 0, 90);
  }
  // queue
  add(k.trunk, once('queue', () => shaded(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, .2, -.5], [0, .1, -1.1], [.1, .5, -1.6], [.15, 1.2, -1.6], [.1, 1.5, -1.25], [.05, 1.3, -1]].map((p) => new THREE.Vector3(...p as [number, number, number]))), 30, .11, 8), .1)), '#6b3a22');
  return a;
};

export const creerMaire = (): Acteur => {
  const a = acteur({skin: '#f0bd97', shirt: '#26335c', collar: '#ffffff', pants: '#26335c', shoes: '#1d1d22', sole: '#1d1d22', hair: ['short', '#c9ccd2'], face: {brow: '#8d9199', blush: true}});
  const {k} = a;
  oreilles(k, '#e6ab84', .2, .8, -.02);
  add(k.trunk, block(.62, 1.1, .05, {r: .02}), '#ffffff', 0, 1.42, .5);
  add(k.trunk, block(.22, .95, .07, {r: .03}), '#c62f3b', 0, 1.36, .53);
  // écharpe tricolore
  for (const [c, d] of [['#2b57c8', -.2], ['#ffffff', 0], ['#e23b3b', .2]] as [string, number][]) {
    for (const f of [-1, 1]) add(k.trunk, block(.2, 2.5, .07, {r: .02}), c, d * .74, 1 + d * .7, f * .555, 0, 0, f * 45);
  }
  for (const s of [-1, 1]) add(k.head, block(.44, .15, .14, {r: .06}), '#c9ccd2', s * .19, -.2, .76, 0, s * 12, s * -12);
  return a;
};

export const creerBoulangere = (): Acteur => {
  const a = acteur({skin: '#c98a5e', shirt: '#f6f2ea', collar: '#f6f2ea', pants: '#5a6b8c', shoes: '#f4f4f4', hair: ['bob', '#2c1b17'], dungarees: '#e9675a', face: {brow: '#2c1b17', blush: true}});
  add(a.k.head, lathe('toque', [[0, .3], [.88, .3], [.9, .72], [1.02, .86], [1.12, 1.12], [1.02, 1.42], [.6, 1.56], [0, 1.6]], 36, .12), '#ffffff');
  add(a.k.trunk, block(1.7, 1.2, .08, {r: .05}), '#e9675a', 0, -.42, .56);
  return a;
};

const HABITS: Tenue[] = [
  {skin: '#f5c79f', shirt: '#ffc928', pants: '#3f6fd1', hair: ['pony', '#8a4a21']},
  {skin: '#8d5a3a', shirt: '#22a77c', pants: '#2f3340', hair: ['curly', '#1f1512'], glasses: '#2a2a2a'},
  {skin: '#f1c9a8', shirt: '#ffffff', stripe: '#2f7be0', pants: '#d8463c', hair: ['short', '#d9a441']},
  {skin: '#e0a679', shirt: '#8d55ff', pants: '#40424e', hair: ['long', '#3a2018'], skirt: '#5f36c7'},
  {skin: '#f5c79f', shirt: '#ff7a59', pants: '#5b4636', hat: ['beanie', '#2f7be0', '#ffffff']},
  {skin: '#b97a52', shirt: '#2aa7a0', pants: '#e8e2d4', hair: ['spiky', '#22222a'], hoodie: true},
  {skin: '#f3c6a0', shirt: '#f6f1e6', pants: '#7a5a48', hair: ['buns', '#b9b9c0'], glasses: '#c62f3b', dungarees: '#6f9b57'},
  {skin: '#f0bd97', shirt: '#33415f', pants: '#8a7a64', hat: ['cap', '#d8463c'], face: {freckles: true}},
];
export const creerHabitant = (i: number): Acteur => acteur(HABITS[i % HABITS.length]);

// ---------- objets ----------
/** croûte dorée avec ses coups de lame farinés ; v = 0 à la tranche, 1 à la pointe */
const croute = (grignes: number) => once('croute' + grignes, () => paint(512, 512, (g, l, h) => {
  const d = g.createLinearGradient(0, 0, l, 0);
  for (const [k, c] of [[0, '#a9622a'], [.25, '#cf8a42'], [.5, '#dda055'], [.75, '#cf8a42'], [1, '#a9622a']] as [number, string][]) d.addColorStop(k, c);
  g.fillStyle = d; g.fillRect(0, 0, l, h);
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 900; i++) { g.fillStyle = r() > .5 ? 'rgba(120,62,20,.16)' : 'rgba(255,226,170,.2)'; g.beginPath(); g.ellipse(r() * l, r() * h, 2 + r() * 7, 2 + r() * 5, 0, 0, 7); g.fill(); }
  for (let i = 0; i < grignes; i++) {
    const y = h * (1 - (i + .55) / grignes), t = h / grignes;
    g.save(); g.translate(l * .5, y); g.rotate(-.5);
    g.fillStyle = '#8e4b1c'; g.beginPath(); g.ellipse(0, 3, l * .2, Math.min(34, t * .34), 0, 0, 7); g.fill();
    g.fillStyle = '#f8dfae'; g.beginPath(); g.ellipse(0, -3, l * .19, Math.min(26, t * .25), 0, 0, 7); g.fill();
    g.restore();
  }
}));
const mie = () => once('mie', () => paint(256, 256, (g, l) => {
  g.fillStyle = '#c98a45'; g.fillRect(0, 0, l, l); g.fillStyle = '#fff0cd'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
  let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 98; g.fillStyle = r() > .4 ? '#ecd09c' : '#dcb87c'; g.beginPath(); g.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 3 + r() * 10, 3 + r() * 7, r() * 3, 0, 7); g.fill(); }
}));
/** pain : profil de révolution le long de y */
const pain = (cle: string, l: number, r: number, coupe: boolean, grignes: number) => {
  const g = new THREE.Group(), pts: [number, number][] = [];
  if (coupe) pts.push([0, 0], [r * .97, 0]);
  for (let i = coupe ? 1 : 0; i <= 20; i++) {
    const v = i / 20, bord = coupe ? Math.sqrt(Math.max(0, 1 - Math.max(0, (v - .3) / .7) ** 2)) : Math.max(0, 1 - Math.abs(2 * v - 1) ** 7) ** .6;
    pts.push([Math.max(0, r * bord), v * l]);
  }
  // le tour commence à l'arrière : les coups de lame tombent donc vers +z
  add(g, once('geo' + cle, () => shaded(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 28, -Math.PI, Math.PI * 2), 0)), plastic('#ffffff', {rough: .85, map: croute(grignes)}));
  if (coupe) add(g, once('tranche' + cle, () => shaded(new THREE.CircleGeometry(r * .97, 28).rotateX(Math.PI / 2), 0)), plastic('#ffffff', {rough: .95, map: mie()}), 0, -.012, 0);
  return g;
};
/** le croûton : bout de baguette couché sur y = 0, tranche tournée vers la droite de l'image */
export const crouton = () => {
  const g = new THREE.Group(), p = pain('crouton', .86, .33, true, 2);
  p.rotation.set(-.5, 0, Math.PI / 2, 'ZXY'); p.position.set(.36, .32, 0);
  const t = new THREE.Group(); t.add(p); t.rotation.y = -.62; g.add(t);
  return g;
};
/** baguette entière, longue de 3,4 unités le long de y */
export const baguette = () => pain('baguette', 3.4, .27, false, 6);
export const brioche = () => {
  const g = new THREE.Group();
  add(g, lathe('brio', [[0, 0], [.3, 0], [.5, .34], [.52, .42], [.4, .56], [0, .6]], 24), plastic('#c8752c', {rough: .5}));
  add(g, ball(.24), plastic('#b9641f', {rough: .45}), 0, .68, 0);
  return g;
};
export const croissant = () => {
  const g = new THREE.Group();
  for (let i = -3; i <= 3; i++) add(g, ball(.27), plastic(i % 2 ? '#d98b3a' : '#c97a2c', {rough: .5}), Math.sin(i * .42) * .62, -Math.cos(i * .42) * .62 + .5, 0, 0, 0, i * 24).scale.set(.62, 1 - Math.abs(i) * .2, 1 - Math.abs(i) * .17);
  return g;
};
/** miettes figées, réparties par une graine */
export const miettes = (n: number, rayon: number, graine = 1) => {
  const g = new THREE.Group();
  let s = graine;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * rayon, t = lerp(.035, .085, r());
    add(g, block(t * 2, t * 1.5, t * 1.8, {r: t * .4, shade: 0}), plastic(r() > .4 ? '#e0a050' : '#ffe2a8', {rough: .9}), Math.cos(a) * d, t * .7, Math.sin(a) * d, r() * 90, r() * 360, r() * 60);
  }
  return g;
};
/** miettes collées à une figurine (bouche et chemise) */
export const mettreMiettes = (a: Acteur, graine = 3) => {
  const tete = miettes(9, .3, graine), torse = miettes(14, .62, graine + 5), epaule = miettes(5, .3, graine + 9);
  tete.rotation.x = Math.PI / 2; tete.position.set(0, -.34, HEAD.r - .02); tete.scale.y = .8;
  torse.rotation.x = Math.PI / 2; torse.position.set(0, 1.25, .52);
  epaule.position.set(.6, 2, 0);
  a.k.head.add(tete); a.k.trunk.add(torse, epaule);
  return (visible: boolean) => { tete.visible = torse.visible = epaule.visible = visible; };
};
/** pluie de miettes au moment du croc : position d'une miette i à a secondes */
export const eclat = (n: number, graine = 11) => {
  const g = new THREE.Group(), m = Array.from({length: n}, (_, i) => { const p = miettes(1, 0, graine + i * 77); g.add(p); return p; });
  return {objet: g, jouer: (a: number) => {
    g.visible = a >= 0 && a < 1.4;
    m.forEach((p, i) => {
      const u = i * 2.4, v = 1.4 + (i * 37 % 17) / 9, t = clamp(a, 0, 1.4);
      p.position.set(Math.cos(u) * v * t * .8, (2.4 + (i % 5) * .5) * t - 7 * t * t, .3 + Math.abs(Math.sin(u)) * v * t);
      p.rotation.set(t * 9 + i, t * 7, 0);
    });
  }};
};
