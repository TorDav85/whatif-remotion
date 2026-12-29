// Accessoires de l'épisode : seau, parapluie, poêle, réverbère, voiture, bouées, traces de rouge à lèvres.
import * as THREE from 'three';
import {HEAD, add, ball, block, glowing, lathe, paint, plastic, tube} from '../../blocs/figurine/kit';
import type {Acteur} from '../../blocs/figurine/personnages';

/** anneau ; `plastic` multiplie par la couleur des sommets, absente des géométries three */
const tore = (...a: ConstructorParameters<typeof THREE.TorusGeometry>) => { const g = new THREE.TorusGeometry(...a); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };

/** seau posé à l'envers : l'ouverture est en y = 0 */
export const seau = () => {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({color: '#9fb0c4', roughness: .35, metalness: .25, side: THREE.DoubleSide});
  add(g, lathe('seau', [[1.12, 0], [1.16, .04], [1.1, .1], [1, .8], [.9, 1.6], [.86, 1.66], [0, 1.66]], 40, .1), m);
  for (const y of [.55, 1.1]) add(g, new THREE.TorusGeometry(1.05 - y * .1, .035, 8, 40), m, 0, y, 0, 90);
  const a = add(g, tore(1.1, .045, 8, 30, Math.PI), plastic('#6d7a8c'), 0, .1, 0, 200); a.scale.y = 1.05;
  for (const s of [-1, 1]) add(g, ball(.1), '#6d7a8c', s * 1.12, .12, 0);
  return g;
};
/** parapluie de rayon 1, manche vers le bas, sommet en y = 0 */
export const parapluie = (c1: string, c2: string) => {
  const g = new THREE.Group();
  for (let i = 0; i < 8; i++) add(g, new THREE.SphereGeometry(1, 6, 10, i * Math.PI / 4, Math.PI / 4, 0, 1.25), new THREE.MeshStandardMaterial({color: i % 2 ? c1 : c2, roughness: .6, side: THREE.DoubleSide}), 0, -1, 0);
  add(g, tube(.04, 2.1), '#5a4638', 0, -1.05, 0); add(g, ball(.07), '#5a4638', 0, .04, 0);
  add(g, tore(.14, .045, 8, 16, Math.PI), '#5a4638', .14, -2.1, 0, 0, 0, 180);
  return g;
};
/** poêle : centre du fond en 0, manche vers +z */
export const poele = () => {
  const g = new THREE.Group();
  add(g, lathe('poele', [[0, 0], [.86, 0], [1.02, .2], [1.06, .2], [.92, -.06], [0, -.06]], 40, .05), plastic('#33363f', {rough: .4}));
  add(g, block(.22, .12, 1.7, {r: .05}), '#d8463c', 0, .12, 1.8);
  return g;
};
export const reverbere = () => {
  const g = new THREE.Group();
  add(g, tube(.4, .5), '#2f4a44', 0, .25, 0); add(g, tube(.15, 8), '#2f4a44', 0, 4.2, 0); add(g, block(.9, 1.1, .9, {r: .12}), glowing('#ffe0a0', 1.15), 0, 8.7, 0); add(g, block(1.2, .22, 1.2, {r: .08}), '#2f4a44', 0, 9.35, 0); add(g, ball(.16), '#2f4a44', 0, 9.6, 0);
  return g;
};
/** petite voiture, longue de 11 unités le long de z */
export const voiture = (c: string) => {
  const g = new THREE.Group();
  add(g, block(5, 1.7, 11, {r: .5}), c, 0, 1.75, 0); add(g, block(4.4, 1.7, 5.6, {r: .5}), c, 0, 3.2, -.4);
  add(g, block(4.5, 1.05, 4.5, {r: .2}), '#22314d', 0, 3.3, -.4); add(g, block(3.7, 1.05, 5.75, {r: .2}), '#22314d', 0, 3.3, -.4);
  for (const s of [-1, 1]) {
    for (const z of [-3.4, 3.4]) { add(g, tube(1, .8, {seg: 24}), '#22242b', s * 2.3, 1, z, 0, 0, 90); add(g, tube(.5, .86, {seg: 20}), '#d5dae2', s * 2.3, 1, z, 0, 0, 90); }
    add(g, block(1, .55, .2, {r: .1}), glowing('#fff3cf', 1.15), s * 1.6, 1.9, 5.48); add(g, block(.9, .45, .2, {r: .1}), '#e23b3b', s * 1.7, 1.9, -5.48);
  }
  for (const s of [-1, 1]) add(g, block(4.9, .4, .5, {r: .15}), '#cfd5de', 0, 1.05, s * 5.4);
  return g;
};
export const bouee = (c: string) => { const g = new THREE.Group(); for (let i = 0; i < 8; i++) add(g, tore(1.35, .46, 14, 8, Math.PI / 4), i % 2 ? '#ffffff' : c, 0, 0, 0, 90, 0, i * 45); return g; };
export const canard = () => {
  const g = new THREE.Group(); add(g, tore(1.45, .62, 16, 40), '#ffd12e', 0, 0, 0, 90);
  add(g, ball(.78), '#ffd12e', 0, 1.35, 1.75); add(g, block(.8, .22, .6, {r: .1}), '#ff8a1f', 0, 1.2, 2.55);
  for (const s of [-1, 1]) add(g, ball(.13), '#17171c', s * .36, 1.62, 2.38);
  add(g, ball(.4), '#ffd12e', 0, .5, -2.05, -30).scale.set(.8, .7, 1.4);
  return g;
};

