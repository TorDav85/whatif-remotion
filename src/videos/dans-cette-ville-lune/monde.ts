// Tout ce qui existe dans l'épisode, construit une fois. Chaque image repart d'un monde vide, puis le plan place ce qu'il montre.
import * as THREE from 'three';
import {AMBIANCES, creerAmbiance, type Ambiance, type NomAmbiance} from '../../blocs/decors/ambiance';
import {ECHELLE, ILE, creerVille} from '../../blocs/decors/ville';
import {creerRue} from '../../blocs/decors/rue';
import {group, type Pose} from '../../blocs/figurine/kit';
import {petitPigeon} from '../../blocs/figurine/animaux';
import {brioche, creerBoulangere, creerHabitant, creerMaire, creerMarc, creerMomo, croissant, type Acteur} from '../../blocs/figurine/personnages';
import type {V3} from '../../blocs/film';
import {crepe, creerLune, goutte, type Humeur} from './lune';
import {batonRouge, bouee, canard, coeur, mettreBisous, parapluie, poele, reverbere, seau, sommet, voiture} from './objets';

/** mètres de la ville → unités de la scène */
export const M = (x: number, y: number, z: number): V3 => [x * ECHELLE, y * ECHELLE, z * ECHELLE];
export type Lieu = 'ville' | 'rue' | 'ciel';

