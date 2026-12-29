// Tout ce qui existe dans l'épisode, construit une fois. Chaque image repart d'un monde vide, puis le plan place ce qu'il montre.
import * as THREE from 'three';
import {AMBIANCES, creerAmbiance, type Ambiance, type NomAmbiance} from '../../blocs/decors/ambiance';
import {creerDebris, creerVide, rendreEffacable, type Effacement} from '../../blocs/decors/effacer';
import {creerRue} from '../../blocs/decors/rue';
import {ECHELLE, ILE, creerVille} from '../../blocs/decors/ville';
import {PROPS, add, group, tube, type Pose} from '../../blocs/figurine/kit';
import {creerBoulangere, creerHabitant, creerMaire, creerMarc, creerMomo, type Acteur} from '../../blocs/figurine/personnages';
import type {V3} from '../../blocs/film';
import {assiette, bache, bouee, brancard, caddie, cles, decapotable, enOrange, interdit, levier, maisonnette, photo, plantes, pompe, salle, toit} from './objets';

/** mètres de la ville → unités de la scène */
export const M = (x: number, y: number, z: number): V3 => [x * ECHELLE, y * ECHELLE, z * ECHELLE];
export type Lieu = 'ville' | 'rue' | 'salle' | 'vide';
/** centre des portes de la rue ; la maison bleue est à l'écart, au bout */
export const PORTE = {bleue: -39.3, ecole: -21.3, piscine: -11.3, boulangerie: -1.3, mairie: 8.7, marc: 18.7};
export const MILIEU = {bleue: -38, ecole: -20, piscine: -10, boulangerie: 0, mairie: 10, marc: 20};
export const SOL_ROUTE = -.35;

