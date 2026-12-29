// Tout ce qui existe dans le film, construit une fois. Chaque image repart d'un monde vide, puis le plan place ce qu'il montre.
import * as THREE from 'three';
import {AMBIANCES, creerAmbiance, type Ambiance, type NomAmbiance} from '../../blocs/decors/ambiance';
import {ECHELLE, creerChezMarc, creerVille} from '../../blocs/decors/ville';
import {creerRue} from '../../blocs/decors/rue';
import {PROPS, add, block, group, paint, tube, type Pose} from '../../blocs/figurine/kit';
import {baguette, brioche, creerBoulangere, creerHabitant, creerMaire, creerMarc, creerMomo, croissant, crouton, eclat, mettreMiettes, miettes, type Acteur} from '../../blocs/figurine/personnages';
import {petitPigeon} from '../../blocs/figurine/animaux';
import {creerNuages, creerPigeon, type PosePigeon} from './pigeon';

export type V3 = [number, number, number];
/** mètres de la ville → unités de la scène */
export const M = (x: number, y: number, z: number): V3 => [x * ECHELLE, y * ECHELLE, z * ECHELLE];

/** la liste de Momo : tout est coché, sauf la dernière ligne */
const feuille = () => paint(512, 720, (g, l, h) => {
  g.fillStyle = '#fffbef'; g.fillRect(0, 0, l, h);
  g.fillStyle = '#23263a'; g.textAlign = 'center'; g.font = '800 62px Poppins, Arial, sans-serif'; g.fillText('CROÛTONS', l / 2, 86);
  g.fillRect(40, 112, l - 80, 6);
  g.textAlign = 'left'; g.font = '700 50px Poppins, Arial, sans-serif';
  ['Le maire', 'La boulangère', 'Mamie Odette', 'Le facteur', 'Les pompiers', 'Tout le monde', 'Marc'].forEach((n, i) => {
    const y = 188 + i * 78, marc = n === 'Marc';
    if (marc) { g.fillStyle = '#ffe28a'; g.fillRect(28, y - 54, l - 56, 74); }
    g.strokeStyle = '#23263a'; g.lineWidth = 6; g.strokeRect(44, y - 42, 46, 46);
    if (!marc) { g.strokeStyle = '#1da35b'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(50, y - 22); g.lineTo(64, y - 6); g.lineTo(96, y - 50); g.stroke(); }
    g.fillStyle = marc ? '#d8322b' : '#23263a'; g.fillText(n, 116, y);
  });
});

/** panneau de sortie d'agglomération */
const sortie = () => {
  const g = new THREE.Group(), t = paint(640, 256, (c, l, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, l, h); c.strokeStyle = '#d8322b'; c.lineWidth = 22; c.strokeRect(11, 11, l - 22, h - 22);
    c.fillStyle = '#17171c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 96px Poppins, Arial, sans-serif'; c.fillText('CETTE VILLE', l / 2, h / 2 + 6, l - 90);
    c.strokeStyle = '#d8322b'; c.lineWidth = 24; c.beginPath(); c.moveTo(20, h - 20); c.lineTo(l - 20, 20); c.stroke();
  });
  add(g, block(5.4, 2.2, .16, {r: .06}), '#f2f2f2', 0, 5.2, 0);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.05), new THREE.MeshStandardMaterial({map: t, roughness: .5})); f.position.set(0, 5.2, .1); g.add(f);
  for (const s of [-1, 1]) add(g, tube(.1, 6.2), '#9aa0a8', s * 1.7, 3.1, -.12);
  return g;
};