export type Monde = ReturnType<typeof creerMonde>;
export const creerMonde = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) => {
  const lumiere = creerAmbiance(renderer, scene), ville = creerVille(), lune = creerLune();
  lumiere.lune.visible = false;
  const prairie = new THREE.Mesh(new THREE.CircleGeometry(9000, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#5f9a4c', roughness: 1})); prairie.position.y = ILE.y - .35; prairie.receiveShadow = false; ville.racine.add(prairie);
  const eau = new THREE.Mesh(new THREE.PlaneGeometry(290, 320, 90, 100).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#46b4ee', roughness: .12, transparent: true, opacity: .86, flatShading: true})); eau.position.set(-23, 0, -100); ville.racine.add(eau);
  const rue = creerRue([
    {mur: '#efd9b4', porte: '#2f8f83', numero: '1', drapeau: true, enseigne: {texte: 'MAIRIE', fond: '#23418f', encre: '#ffffff'}},
    {mur: '#f3c9b0', porte: '#c94f3d', numero: '3', store: '#e9675a', enseigne: {texte: 'BOULANGERIE', fond: '#7a3b24', encre: '#ffe3b0'}},
    {mur: '#e9e2d0', porte: '#3b67c4', numero: '5'}, {mur: '#f2dfa8', porte: '#8e4fa8', numero: '7'}, {mur: '#dfe6d6', porte: '#d98a2b', numero: '9'},
  ]);
  const enFace = creerRue(['#e6d3b6', '#e8c5b0', '#d9dccb', '#efdcb0', '#dcd3e4'].map((mur, i) => ({mur, porte: ['#7a5a48', '#4a7a5a', '#a8483f', '#37506f', '#5a7f8f'][i], numero: String(2 + i * 2)})));
  enFace.racine.position.z = 28.8; enFace.racine.rotation.y = Math.PI;
  const blocRue = new THREE.Group(); blocRue.add(rue.racine, enFace.racine);

  const marc = creerMarc(), momo = creerMomo(), maire = creerMaire(), boulangere = creerBoulangere(), foule = Array.from({length: 12}, (_, i) => creerHabitant(i));
  const bisous = mettreBisous(momo);
  const n = <T,>(k: number, f: (i: number) => T) => Array.from({length: k}, (_, i) => f(i));
  const objets = {seau: seau(), brioche: brioche(), reverbere: reverbere(), goutte: goutte(), canard: canard(), baton: batonRouge(), sommet: sommet()};
  const listes = {
    poeles: n(5, poele), crepes: n(9, () => crepe(.1)), croissants: n(3, croissant), coeurs: n(7, coeur), pluies: n(4, (i) => parapluie(['#ff5a45', '#2f7be0', '#ffc928', '#22a77c'][i], '#fff4d8')),
    voitures: n(9, (i) => voiture(['#e23b3b', '#2f7be0', '#ffc928', '#22a77c', '#f2f2f2', '#8d55ff', '#ff7a59', '#2aa7a0', '#3a4256'][i])), bouees: n(6, (i) => bouee(['#ff5a45', '#2f7be0', '#22a77c', '#ffb52e', '#8d55ff', '#ff6f9c'][i])),
  };
  for (const v of [...listes.voitures, objets.canard]) v.traverse((o) => { o.castShadow = false; });
  const pigeons = n(4, (i) => petitPigeon(['#8f9bb0', '#a3aec2', '#7c889e', '#c9c4bd'][i])), ciel = group(null);
  const acteurs: Acteur[] = [marc, momo, maire, boulangere, ...foule], lieux: Record<Lieu, THREE.Object3D> = {ville: ville.racine, rue: blocRue, ciel};
  const mobiles: THREE.Object3D[] = [...Object.values(objets), ...Object.values(listes).flat()], tout = [...acteurs.map((a) => a.root), ...mobiles, ...pigeons.map((p) => p.racine), lune.racine, ...Object.values(lieux)];
  scene.add(...tout);
  const tampon = new THREE.Vector3(), vagues = eau.geometry.attributes.position as THREE.BufferAttribute;

  return {
    marc, momo, maire, boulangere, foule, objets, ...listes, pigeons, rue, bisous,
    vider: (lieu: Lieu) => {
      for (const o of tout) { if (o.parent !== scene) { o.removeFromParent(); scene.add(o); } o.visible = false; }
      for (const o of mobiles) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
      lieux[lieu].visible = true; eau.visible = false; bisous(false);
      for (const p of rue.portes) p.ouvrir(0);
      for (const p of lumiere.points) p.intensity = 0;
    },
    eclairer: (nom: NomAmbiance, centre: V3, etendue: number, reglages?: Partial<Ambiance>) => {
      const a: Ambiance = {...AMBIANCES[nom], ...reglages};
      lumiere.regler(a, camera, tampon.set(...centre), etendue);
      ville.nuit(a.nuit); rue.nuit(a.nuit); enFace.nuit(a.nuit);
      (prairie.material as THREE.MeshStandardMaterial).color.set(a.nuit > .9 ? '#2f4a6a' : '#5f9a4c');
    },
    /** la lune, visage tourné vers `vers` ; `penche` en degrés */
    lune: (p: V3, r: number, vers: V3, h: Partial<Humeur> = {}, penche = 0) => {
      const o = lune.racine; o.visible = true; o.position.set(...p); o.scale.setScalar(r); o.lookAt(tampon.set(...vers)); o.rotateZ(penche * Math.PI / 180); lune.humeur(h);
    },
    /** inonde la ville : niveau en mètres */
    inonder: (niveau: number, t: number) => {
      eau.visible = true; eau.position.y = niveau;
      for (let i = 0; i < vagues.count; i++) { const x = vagues.getX(i), z = vagues.getZ(i); vagues.setY(i, .1 * Math.sin(x * .8 + t * 2.6) + .1 * Math.sin(z * .66 + t * 2.1 + x * .3)); }
      vagues.needsUpdate = true;
    },
    lampe: (i: number, p: V3, force: number, portee = 60, couleur = '#ffc27a') => { const l = lumiere.points[i]; l.position.set(...p); l.intensity = force; l.distance = portee; l.color.set(couleur); },
    jouer: (a: Acteur, p: Pose) => { a.root.visible = true; a.poser(p); },
    /** pose un objet dans la scène (angles en radians) */
    placer: (o: THREE.Object3D, x: number, y: number, z: number, ry = 0, s = 1, rx = 0, rz = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); },
    /** met un objet dans la main ; rotation en degrés */
    tenir: (a: Acteur, main: 'G' | 'D', o: THREE.Object3D, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s = 1) => {
      o.visible = true; (main === 'G' ? a.mainG : a.mainD).add(o); o.position.set(...p); o.rotation.set(r[0] * Math.PI / 180, r[1] * Math.PI / 180, r[2] * Math.PI / 180); o.scale.setScalar(s);
    },
    coiffer: (a: Acteur, o: THREE.Object3D, y: number, s: number, rz = 0) => { o.visible = true; a.k.head.add(o); o.position.set(0, y, 0); o.rotation.set(0, 0, rz * Math.PI / 180); o.scale.setScalar(s); },
    /** position d'un objet dans la scène */
    ou: (o: THREE.Object3D): V3 => { o.updateWorldMatrix(true, false); return tampon.setFromMatrixPosition(o.matrixWorld).toArray() as V3; },
  };
};
