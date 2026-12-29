// Accessoires de l'épisode : décapotable, caddie, brancard, pompe, panneau, clés, levier, table et assiettes, bâche.
import * as THREE from 'three';
import {add, ball, block, glowing, group, lathe, paint, plastic, rng, tube} from '../../blocs/figurine/kit';
import type {Acteur} from '../../blocs/figurine/personnages';

/** anneau ; `plastic` multiplie par la couleur des sommets, absente des géométries three */
export const tore = (...a: ConstructorParameters<typeof THREE.TorusGeometry>) => { const g = new THREE.TorusGeometry(...a); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
const dessin = (l: number, h: number, t: THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshStandardMaterial({map: t, roughness: .6, ...o}));
const POLICE = 'Montserrat, Poppins, Arial, sans-serif';

/** décapotable longue de 11 unités, avant vers +z ; l'assise est à y = 1,65 */
export const decapotable = (c: string) => {
  const g = new THREE.Group(), roues: THREE.Group[] = [], chrome = plastic('#dfe6ee', {rough: .25}), cuir = '#fff0d6';
  add(g, block(4.9, .5, 10.6, {r: .2}), c, 0, 1, 0);
  add(g, block(5, 1.35, 4.3, {r: .45}), c, 0, 1.85, 3.3); add(g, block(5, 1.45, 2.7, {r: .45}), c, 0, 1.9, -4.05);
  for (const s of [-1, 1]) { add(g, block(.5, 1.3, 5, {r: .2}), c, s * 2.25, 1.85, -.7); add(g, block(.08, .16, 9.4, {r: .03}), '#ffffff', s * 2.5, 1.65, 0); add(g, block(.12, .14, .7, {r: .05}), chrome, s * 2.52, 2.1, -1.2); }
  for (const s of [-1, 1]) { add(g, block(1.9, .5, 1.9, {r: .18}), cuir, s * 1.08, 1.4, -1.2); add(g, block(1.9, 1.9, .5, {r: .2}), cuir, s * 1.08, 2.3, -2.4, -8); }
  // pare-brise, tableau de bord et volant (côté −x, face à la caméra quand la voiture roule vers +x)
  const verre = new THREE.MeshStandardMaterial({color: '#bfe8ff', transparent: true, opacity: .28, roughness: .05});
  const pare = group(g, 0, 2.45, 1.25); pare.rotation.x = -.38; const v = add(pare, block(4.3, 1.25, .06, {r: .02}), verre, 0, .6, 0); v.castShadow = false;
  add(pare, block(4.6, .14, .16, {r: .05}), chrome, 0, 1.26, 0); for (const s of [-1, 1]) add(pare, block(.14, 1.3, .16, {r: .05}), chrome, s * 2.23, .62, 0);
  add(g, block(4.3, .5, .7, {r: .15}), '#33415f', 0, 2.35, 1.15);
  const volant = group(g, -1.08, 2.62, .45); volant.rotation.x = -1.15; const tour = group(volant); add(tour, tore(.62, .09, 10, 30), '#22262f'); add(tour, block(1.1, .14, .08, {r: .03}), '#22262f'); add(tour, tube(.16, .1), '#ff5a45', 0, 0, 0, 90);
  for (const s of [-1, 1]) {
    for (const z of [-3.4, 3.4]) { const r = group(g, s * 2.3, 1, z); add(r, tube(1.05, .8, {seg: 28}), '#22242b', 0, 0, 0, 0, 0, 90); add(r, tube(.62, .86, {seg: 24}), '#ffffff', 0, 0, 0, 0, 0, 90); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; add(r, ball(.12), '#aab4c4', s * .42, Math.cos(a) * .4, Math.sin(a) * .4); } roues.push(r); }
    add(g, tube(.5, .3, {seg: 24}), chrome, s * 1.65, 2, 5.42, 90); add(g, tube(.38, .34, {seg: 24}), glowing('#fff6d8', 1.1), s * 1.65, 2, 5.46, 90); add(g, block(.9, .4, .2, {r: .1}), '#e23b3b', s * 1.7, 2, -5.4);
  }
  for (const s of [-1, 1]) add(g, block(5.1, .4, .5, {r: .15}), chrome, 0, 1.05, s * 5.4);
  add(g, block(1.9, .5, .2, {r: .1}), '#22262f', 0, 1.6, 5.42);
  // bouche du réservoir, sur le flanc arrière
  add(g, tube(.3, .1, {seg: 24}), '#17171c', -2.5, 2.2, -4.75, 0, 0, 90); const trappe = add(g, tube(.33, .06, {seg: 24}), '#dfe6ee', -2.53, 2.2, -4.05, 0, 0, 90);
  return {objet: g, volant: tour, trappe, /** distance parcourue et angle du volant */ rouler: (d: number, a = 0) => { for (const r of roues) r.rotation.x = d / 1.05; tour.rotation.z = a; }};
};