export type Monde = ReturnType<typeof creerMonde>;
export const creerMonde = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) => {
  const lumiere = creerAmbiance(renderer, scene), ville = creerVille(); lumiere.lune.visible = false;
  const prairie = new THREE.Mesh(new THREE.CircleGeometry(9000, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#7cbf5a', roughness: 1})); prairie.position.y = ILE.y - .3; prairie.receiveShadow = true; ville.racine.add(prairie);
  const videVille = creerVide(30, (ILE.y - .9) * ECHELLE), videRue = creerVide(6, -.72), effacer = {ville: rendreEffacable(ville.racine)};

  const tuiles = ['#3f8fe0', '#e9675a', '#2aa7a0', '#d8463c', '#3b67c4', '#e08a2e', '#8e4fa8'];
  const maisons = [
    {mur: '#58b4f5', porte: '#ffc928', numero: '0'},
    {mur: '#f7c67a', porte: '#d8463c', numero: '1', enseigne: {texte: 'ÉCOLE', fond: '#d8463c', encre: '#ffffff'}},
    {mur: '#bfe9f2', porte: '#2f7be0', numero: '2', enseigne: {texte: 'PISCINE', fond: '#1f8fd6', encre: '#ffffff'}, store: '#2f9be8'},
    {mur: '#f8c3a6', porte: '#c94f3d', numero: '3', store: '#e9675a', enseigne: {texte: 'BOULANGERIE', fond: '#7a3b24', encre: '#ffe3b0'}},
    {mur: '#fbe6b8', porte: '#2f8f83', numero: '5', drapeau: true, enseigne: {texte: 'MAIRIE', fond: '#23418f', encre: '#ffffff'}},
    {mur: '#f6d873', porte: '#8e4fa8', numero: '7'}, {mur: '#d3e8bf', porte: '#d98a2b', numero: '9'},
  ];
  const rue = creerRue(maisons); rue.portes.forEach((p, i) => p.g.add(toit(maisons[i].mur, tuiles[i])));
  rue.portes[0].g.position.x = MILIEU.bleue;
  const enFace = creerRue(['#f3d9b0', '#f3c3ae', '#d5e6cc', '#f7e0a4', '#d9d2f0', '#c9e6ee', '#f5cfd0'].map((mur, i) => ({mur, porte: ['#7a5a48', '#4a7a5a', '#a8483f', '#37506f', '#5a7f8f', '#d98a2b', '#8e4fa8'][i], numero: String(2 + i * 2)})));
  enFace.portes.forEach((p, i) => p.g.add(toit('#f3d9b0', tuiles[(i + 3) % 7]))); enFace.racine.position.z = 28.8; enFace.racine.rotation.y = Math.PI;
  const blocRue = new THREE.Group(); blocRue.add(rue.racine, enFace.racine); const effacerRue = rendreEffacable(blocRue);

  const marc = creerMarc(), momo = creerMomo(), maire = creerMaire(), boulangere = creerBoulangere(), petitMarc = creerMarc(), frere = enOrange(creerMarc()), foule = Array.from({length: 14}, (_, i) => creerHabitant(i)), mamie = foule[6];
  const auto = decapotable('#f0302a'), bleue = decapotable('#19b9c4'), bac = decapotable('#ffb52e'); bac.objet.add(plantes());
  const lame = levier(), drap = bache(), piece = salle(), n = <T,>(k: number, f: (i: number) => T) => Array.from({length: k}, (_, i) => f(i));
  const objets = {auto: auto.objet, bleue: bleue.objet, bac: bac.objet, caddie: caddie(), brancard: brancard(), interdit: interdit(), pompe: pompe(), cles: cles(), levier: lame.objet, bache: drap.objet, photo: photo(false), photo2: photo(true), bouee: bouee('#ff5a45'), tasse: tasse()};
  const listes = {assiettes: n(3, () => assiette(true)), vides: n(3, () => assiette(false)), chaises: n(4, (i) => { const g = group(null); PROPS.chair(g, 0, 0, 0, ['#2f7be0', '#6f9b57', '#f08a24', '#2f7be0'][i]); return g; }), maisonnettes: n(9, (i) => maisonnette(maisons[i % 7].mur, tuiles[i % 7]))};
  const debris = creerDebris();
  const acteurs: Acteur[] = [marc, momo, maire, boulangere, petitMarc, frere, ...foule], lieux: Record<Lieu, THREE.Object3D> = {ville: ville.racine, rue: blocRue, salle: piece.objet, vide: group(null)};
  const mobiles: THREE.Object3D[] = [...Object.values(objets), ...Object.values(listes).flat()], tout = [...acteurs.map((a) => a.root), ...mobiles, debris.objet, videVille, videRue, ...Object.values(lieux)];
  scene.add(...tout);
  const tampon = new THREE.Vector3();

  return {
    marc, momo, maire, boulangere, petitMarc, frere, foule, mamie, objets, ...listes, rue, debris: debris.jouer, bache: drap.jouer, regler: lame.regler, pommeau: lame.pommeau, autos: {auto, bleue, bac}, piece,
    vider: (lieu: Lieu) => {
      for (const o of tout) { if (o.parent !== scene) { o.removeFromParent(); scene.add(o); } o.visible = false; }
      for (const o of mobiles) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
      for (const a of acteurs) { a.root.scale.setScalar(1); a.root.rotation.set(0, 0, 0); a.k.head.scale.setScalar(1); }
      lieux[lieu].visible = true; videVille.visible = lieu === 'ville'; videRue.visible = lieu === 'rue' || lieu === 'vide'; prairie.visible = true; enFace.racine.visible = false;
      effacer.ville(null); effacerRue({vers: [1, 0], seuil: -26, bande: .1, cube: 1}); // le bout de la rue n'existe pas : personne ne s'en souvient
      const e = rue.portes[1].g; e.position.y = 0; e.rotation.z = 0; rue.portes[0].g.scale.setScalar(.86);
      for (const p of rue.portes) p.ouvrir(0);
      for (const p of lumiere.points) p.intensity = 0;
      for (const v of [auto, bleue, bac]) v.rouler(0);
    },
    eclairer: (nom: NomAmbiance, centre: V3, etendue: number, reglages?: Partial<Ambiance>) => {
      const a: Ambiance = {...AMBIANCES[nom], ...(nom === 'jour' ? {remplissage: 1.15, force: 2.15, haut: '#2f9af2', de: [-.45, .8, .62] as V3} : {}), ...reglages};
      lumiere.regler(a, camera, tampon.set(...centre), etendue); ville.nuit(a.nuit); piece.ciel(a.nuit > .3 ? '#ff9f6b' : '#8fd2ff');
    },
    effacerVille: (e: Effacement, prairieVisible = true) => { effacer.ville(e); prairie.visible = prairieVisible; },
    effacerRue,
    /** maisons du trottoir d'en face, seulement quand la caméra regarde vers elles */
    enFace: () => { enFace.racine.visible = true; },
    /** l'école à l'envers ; `k` : 0 à l'endroit, 1 retournée */
    renverser: (k: number) => { const e = rue.portes[1].g; e.rotation.z = Math.PI * k; e.position.y = 19 * (1 - Math.cos(Math.PI * k)) / 2; },
    lampe: (i: number, p: V3, force: number, portee = 60, couleur = '#ffc27a') => { const l = lumiere.points[i]; l.position.set(...p); l.intensity = force; l.distance = portee; l.color.set(couleur); },
    jouer: (a: Acteur, p: Pose) => { a.root.visible = true; a.poser(p); },
    /** un enfant : plus petit, avec une tête un peu plus grosse ; `y` reste la hauteur du sol */
    enfant: (a: Acteur, p: Pose, s = .72) => { a.root.visible = true; a.poser(p); a.root.scale.setScalar(s); a.k.head.scale.setScalar(1.14); },
    /** installe un acteur dans un véhicule : coordonnées locales */
    monter: (v: THREE.Object3D, a: Acteur, p: Pose, s = 1) => { a.root.visible = true; a.poser(p); a.root.scale.setScalar(s); v.add(a.root); },
    /** pose un objet dans la scène (angles en radians) */
    placer: (o: THREE.Object3D, x: number, y: number, z: number, ry = 0, s = 1, rx = 0, rz = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); },
    /** position d'un objet dans la scène */
    ou: (o: THREE.Object3D): V3 => { o.updateWorldMatrix(true, false); return tampon.setFromMatrixPosition(o.matrixWorld).toArray() as V3; },
    /** met un objet dans la main ; rotation en degrés */
    tenir: (a: Acteur, main: 'G' | 'D', o: THREE.Object3D, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s = 1) => {
      o.visible = true; (main === 'G' ? a.mainG : a.mainD).add(o); o.position.set(...p); o.rotation.set(r[0] * Math.PI / 180, r[1] * Math.PI / 180, r[2] * Math.PI / 180); o.scale.setScalar(s);
    },
  };
};
const tasse = () => { const g = new THREE.Group(); add(g, tube(.3, .6, {seg: 24}), '#ffffff', 0, 0, 0); add(g, tube(.25, .02, {seg: 24}), '#6b3f22', 0, .3, 0); return g; };