export type Monde = ReturnType<typeof creerMonde>;
export const creerMonde = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) => {
  const lumiere = creerAmbiance(renderer, scene);
  const ville = creerVille(), chez = creerChezMarc(), pigeon = creerPigeon(), nuages = creerNuages();
  ville.racine.add(pigeon.racine);
  nuages.scale.setScalar(ECHELLE);
  const panneau = sortie(); panneau.position.set(...M(-28.2, 0, 59)); panneau.rotation.y = Math.PI; // lisible en arrivant de la ville
  const rue = creerRue([
    {mur: '#efd9b4', porte: '#2f8f83', numero: '1', drapeau: true, enseigne: {texte: 'MAIRIE', fond: '#23418f', encre: '#ffffff'}},
    {mur: '#f3c9b0', porte: '#c94f3d', numero: '3', store: '#e9675a', enseigne: {texte: 'BOULANGERIE', fond: '#7a3b24', encre: '#ffe3b0'}},
    {mur: '#e9e2d0', porte: '#3b67c4', numero: '5'},
    {mur: '#f2dfa8', porte: '#8e4fa8', numero: '7'},
    {mur: '#dfe6d6', porte: '#d98a2b', numero: '9'},
  ]);
  const face = creerRue(['#e6d3b6', '#e8c5b0', '#d9dccb', '#efdcb0', '#dcd3e4'].map((mur, i) => ({mur, porte: ['#7a5a48', '#4a7a5a', '#a8483f', '#37506f', '#5a7f8f'][i], numero: String(2 + i * 2)})));
  face.racine.position.z = 28.8; face.racine.rotation.y = Math.PI;
  const blocRue = new THREE.Group(); blocRue.add(rue.racine, face.racine);

  const marc = creerMarc(), momo = creerMomo(), maire = creerMaire(), boulangere = creerBoulangere();
  const foule = Array.from({length: 14}, (_, i) => creerHabitant(i));
  const miettesMarc = mettreMiettes(marc, 3), miettesMomo = mettreMiettes(momo, 8);
  const objets = {
    crouton: crouton(), crouton2: crouton(), baguette: baguette(), brioche: brioche(), croissant: croissant(), panneau,
    croutons: group(null), // un croûton sur chaque marche
    miettesSol: miettes(26, 1.5, 17),
    liste: (() => { const g = new THREE.Group(); add(g, block(1.9, 2.66, .05, {r: .02, shade: 0}), '#fffbef'); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 2.58), new THREE.MeshStandardMaterial({map: feuille(), roughness: .8})); f.position.z = .032; g.add(f); return g; })(),
    horloge: (() => { const g = new THREE.Group(); PROPS.clock(g, 0, 0, 0, 12, 0); return g; })(),
    tas: group(null), // croûtons en vol
  };
  for (const p of rue.portes) { const c = crouton(); c.position.set(p.x, .36, 1.15); c.rotation.y = p.x; c.scale.setScalar(1.25); objets.croutons.add(c); }
  for (let i = 0; i < 40; i++) objets.tas.add(crouton());
  const pigeons = Array.from({length: 6}, (_, i) => petitPigeon(['#8f9bb0', '#a3aec2', '#7c889e', '#c9c4bd', '#8f9bb0', '#6f7b92'][i]));
  const pluie = eclat(22);

  const acteurs: Acteur[] = [marc, momo, maire, boulangere, ...foule], lieux = {ville: ville.racine, rue: blocRue, chez};
  const tout = [...acteurs.map((a) => a.root), ...Object.values(objets), ...pigeons.map((p) => p.racine), pluie.objet, nuages, ...Object.values(lieux)];
  scene.add(...acteurs.map((a) => a.root), ...Object.values(objets), ...pigeons.map((p) => p.racine), pluie.objet, nuages, ...Object.values(lieux));
  const tampon = new THREE.Vector3();

  return {
    marc, momo, maire, boulangere, foule, objets, pigeons, rue, pigeon, nuages, pluie, camera, lumiere,
    vider: (lieu: keyof typeof lieux) => {
      for (const o of tout) { if (o.parent !== scene) { o.removeFromParent(); scene.add(o); } o.visible = false; }
      for (const o of [...Object.values(objets), pluie.objet]) { if (o === panneau) continue; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
      lieux[lieu].visible = true;
      pigeon.racine.visible = lieu === 'ville';
      nuages.visible = lieu === 'ville'; nuages.position.set(0, -215 * ECHELLE, 0); panneau.visible = lieu === 'ville';
      for (const p of rue.portes) p.ouvrir(0);
      for (const p of lumiere.points) p.intensity = 0;
      miettesMarc(false); miettesMomo(false);
    },
    miettesMarc, miettesMomo,
    eclairer: (nom: NomAmbiance, centre: V3, etendue: number, lune?: V3, reglages?: Partial<Ambiance>) => {
      const a: Ambiance = {...AMBIANCES[nom], ...reglages};
      lumiere.regler(a, camera, tampon.set(...centre), etendue, lune);
      ville.nuit(a.nuit); rue.nuit(a.nuit); face.nuit(a.nuit);
      (nuages.material as THREE.MeshStandardMaterial).color.set(a.nuit > .9 ? '#7f8fd0' : a.nuit > 0 ? '#ffc6a0' : '#ffffff');
    },
    lampe: (i: number, p: V3, force: number, portee = 60, couleur = '#ffc27a') => { const l = lumiere.points[i]; l.position.set(...p); l.intensity = force; l.distance = portee; l.color.set(couleur); },
    jouer: (a: Acteur, p: Pose) => { a.root.visible = true; a.poser(p); },
    /** pose un objet dans la scène */
    placer: (o: THREE.Object3D, x: number, y: number, z: number, ry = 0, s = 1, rx = 0, rz = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); },
    /** met un objet dans la main ; la rotation est en degrés */
    tenir: (a: Acteur, main: 'G' | 'D', o: THREE.Object3D, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s = 1) => {
      o.visible = true; (main === 'G' ? a.mainG : a.mainD).add(o); o.position.set(...p); o.rotation.set(r[0] * Math.PI / 180, r[1] * Math.PI / 180, r[2] * Math.PI / 180); o.scale.setScalar(s);
    },
    oiseau: (p: Partial<PosePigeon> = {}) => pigeon.poser({tete: [-23, 78, 200], cap: 0, tangage: 6, bec: 0, paupiere: .25, ailes: 0, battement: 0, ...p}),
  };
};