export const caddie = () => {
  const g = new THREE.Group(), fil = '#8ea0b8', b = (l: number, h: number, p: number, x: number, y: number, z: number, c = fil) => add(g, block(l, h, p, {r: Math.min(l, h, p) * .4}), c, x, y, z);
  for (const y of [1.5, 2.3, 3.1]) { const k = 1 + (y - 1.5) * .08; for (const s of [-1, 1]) { b(.12, .12, 4 * k, s * 1.4 * k, y, 0); b(2.8 * k, .12, .12, 0, y, s * 2 * k); } }
  for (let i = -3; i <= 3; i++) { for (const s of [-1, 1]) { b(.09, 1.7, .09, s * 1.45, 2.3, i * .62); if (Math.abs(i) < 3) b(.09, 1.7, .09, i * .5, 2.3, s * 2.05); } b(.09, .09, 4, i * .42, 1.5, 0); }
  b(3.2, .24, .24, 0, 3.5, -2.5, '#ff5a45'); for (const s of [-1, 1]) { b(.12, .12, .7, s * 1.45, 3.4, -2.25); b(.14, 1.1, .14, s * 1.2, .95, -1.6); b(.14, 1.1, .14, s * 1.2, .95, 1.6); for (const z of [-1.6, 1.6]) add(g, tube(.36, .24, {seg: 20}), '#22242b', s * 1.2, .36, z, 0, 0, 90); }
  return g;
};
/** brancard long de 6 unités le long de z, toile à y = 0 */
export const brancard = () => {
  const g = new THREE.Group();
  for (const s of [-1, 1]) add(g, tube(.13, 9.4), '#b9793f', s * 1.35, 0, 0, 90);
  add(g, block(2.6, .16, 6, {r: .06}), '#ffffff', 0, 0, 0); add(g, block(2, .45, 1.1, {r: .2}), '#e8f1fb', 0, .25, -2.3);
  add(g, block(1.7, .05, .55, {r: .02}), '#e23b3b', 0, .1, 2.2); add(g, block(.55, .05, 1.7, {r: .02}), '#e23b3b', 0, .1, 2.2);
  return g;
};
const silhouette = (g: CanvasRenderingContext2D, x: number, y: number, k: number) => {
  g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.roundRect(-150, -20, 300, 82, 26); g.fill(); g.beginPath(); g.moveTo(-96, -14); g.lineTo(-58, -86); g.lineTo(58, -86); g.lineTo(100, -14); g.fill();
  for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 84, 66, 34, 0, 7); g.fill(); } g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-70, -22); g.lineTo(-44, -70); g.lineTo(-6, -70); g.lineTo(-6, -22); g.fill(); g.beginPath(); g.moveTo(8, -22); g.lineTo(8, -70); g.lineTo(46, -70); g.lineTo(74, -22); g.fill(); g.restore();
};
/** panneau « voitures interdites », disque centré en y = 5 */
export const interdit = () => {
  const g = new THREE.Group(), t = paint(768, 768, (c) => {
    c.fillStyle = '#e02a2a'; c.fillRect(0, 0, 768, 768); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(384, 384, 288, 0, 7); c.fill(); c.fillStyle = '#17171c'; silhouette(c, 384, 396, 1.45);
    c.save(); c.translate(384, 384); c.rotate(-Math.PI / 4); c.fillStyle = '#e02a2a'; c.fillRect(-310, -36, 620, 72); c.restore();
  });
  add(g, tube(.16, 5.4), '#aeb7c4', 0, 2.5, -.2); add(g, tube(1.92, .2, {seg: 48}), '#ffffff', 0, 5, 0, 90);
  const d = new THREE.Mesh(new THREE.CircleGeometry(1.82, 48), new THREE.MeshStandardMaterial({map: t, roughness: .95, color: '#e6e6e6'})); d.position.set(0, 5, .12); g.add(d);
  return g;
};
/** pompe à essence haute de 6 unités */
export const pompe = () => {
  const g = new THREE.Group();
  add(g, block(2.6, 5.6, 1.7, {r: .25}), '#ff5a45', 0, 2.8, 0); add(g, block(2.9, .4, 2, {r: .12}), '#ffffff', 0, .2, 0); add(g, block(2.7, .7, 1.8, {r: .2}), '#ffffff', 0, 5.6, 0);
  const e = dessin(1.9, 1.5, paint(380, 300, (c) => { c.fillStyle = '#12303a'; c.fillRect(0, 0, 380, 300); c.fillStyle = '#8dffcf'; c.textAlign = 'center'; c.font = `800 64px ${POLICE}`; c.fillText('ESSENCE', 190, 90, 340); c.font = `800 110px ${POLICE}`; c.fillText('0,00', 190, 230); })); e.position.set(0, 4.2, .87); g.add(e);
  add(g, block(1.9, .9, .06, {r: .02}), '#ffd12e', 0, 2.3, .86);
  return g;
};
/** petite maison de poche, haute d'une unité et demie */
export const maisonnette = (mur: string, toit: string) => {
  const g = new THREE.Group(); add(g, block(1, .9, .9, {r: .05}), mur, 0, .45, 0);
  for (const s of [-1, 1]) add(g, block(.82, .12, 1.1, {r: .03}), toit, s * .29, 1.13, 0, 0, 0, s * -42);
  add(g, block(.6, .5, .8, {r: .02}), mur, 0, .95, 0, 0, 0, 45);
  add(g, block(.26, .46, .06, {r: .02}), '#5a3a2a', -.2, .24, .46); add(g, block(.24, .24, .06, {r: .02}), '#8fd6ff', .24, .5, .46);
  return g;
};
export const cles = () => {
  const g = new THREE.Group(), or = plastic('#ffc928', {rough: .25}); add(g, tore(.42, .06, 10, 28), plastic('#c8d2de', {rough: .25}), 0, -.4, 0);
  for (const [a, k] of [[14, 1], [-16, .85]]) { const c = group(g, 0, -.76, .04 * k); c.rotation.z = a * Math.PI / 180; add(c, tore(.26, .09, 10, 24), or, 0, -.3, 0); add(c, block(.14, 1.2, .1, {r: .04}), or, 0, -1.1, 0); for (const y of [-1.3, -1.58]) add(c, block(.3, .13, .1, {r: .03}), or, .16, y, 0); }
  add(g, block(.5, .7, .16, {r: .08}), '#e23b3b', .5, -.95, 0, 0, 0, 38);
  return g;
};
/** boîte de vitesses vue de face : `k` = 0 avance, 1 recule */
export const levier = () => {
  const g = new THREE.Group(); add(g, block(3.6, 4.6, .5, {r: .25}), '#33415f', 0, 0, -.3);
  const f = dessin(3.1, 4.1, paint(620, 820, (c) => {
    c.fillStyle = '#1f2940'; c.fillRect(0, 0, 620, 820); c.fillStyle = '#0c111d'; c.beginPath(); c.roundRect(130, 80, 90, 660, 45); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 190px ${POLICE}`;
    c.fillStyle = '#7ee08a'; c.fillText('D', 420, 210); c.fillStyle = '#ff6a5a'; c.fillText('R', 420, 610); c.fillStyle = '#5b6b8c'; c.fillRect(350, 404, 140, 12);
  })); f.position.z = -.02; g.add(f);
  const m = group(g, -.68, 0, 0); add(m, tube(.16, 1.3), plastic('#dfe6ee', {rough: .25}), 0, 0, .6, 90); add(m, ball(.52), '#ff5a45', 0, 0, 1.35); const o = group(m, 0, 0, 1.35);
  return {objet: g, pommeau: o, regler: (k: number) => { m.position.y = 1.05 - 2.05 * k; }};
};
export const assiette = (pleine: boolean) => {
  const g = new THREE.Group(); add(g, lathe('assiette', [[0, 0], [.5, 0], [.92, .14], [.95, .17], [.5, .05], [0, .05]], 40, .04), '#ffffff'); add(g, tore(.84, .025, 6, 48), '#5fa8ff', 0, .15, 0, 90);
  if (pleine) { const r = rng(4); for (let i = 0; i < 26; i++) add(g, ball(.1), '#62b84a', (r() - .5) * .7 - .16, .1 + r() * .13, (r() - .5) * .8); add(g, lathe('puree', [[0, .3], [.2, .26], [.34, .1], [.36, 0], [0, 0]], 20), '#ffe08a', .3, .06, .05); add(g, block(.3, .14, .52, {r: .07}), '#b5622e', .12, .12, .36, 0, 40); }
  return g;
};
const portrait = (c: CanvasRenderingContext2D, x: number, y: number, k: number, haut: string, coiffe: string) => {
  c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = haut; c.beginPath(); c.roundRect(-70, 60, 140, 130, 26); c.fill(); c.fillStyle = '#ffb67f'; c.beginPath(); c.roundRect(-62, -58, 124, 122, 26); c.fill(); c.fillStyle = coiffe; c.beginPath(); c.roundRect(-70, -80, 140, 52, 24); c.fill();
  c.fillStyle = '#21141a'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 26, -4, 8, 14, 0, 0, 7); c.fill(); } c.strokeStyle = '#21141a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(0, 18, 20, .3, 2.84); c.stroke(); c.restore();
};
/** photo de famille ; sans le petit frère, sa place reste blanche */
export const photo = (complete: boolean) => {
  const g = new THREE.Group(); add(g, block(4.3, 3.3, .2, {r: .06}), '#c98a45', 0, 0, 0);
  const f = dessin(3.8, 2.8, paint(760, 560, (c) => { c.fillStyle = '#bfe4ff'; c.fillRect(0, 0, 760, 560); c.fillStyle = '#7cc65e'; c.fillRect(0, 430, 760, 130); portrait(c, 380, 250, 1.35, '#6f9b57', '#b9b9c0'); portrait(c, 170, 340, 1.1, '#0473de', '#48261b'); if (complete) portrait(c, 595, 360, 1, '#f08a24', '#48261b'); else { c.setLineDash([16, 14]); c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.beginPath(); c.roundRect(515, 270, 160, 280, 34); c.stroke(); } })); f.position.z = .11; g.add(f);
  return g;
};
/** la salle à manger : table en z = 0, mur du fond en z = −6 */
export const salle = () => {
  const g = new THREE.Group(), papier = paint(512, 512, (c) => { c.fillStyle = '#ffe2b8'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#ffd59b'; for (let i = 0; i < 4; i++) c.fillRect(i * 128, 0, 64, 512); c.fillStyle = '#ff9f7a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(96 + i * 128, 64 + j * 128 + (i % 2) * 64, 9, 0, 7); c.fill(); } });
  papier.wrapS = papier.wrapT = THREE.RepeatWrapping; papier.repeat.set(5, 2);
  add(g, block(34, .5, 26, {r: .05, shade: 0}), '#d99a5b', 0, -.25, 3); for (let i = -8; i <= 8; i++) add(g, block(.05, .02, 26, {r: .005, shade: 0}), '#b9793f', i * 2, .01, 3);
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(34, 14), new THREE.MeshStandardMaterial({map: papier, roughness: .95})); mur.position.set(0, 7, -6); mur.receiveShadow = true; g.add(mur);
  add(g, block(34, .9, .3, {r: .08}), '#ffffff', 0, .45, -5.9);
  // fenêtre sur le ciel
  const ciel = new THREE.MeshBasicMaterial({color: '#8fd2ff'}), vitre = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.6), ciel); vitre.position.set(6.6, 6.4, -5.9); g.add(vitre);
  for (const [l, h, x, y] of [[.35, 5.2, 4.4, 6.4], [.35, 5.2, 8.8, 6.4], [4.8, .35, 6.6, 4], [4.8, .35, 6.6, 8.8], [.18, 4.6, 6.6, 6.4], [4.4, .18, 6.6, 6.6]]) add(g, block(l, h, .3, {r: .06}), '#ffffff', x, y, -5.75);
  for (const s of [-1, 1]) add(g, block(1.3, 5.8, .3, {r: .14}), '#e9675a', 6.6 + s * 2.7, 6.2, -5.4);
  add(g, block(5.4, .3, 3.6, {r: .14}), '#c98850', 0, 2.5, 0); add(g, block(4.8, .3, 3, {r: .08}), '#a8673a', 0, 2.25, 0); for (const x of [-2.1, 2.1]) for (const z of [-1.2, 1.2]) add(g, block(.36, 2.2, .36, {r: .08}), '#a8673a', x, 1.1, z);
  // suspension au-dessus de la table
  add(g, tube(.04, 5), '#5a4638', 0, 11, 0); add(g, lathe('abat', [[.3, .9], [1.3, 0], [1.24, 0], [.24, .84]], 36), '#ff7a59', 0, 7.8, 0); add(g, ball(.34), glowing('#fff0c8', 1.1), 0, 7.95, 0);
  return {objet: g, ciel: (c: string) => ciel.color.set(c)};
};
/** bâche posée sur la voiture : `k` = 0 en place, 1 arrachée */
export const bache = () => {
  const n = 40, geo = new THREE.PlaneGeometry(1, 1, n, n), p = geo.attributes.position as THREE.BufferAttribute, o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color: '#8fa4bd', roughness: .85, side: THREE.DoubleSide})); o.castShadow = true;
  return {objet: o, jouer: (k: number) => {
    for (let i = 0; i < p.count; i++) {
      const u = (i % (n + 1)) / n - .5, v = Math.floor(i / (n + 1)) / n - .5, x = u * 8.6, z = v * 14.4, dx = Math.max(0, Math.abs(x) - 2.6), dz = Math.max(0, Math.abs(z) - 5.4), bord = Math.max(dx, dz);
      const cab = 1.25 * Math.exp(-(((z - .9) / 2.3) ** 4)), y = 2.75 + cab - 1.65 * bord + .1 * Math.sin(x * 3 + z * 2) + .08 * Math.sin(z * 4.3);
      p.setXYZ(i, Math.sign(x) * (Math.min(2.6, Math.abs(x)) + dx * .28), Math.max(.06, y) + k * (3.4 + 1.2 * Math.sin(v * 5 + k * 5)), Math.sign(z) * (Math.min(5.4, Math.abs(z)) + dz * .28) * (1 - .3 * k) - 15 * k * k);
    }
    p.needsUpdate = true; geo.computeVertexNormals();
  }};
};
/** même visage, survêtement orange : on échange le rouge et le bleu des tissus, la peau et les cheveux restent */
export const enOrange = (a: Acteur) => {
  const vus = new Map<THREE.Material, THREE.Material>();
  a.root.traverse((o) => {
    const m = o as THREE.SkinnedMesh; if (!m.isMesh) return;
    if (m.isSkinnedMesh) { m.geometry = m.geometry.clone(); const c = m.geometry.attributes.color as THREE.BufferAttribute; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getZ(i), c.getY(i) * .82, c.getX(i)); return; }
    const x = m.material as THREE.MeshStandardMaterial; if (!x.color || x.color.b < x.color.r + .12) return;
    if (!vus.has(x)) { const n = x.clone(); n.color.setRGB(x.color.b, x.color.g * .82, x.color.r); vus.set(x, n); }
    m.material = vus.get(x)!;
  });
  return a;
};
export const bouee = (c: string) => { const g = new THREE.Group(); for (let i = 0; i < 8; i++) add(g, tore(1.35, .46, 14, 8, Math.PI / 4), i % 2 ? '#ffffff' : c, 0, 0, 0, 90, 0, i * 45); return g; };
/** plantes qui débordent d'une voiture devenue jardinière */
export const plantes = () => {
  const g = new THREE.Group(), r = rng(21);
  for (let i = 0; i < 46; i++) { const x = (r() - .5) * 3.6, z = (r() - .5) * 3.6 - .9, h = 2.5 + r() * 1.1; add(g, ball(.55), ['#4f9a4a', '#62b84a', '#7cc65e'][i % 3], x, h, z); if (i % 2) add(g, ball(.24), ['#ff5a6e', '#ffc928', '#ff8fb0', '#ffffff'][i % 4], x * 1.04, h + .5, z + .2); }
  return g;
};
/** toit à deux pans et murs de côté : la façade de la rue devient une vraie maison */
export const toit = (mur: string, tuile: string) => {
  const g = new THREE.Group(), f = new THREE.Shape([[-5, 0], [5, 0], [0, 4.2]].map((p) => new THREE.Vector2(p[0], p[1])));
  const pignon = new THREE.Mesh(new THREE.ExtrudeGeometry(f, {depth: 9, bevelEnabled: false}), new THREE.MeshStandardMaterial({color: mur, roughness: .7})); pignon.position.set(0, 14.8, -9); pignon.castShadow = pignon.receiveShadow = true; g.add(pignon);
  for (const s of [-1, 1]) { add(g, block(6.9, .5, 10.4, {r: .12}), tuile, s * 2.62, 17.05, -4.1, 0, 0, s * -40); add(g, block(.3, 14.8, 8.4, {r: .03, shade: .1}), mur, s * 4.84, 7.4, -5.2); }
  add(g, tube(.9, .3, {seg: 30}), '#ffffff', 0, 16.2, .02, 90); add(g, tube(.66, .32, {seg: 30}), '#6d87a0', 0, 16.2, .06, 90);
  return g;
};