/** traces de baisers collées sur la tête, la casquette et le torse */
export const mettreBisous = (a: Acteur) => {
  const map = paint(256, 192, (g) => {
    g.clearRect(0, 0, 256, 192); g.fillStyle = '#e3122f';
    g.beginPath(); g.moveTo(14, 92); g.bezierCurveTo(50, 40, 88, 8, 128, 42); g.bezierCurveTo(168, 8, 206, 40, 242, 92); g.bezierCurveTo(190, 78, 160, 84, 128, 86); g.bezierCurveTo(96, 84, 66, 78, 14, 92); g.fill();
    g.beginPath(); g.moveTo(20, 102); g.bezierCurveTo(70, 104, 100, 104, 128, 104); g.bezierCurveTo(156, 104, 186, 104, 236, 102); g.bezierCurveTo(200, 170, 160, 184, 128, 184); g.bezierCurveTo(96, 184, 56, 170, 20, 102); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.lineWidth = 4; for (let i = 0; i < 13; i++) { g.beginPath(); g.moveTo(26 + i * 17, 30); g.lineTo(34 + i * 15.6, 176); g.stroke(); }
  });
  const m = new THREE.MeshStandardMaterial({map, transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -3, side: THREE.DoubleSide}), tout: THREE.Object3D[] = [];
  const colle = (p: THREE.Object3D, x: number, y: number, z: number, l: number, ry: number, rz: number) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(l, l * .75), m); q.position.set(x, y, z); q.rotation.set(0, ry, rz); q.renderOrder = 2; p.add(q); tout.push(q); };
  const R = HEAD.r + .03;
  for (const [deg, y, l, rz] of [[-38, .16, .42, .4], [36, -.3, .4, -.35], [-22, -.42, .34, -.2], [44, .2, .3, .3], [4, .36, .32, .1]]) { const an = deg * Math.PI / 180; colle(a.k.head, Math.sin(an) * R, y, Math.cos(an) * R, l, an, rz); }
  for (const [x, y, l, rz] of [[-.62, 1.62, .56, .35], [.62, 1.7, .48, -.3], [.66, .72, .6, .25], [-.6, .6, .5, -.4], [0, 1.15, .5, .1]]) colle(a.k.trunk, x, y, x === 0 ? .66 : .55, l, 0, rz);
  return (v: boolean) => { for (const o of tout) o.visible = v; };
};
export const coeur = () => {
  const s = new THREE.Shape(); s.moveTo(0, -.9); s.bezierCurveTo(-1.6, .1, -.9, 1.2, 0, .45); s.bezierCurveTo(.9, 1.2, 1.6, .1, 0, -.9);
  const g = new THREE.ExtrudeGeometry(s, {depth: .3, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 4}); g.translate(0, 0, -.15);
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: '#ff4d6d', emissive: '#ff2d55', emissiveIntensity: .35, roughness: .35, fog: false}));
};
/** sommet de la tour Eiffel : plancher de 8 × 8 unités, garde-corps, pointe derrière */
export const sommet = () => {
  const g = new THREE.Group(), c = '#8a5f3d';
  add(g, block(9, .5, 9, {r: .08}), c, 0, -.25, 0); add(g, block(7.6, .8, 7.6, {r: .08}), '#6f4a2f', 0, -.85, 0);
  for (let i = -4; i <= 4; i++) add(g, block(.05, .02, 8.8, {r: .005, shade: 0}), '#6f4a2f', i, .01, 0);
  for (const s of [-1, 1]) {
    for (const y of [1.1, 2]) { add(g, block(9, .14, .14, {r: .05}), c, 0, y, s * 4.35); add(g, block(.14, .14, 9, {r: .05}), c, s * 4.35, y, 0); }
    for (let i = 0; i <= 8; i++) { add(g, block(.1, 2, .1, {r: .03}), c, -4.35 + i * 1.0875, 1, s * 4.35); add(g, block(.1, 2, .1, {r: .03}), c, s * 4.35, 1, -4.35 + i * 1.0875); }
  }
  return g;
};
/** tube de rouge à lèvres, long de 3 unités vers +y, pointe en 0 */
export const batonRouge = () => {
  const g = new THREE.Group();
  add(g, lathe('raisin', [[0, 0], [.22, .06], [.34, .24], [.36, 1.1], [0, 1.1]], 28, .05), plastic('#e3122f', {rough: .2}), 0, 0, 0);
  add(g, tube(.44, .9, {seg: 28}), plastic('#ffd667', {rough: .25}), 0, 1.4, 0); add(g, tube(.54, 1.3, {seg: 28}), plastic('#2a2230', {rough: .3}), 0, 2.4, 0);
  return g;
};
