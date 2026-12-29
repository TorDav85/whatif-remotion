// Découpage : chaque plan part d'un mot du récit (repères : voir blocs/montage.ts).
// « rue » : unités de figurine, façades en z = 0, la voiture roule en z = 14 vers +x et efface tout ce qui reste derrière elle.
// « ville » : mètres avec M(), l'avenue suit x = −28 et la voiture descend vers +z.
import {IPS, type Plan as PlanDe, type V3} from '../../blocs/film';
import {lireRepere, type Mots} from '../../blocs/montage';
import {POSES, clamp, easeOut, lerp, mix, smooth, wobble, type Pose} from '../../blocs/figurine/kit';
import {M, MILIEU, PORTE, SOL_ROUTE, type Lieu, type Monde} from './monde';
import mots from './mots.json';

type Plan = PlanDe<Monde, Lieu>;
const S = (r: string) => Math.round(lireRepere(mots as Mots, r) * IPS) / IPS;
/** secondes entre deux repères */
const de = (a: string, b: string) => S(b) - S(a);
const cligne = (t: number, face: string, s = 0) => (t + s) % 2.6 < .1 ? 'neutreClin' : face;
const parle = (t: number, ouverte: string, fermee: string) => Math.floor(t * 9) % 2 ? ouverte : fermee;
const RZ = 14, EST = Math.PI / 2;
/** marche : une course calmée */
const marche = (ph: number): Pose => ({...mix(POSES.stand(0), POSES.run(ph), .5), lean: 3, head: [0, 0, 0], face: 'happy'});

// ---------- la voiture ----------
const conduit = (t: number, face: string, o: Partial<Pose> = {}): Pose => ({air: true, x: -1.08, y: -.05, z: -1.5, legL: [86, 3, 6], legR: [86, 3, 6], armL: [74 + 5 * Math.sin(t * 7), -4, 14], armR: [74 - 5 * Math.sin(t * 7), -4, 14], lean: 2, head: [0, 0, 3 * Math.sin(t * 5)], face, ...o});
const assis = (face: string, o: Partial<Pose> = {}): Pose => ({air: true, x: 1.08, y: -.05, z: -1.5, legL: [86, 3, 6], legR: [86, 3, 6], armL: [20, 6, 30], armR: [20, 6, 30], face, ...o});
/** la décapotable rouge dans la rue */
const auto = (w: Monde, x: number, t: number, z = RZ, ry = EST) => { w.autos.auto.rouler(x, .3 * Math.sin(t * 7)); w.placer(w.objets.auto, x, SOL_ROUTE + .05 * Math.abs(Math.sin(t * 17)), z, ry, 1, 0, .012 * Math.sin(t * 13)); };
/** à plat ventre sur le capot, tourné vers le pare-brise */
const COUCHE: Pose = {air: true, y: 1.15, tilt: 74, yaw: 180, armL: [150, 22, 16], armR: [150, 22, 16], legL: [-10, 14, 26], legR: [6, 16, 40], head: [-52, 0, 0]};
/** Momo au volant, Marc à côté, qui regarde derrière */
const equipage = (w: Monde, t: number, face: string) => { w.monter(w.objets.auto, w.momo, conduit(t, 'happy', {head: [0, -62, 0]})); w.monter(w.objets.auto, w.marc, {...POSES.stand(t), y: 2.2, z: -3.7, x: .2, yaw: 180, armR: [0, 10, 10], armL: [96 + 5 * Math.sin(t * 9), 8, 4], head: [0, 48, 0], face}); };
/** bord d'effacement derrière la voiture, avec ses cubes volants */
const efface = (w: Monde, t: number, bord: (t: number) => number, sens = 1) => { w.effacerRue({vers: [1, 0], seuil: bord(t), bande: 3.4, cube: .82}); w.debris(t, (u) => [bord(u) + 1, .2, 6], [3, 13, 17], {taille: .8, vie: 1, elan: 7, recul: [-5 * sens, 0]}); };
const JOUR = {lieu: 'rue', ambiance: 'jour'} as const;
const vue = (x: number, y: number, d: number, cy = 3.6, o: {fov?: number; x1?: number; d1?: number; dx?: number; z?: number; ease?: string; tremble?: [number, number, number][]; file?: boolean; y1?: number; cy1?: number; roll?: number} = {}): Plan['cam'] => ({fov: o.fov ?? 45, file: o.file, roll: o.roll, tremble: o.tremble, keys: [
  {u: 0, pos: [x + (o.dx ?? 0), y, d], target: [x, cy, o.z ?? 4]}, {u: 1, pos: [(o.x1 ?? x) + (o.dx ?? 0) * .7, o.y1 ?? y, o.d1 ?? d - 1.4], target: [o.x1 ?? x, o.cy1 ?? cy, o.z ?? 4], ease: o.ease ?? 'linear'}]});

// ---------- le compte à rebours vu du ciel ----------
const compte = (id: string, d: string, z: number, dz: number): Plan => ({id, d, lieu: 'ville', ambiance: 'jour', ombre: [M(-28, 0, 10), 420], reglages: {densite: .00004},
  cam: {fov: 44, near: 10, tremble: [[0, .3, .5]], keys: [{u: 0, pos: M(-128, 190, 236), target: M(-26, -22, lerp(z, 62, .4))}, {u: 1, pos: M(-122, 176, 222), target: M(-26, -22, lerp(z, 62, .4)), ease: 'easeOutQuad'}]},
  jouer: (w, t) => { const b = (u: number) => (z + dz * u) * 3; w.effacerVille({vers: [0, 1], seuil: b(t), bande: 42, cube: 11}, false); w.debris(t, (u) => [-70, 0, b(u) + 10], [830, 90, 40], {taille: 16, vie: 1.1, elan: 90, recul: [0, -60]}); w.placer(w.objets.auto, -84, 0, b(t) + 74, 0, 5); w.monter(w.objets.auto, w.momo, conduit(t, 'happy')); }});

// ---------- la table ----------
const CHAISE = -.15 + .15, TABLE = 2.65;
const mange = (t: number, s: number): Pose => ({...POSES.sit(t, s), armR: [58 + 22 * Math.max(0, Math.sin(t * 5 + s)), -10, 60 + 30 * Math.max(0, Math.sin(t * 5 + s))], armL: [40, 0, 50]});
/** Marc à gauche, mamie au fond, la place vide à droite */
const table = (w: Monde, o: {plein?: [boolean, boolean, boolean]; frere?: boolean} = {}) => {
  w.placer(w.chaises[0], -3.5, 0, .1, EST); w.placer(w.chaises[1], 0, 0, -2.9, 0); w.placer(w.chaises[2], 3.5, 0, .1, -EST);
  const p = o.plein ?? [true, true, true]; [[-1.75, .15], [0, -.95], [1.75, .15]].forEach(([x, z], i) => w.placer((p[i] ? w.assiettes : w.vides)[i], x, TABLE, z, 0, 1.05));
  w.placer(o.frere ? w.objets.photo2 : w.objets.photo, -4.7, 7.6, -5.85, 0, 1);
};
const SALLE = {lieu: 'salle', ambiance: 'jour', ombre: [[0, 3, 0], 11] as [V3, number]} as const;
const SOIR = {remplissage: 1.15, force: 1.5, reflet: .3};

// ---------- la foule ----------
const PLACES: [number, number, number][] = [[-6, 4.6, 0], [-3, 5.4, 1], [3.2, 5.2, 2], [6.2, 4.4, 3], [-4.6, 1.9, 4], [-1.5, 2, 5], [1.6, 1.8, 7], [4.8, 1.9, 8]];
const foule = (w: Monde, cx: number, f: (i: number) => Pose, liste = PLACES) => liste.forEach(([x, z, i]) => w.jouer(w.foule[i], {...f(i), x: cx + x, z, y: 0}));

export const PLANS: Plan[] = [
  // ---------- la règle ----------
  {id: 'avenue', d: 0, lieu: 'ville', ambiance: 'jour', ombre: [M(-28, 0, 30), 60],
    cam: {fov: 52, near: 1, keys: [{u: 0, pos: M(-31, 5.4, 52), target: M(-28, 5.2, -40)}, {u: 1, pos: M(-28.4, 2.6, 44), target: M(-28, 4.2, -40), ease: 'easeOutQuad'}]},
    jouer: (w, t) => [[-30.4, 31, 0, 1], [-27.6, 34, 1, -1], [-25.8, 27, 2, 1], [-29, 22, 3, -1], [-31, 17, 5, 1], [-26.6, 14, 7, -1], [-28.4, 8, 4, 1], [-30.2, 2, 8, -1], [-26.4, -2, 9, 1]].forEach(([x, z, i, s]) => { const p = M(x, 0, z + s * t * 1.5); w.jouer(w.foule[i], {...marche(t * 7 + i), x: p[0], y: .1, z: p[2], yaw: s > 0 ? 0 : 180}); })},
  {id: 'interdit', d: 'regle:7', ...JOUR, ombre: [[10, 3, 6], 14], cam: vue(9.9, 4, 26, 4.4, {fov: 40, d1: 21.5, dx: -1.2, z: 9, tremble: [[.12, .5, 1.2]], ease: 'easeOutQuad'}),
    jouer: (w, t) => { const a = t - .12, k = clamp(t / .12); w.placer(w.objets.bac, 13.2, 0, 4.6, .5); w.placer(w.objets.interdit, 9.7, lerp(9, 0, k * k), 9, 0, 1, 0, .1 * wobble(a, 24, 6)); }},
  // ---------- comment on fait sans ----------
  {id: 'caddie', d: 'maire', ...JOUR, ombre: [[4, 2, RZ], 14], cam: vue(-7.4, 5, 35.6, 3.6, {x1: 7.8, d1: 34.4, z: RZ, dx: 2, file: true, fov: 42, tremble: [[0, 2, .25]]}),
    jouer: (w, t, k) => { const x = lerp(-6, 9, k); w.placer(w.objets.caddie, x + .8, SOL_ROUTE + .06 * Math.abs(Math.sin(t * 22)), RZ, EST, 1.15, 0, .02 * Math.sin(t * 19));
      w.monter(w.objets.caddie, w.maire, {air: true, y: -.35, z: -.4, legL: [96, 4, 74], legR: [96, 4, 74], armL: [20, 30, 30], armR: [118 + 12 * Math.sin(t * 9), 8, 6], head: [-4, -50, 0], face: cligne(t, 'dur', 1)}, .87); w.jouer(w.foule[1], {...POSES.run(t * 17), armL: [78, 0, 10], armR: [78, 0, 10], x: x - 4.6, y: SOL_ROUTE, z: RZ, yaw: 90, lean: 18}); }},
  {id: 'ambulance', d: 'ambulance', ...JOUR, ombre: [[4, 2, RZ], 14], cam: vue(-4, 9, 42, 3.4, {x1: 14, d1: 40, z: RZ, dx: 2.4, file: true, fov: 42, tremble: [[0, 2.4, .45]]}),
    jouer: (w, t, k) => { const x = lerp(-4, 14, k), h = 2.65 + .16 * Math.sin(t * 22); w.placer(w.objets.brancard, x, h, RZ, EST, 1, .03 * Math.sin(t * 16)); w.monter(w.objets.brancard, w.mamie, {air: true, tilt: -90, y: -1.45, z: .1, lean: 48, armL: [30, 20, 6], armR: [150 + 16 * Math.sin(t * 15), 16, 10], legL: [0, 2, 0], legR: [0, 2, 0], head: [0, 0, 0], face: 'happy'}, .82);
      [[5.1, 7], [-5.1, 5]].forEach(([dx, i]) => w.jouer(w.foule[i], {...POSES.run(t * 19 + dx), armL: [14, 6, 24], armR: [14, 6, 24], x: x + dx, y: SOL_ROUTE, z: RZ, yaw: 90, face: 'yell'})); }},
  // ---------- pourquoi ----------
  {id: 'essence', d: 'essence', ...JOUR, ombre: [[10, 2, 11], 13], cam: vue(8.4, 5.4, 36, 3.6, {fov: 42, d1: 33, z: 11, dx: 2.4, file: true, tremble: [[de('essence', 'essence:6'), 2.9, .9]]}),
    jouer: (w, t) => { const a = t - de('essence', 'essence:6'), c = a > 0 ? 1 : 0; w.placer(w.objets.bleue, 11.6, SOL_ROUTE, 11.4, EST - .16, 1, 0, .05 * wobble(a, 26, 5)); w.placer(w.objets.pompe, 4.4, SOL_ROUTE, 9.4, .25);
      w.jouer(w.foule[2], {...(c ? {...POSES.flail(t), y: SOL_ROUTE + 1.8 * Math.max(0, a * 3.2 - a * a * 5.4)} : {...POSES.point(t), armR: [80, 0, 10] as [number, number, number], y: SOL_ROUTE, face: cligne(t, 'happy')}), x: lerp(5.4, 4.2, clamp(a * 2)), z: 14.6, yaw: c ? 20 : 74});
      if (c) w.debris(a, () => [7.4, 2.2, 14.2], [.8, .8, .8], {taille: .36, vie: .7, elan: 7, recul: [-7, 2]}); }},
  {id: 'ville', d: 'ville', ...JOUR, ombre: [[-8, 2, 13], 10], cam: {fov: 40, keys: [{u: 0, pos: [-10.6, 5, 28.4], target: [-8.6, 2, 14]}, {u: 1, pos: [-10.4, 4.6, 26], target: [-8.6, 1.9, 14], ease: 'linear'}]},
    jouer: (w, t) => { w.placer(w.objets.bleue, -4, SOL_ROUTE, 11.5, EST, 1, 0, .02 * Math.sin(t * 26)); w.objets.bleue.scale.y = 1 + .04 * Math.sin(t * 26);
      w.maisonnettes.forEach((m, i) => { const v = (t * 1.5 + i / 9 * 2.6) % 2.6 / 1.5, k = clamp(v); if (v > 1) return; const h = lerp(-14.6, -8.75, k); w.placer(m, h, lerp(-.3, 1.75, k) + Math.abs(Math.sin(k * Math.PI * 3)) * 1.7, lerp(16.4, 14.05, k), k * 5, lerp(1.05, .16, smooth(.8, 1, k)), 0, .4 * Math.sin(k * 12)); }); }},
  {id: 'metres', d: 'metres', lieu: 'ville', ambiance: 'jour', ombre: [M(-28, 0, -40), 330], reglages: {densite: .00005},
    cam: {fov: 50, near: 6, tremble: [[0, 3.2, .22]], keys: [{u: 0, pos: M(-16, 30, 34), target: M(-34, 14, -90)}, {u: 1, pos: M(-26, 84, 84), target: M(-36, 0, -60), ease: 'easeInOutSine'}]},
    jouer: (w, t) => { const b = (u: number) => lerp(-215, -30, u / de('metres', 'oublie')) * 3; w.effacerVille({vers: [0, 1], seuil: b(t), bande: 40, cube: 9}); w.debris(t, (u) => [-90, 0, b(u) + 14], [720, 120, 40], {taille: 14, vie: 1.2, elan: 100, recul: [0, -70]}); w.placer(w.objets.bleue, -84, 0, b(t) + 66, 0, 3.6); w.monter(w.objets.bleue, w.foule[2], conduit(t, 'happy')); }},
  {id: 'oublie', d: 'oublie', ...JOUR, ombre: [[4, 3, 6], 13], cam: vue(1.1, 5, 25.4, 3.7, {fov: 43, d1: 21.5, z: 5, dx: 1.6}),
    jouer: (w, t) => { const k = smooth(0, .25, t - de('oublie', 'oublie:4')); w.effacerRue({vers: [1, 0], seuil: 3, bande: 5, cube: .82}); [[-.9, 0, -1], [3.1, 3, 1]].forEach(([x, i, s]) => w.jouer(w.foule[i], {...mix({...POSES.stand(t, i), face: 'fige'}, {...POSES.shrug(), face: 'neutre'}, k), x, z: 6, yaw: lerp(s < 0 ? -58 : -66, 0, k), head: [0, k > .5 ? 0 : -8, k > .5 ? 8 * s : 0]})); }},
  // ---------- l'assiette ----------
  {id: 'table', d: 'assiette', ...SALLE, cam: {fov: 48, file: true, keys: [{u: 0, pos: [1.2, 7, 19.4], target: [0, 4, -.4]}, {u: 1, pos: [.6, 6.6, 17.6], target: [0, 3.9, -.4], ease: 'linear'}]},
    jouer: (w, t) => { table(w); w.jouer(w.marc, {...mange(t, 0), x: -3.3, y: CHAISE, z: .1, yaw: 62, face: 'mache'}); w.jouer(w.mamie, {...mange(t, 2), x: 0, y: CHAISE + .1, z: -2.7, face: 'happy'}); }},
  {id: 'de-trop', d: 'assiette:7', ...SALLE, cam: {fov: 38, keys: [{u: 0, pos: [-1, 6.6, 10.4], target: [2.2, 3, 0]}, {u: 1, pos: [0, 5.6, 7.6], target: [2.3, 2.9, 0], ease: 'easeOutQuad'}]},
    jouer: (w) => { table(w); }},
  {id: 'sait', d: 'sait', ...SALLE, cam: {fov: 40, keys: [{u: 0, pos: [1.6, 5.6, 13.6], target: [-1.5, 4, -1]}, {u: 1, pos: [1.3, 5.5, 12.6], target: [-1.5, 4, -1], ease: 'linear'}]},
    jouer: (w, t) => { table(w); const k = smooth(.35, .6, t); w.jouer(w.marc, {...mix({...POSES.sit(t), face: 'coinDroit'}, {...POSES.shrug(), legL: [88, 2, 80], legR: [88, 2, 80], air: true, face: 'gene'}, k), x: -3.3, y: CHAISE, z: .1, yaw: 55}); w.jouer(w.mamie, {...mix(POSES.sit(t, 1), {...POSES.shrug(), legL: [88, 2, 80], legR: [88, 2, 80], air: true}, k), x: 0, y: CHAISE + .1, z: -2.7, head: [0, -24, 0], face: cligne(t, 'neutre', .4)}); }},
  // ---------- la voiture ----------
  {id: 'matin', d: 'moteur', ...JOUR, ombre: [[PORTE.marc, 3, 3], 11], cam: vue(PORTE.marc, 4.7, 18.6, 3.7, {fov: 42, dx: 2, d1: 17.2, z: 3}),
    jouer: (w, t) => { w.rue.portes[5].ouvrir(1); w.jouer(w.marc, {...POSES.stand(t), x: PORTE.marc, z: 3.6, armL: [150, 26, 20 + 10 * Math.sin(t * 6)], armR: [70, -8, 70], head: [-10, 0, 6], face: t < .3 ? 'mache' : cligne(t, 'happy')}); w.tenir(w.marc, 'D', w.objets.tasse, [0, -.42, .3], [140, 0, 0]); }},
  {id: 'oreille', d: 'moteur:3+0.2', ...JOUR, ombre: [[PORTE.marc, 3, 3], 8], cam: vue(PORTE.marc, 4.9, 17, 4.4, {fov: 36, dx: -1.2, d1: 13.6, z: 3.6, ease: 'easeOutQuad', tremble: [[.6, 1.3, .3]]}),
    jouer: (w, t) => { w.rue.portes[5].ouvrir(1); const k = easeOut((t - .3) / .2); w.jouer(w.marc, {...POSES.stand(t), x: PORTE.marc, z: 3.6, armR: [70, -8, 70], head: [0, -50 * k, 0], yaw: -12 * k, face: k > .4 ? 'fige' : 'happy'}); w.tenir(w.marc, 'D', w.objets.tasse, [0, -.42, .3], [140, 0, 14 * Math.sin(t * 40) * k]); }},
  {id: 'momo', d: 'momo', ...JOUR, ombre: [[-2, 3, RZ], 10], cam: {fov: 42, file: true, tremble: [[0, 1.6, .4]], keys: [{u: 0, pos: [11, 4.4, RZ + 3.4], target: [-3, 3.9, RZ + 1]}, {u: 1, pos: [11.4, 4.5, RZ + 2.8], target: [-.5, 4, RZ + 1.2], ease: 'linear'}]},
    jouer: (w, t, k) => { auto(w, lerp(-6, 1, easeOut(k)), t); w.monter(w.objets.auto, w.momo, conduit(t, t > .5 ? 'happy' : 'grin')); }},
  {id: 'rollers', d: 'momo:4', ...JOUR, ombre: [[2, 2, RZ], 9], cam: vue(-1.8, 2.6, 30.6, 1.5, {x1: 4.4, z: RZ, fov: 42, dx: 2, d1: 28.4, tremble: [[0, .7, .3]]}),
    jouer: (w, t, k) => { w.jouer(w.momo, {...POSES.balance(t), x: lerp(-2, 4.4, k), y: SOL_ROUTE, z: RZ, yaw: 62, face: 'happy'}); }},
  {id: 'sauf', d: 'momo:6', ...JOUR, ombre: [[8, 3, 10], 16], cam: vue(9, 6, 42, 4, {fov: 44, x1: 10.4, d1: 39, z: 10, dx: -2, tremble: [[.9, 1.4, .5]]}),
    jouer: (w, t) => { const x = lerp(-8, 7.4, easeOut(t / 1.3)); auto(w, x, t); w.monter(w.objets.auto, w.momo, conduit(t, 'grin', {armR: [150 + 14 * Math.sin(t * 14), 16, 10]})); w.jouer(w.marc, {...POSES.stand(t), x: PORTE.marc - 4, z: 5.4, yaw: -42, lean: -4 * smooth(.6, .8, t), armL: [0, 10, 6], armR: [0, 10, 6], face: 'fige'}); }},
  // ---------- la ville disparaît ----------
  {id: 'ecole', d: 'ecole', ...JOUR, ombre: [[MILIEU.ecole + 6, 5, 6], 26], cam: vue(-15, 7.4, 45, 6.4, {fov: 45, x1: -11, d1: 43, z: 2, tremble: [[.6, 2.2, .35]]}),
    jouer: (w, t) => { const b = (u: number) => lerp(-31, -13.4, clamp(u / 1.75)); efface(w, t, b); auto(w, b(t) + 11, t); w.monter(w.objets.auto, w.momo, conduit(t, 'happy')); }},
  {id: 'piscine', d: 'piscine', ...JOUR, ombre: [[PORTE.piscine, 4, 5], 14], cam: vue(MILIEU.piscine - 1, 5.2, 31, 5, {fov: 46, d1: 29, z: 4, dx: 2, file: true, tremble: [[.3, 1.1, .4]]}),
    jouer: (w, t) => { const b = (u: number) => lerp(-17, -2, clamp(u / .85)); efface(w, t, b); const k = smooth(.62, .8, t); w.jouer(w.foule[4], {...mix({...POSES.cheer(t), face: 'happy'}, {...POSES.stand(t), armL: [10, 30, 20], armR: [10, 30, 20], face: 'fige'}, k), x: PORTE.piscine + .6, y: k > .5 ? -.7 : 0, z: 5.6, yaw: -20 * k}); w.placer(w.objets.bouee, PORTE.piscine + .6, 2.4 - .7 * k, 5.6, 0, 1.08, .1); }},
  {id: 'boulangerie', d: 'piscine:3', ...JOUR, ombre: [[MILIEU.boulangerie, 4, 6], 18], cam: vue(2.4, 5.6, 35, 5.4, {fov: 46, x1: 4, d1: 32, z: 4, dx: -3, tremble: [[.2, 1.4, .4]]}),
    jouer: (w, t) => { const b = (u: number) => lerp(-8, 5.6, clamp(u / 1.05)); efface(w, t, b); auto(w, b(t) + 11.4, t); w.monter(w.objets.auto, w.momo, conduit(t, 'grin')); }},
  {id: 'crie', d: 'crie', ...JOUR, ombre: [[9, 3, 6], 9], cam: vue(9.2, 4.9, 20.6, 4.2, {fov: 38, d1: 18, z: 6, dx: 1, ease: 'easeOutQuad', tremble: [[de('crie', 'crie:2'), 1.8, .8]]}),
    jouer: (w, t) => { const k = smooth(0, .12, t - de('crie', 'crie:2')); w.effacerRue({vers: [1, 0], seuil: 5.8, bande: 5, cube: .82}); w.jouer(w.marc, {...mix({...POSES.stand(t), face: 'shock'}, POSES.yell(t), k), face: k > .5 ? parle(t, 'parleDur', 'dur') : 'shock', x: 9.4, z: 6, yaw: -10}); }},
  {id: 'quelle', d: 'quelle', ...JOUR, ombre: [[2, 3, 6], 9], cam: vue(2.2, 5, 20.6, 4.2, {fov: 38, d1: 18, z: 6, dx: 1.4}),
    jouer: (w, t) => { const q = de('quelle', 'quelle:4'), k = smooth(-.05, .2, t - q); w.effacerRue({vers: [1, 0], seuil: 5.8, bande: 5, cube: .82}); w.jouer(w.boulangere, {...mix({...POSES.stand(t), head: [0, 0, 10], face: cligne(t, 'neutre')}, {...POSES.shrug(), head: [0, 0, 12]}, k), x: 2.2, y: -.7, z: 6, yaw: 14, face: t > q ? t < q + .85 ? parle(t, 'parle', 'neutre') : 'neutre' : cligne(t, 'neutre', .4)}); }},
  compte('trois', 'trois', -104, 6),
  {id: 'cles', d: 'cles', ...JOUR, ombre: [[8, 3, 7], 10], cam: vue(8.7, 5.4, 26, 4.6, {fov: 40, d1: 22, z: 7, dx: -1.6, file: true, tremble: [[.55, 2, .5]]}),
    jouer: (w, t) => { const k = smooth(.4, .55, t); w.placer(w.objets.caddie, 8.6, 0, 7, .15); w.monter(w.objets.caddie, w.maire, {...mix({...POSES.stand(t), face: 'dur'}, POSES.yell(t), k), face: k > .5 ? parle(t, 'parleDur', 'dur') : 'dur', y: 1.5, z: .2, legL: [0, 0, 0], legR: [0, 0, 0]}, .9); }},
  {id: 'marc-baisse', d: 'chaussures', ...JOUR, ombre: [[PORTE.marc, 3, 6], 8], cam: vue(16.6, 4.9, 18.4, 4.2, {fov: 36, d1: 17, z: 6, dx: .8}),
    jouer: (w, t) => { const k = smooth(.15, .5, t); w.jouer(w.marc, {...POSES.stand(t), x: 16.6, z: 6, armL: [-24, 8, 40], armR: [-24, 8, 40], head: [34 * k, 0, 6 * k], face: k > .5 ? 'bas' : 'coin'}); }},
  {id: 'pieds', d: 'chaussures:2', ...JOUR, reglages: {force: 1.3, remplissage: .95}, ombre: [[16.6, 1, 6], 5], cam: {fov: 38, keys: [{u: 0, pos: [17, 5, 12.4], target: [16.6, .1, 6.3]}, {u: 1, pos: [16.8, 4.4, 11.8], target: [16.6, .1, 6.3], ease: 'linear'}]},
    jouer: (w, t) => { w.jouer(w.marc, {x: 16.6, z: 6, legL: [0, 0, 0], legR: [0, 0, 0], head: [30, 0, 0], armL: [-24, 8, 40], armR: [-24, 8, 40], face: 'bas'}); w.marc.k.kneeR.rotation.y = -.35 * Math.max(0, Math.sin(t * 9)); w.marc.k.kneeL.rotation.y = .35 * Math.max(0, -Math.sin(t * 9)); }},
  // ---------- le secret ----------
  {id: 'mienne', d: 'mienne', ...JOUR, ambiance: 'soir', reglages: {...SOIR, remplissage: 1.4, force: 2.2}, ombre: [[20, 2, 9], 14], cam: vue(19.6, 6, 35, 3.2, {fov: 44, d1: 31.6, z: 9, dx: -3.4}),
    jouer: (w, t) => { const k = easeOut((t - de('mienne', 'mienne:2') + .08) / .5); w.placer(w.objets.auto, 21, 0, 8.6, -EST + .5); w.placer(w.objets.bache, 21, 0, 8.6, -EST + .5); w.bache(clamp(k)); if (k > .98) w.objets.bache.visible = false; w.jouer(w.marc, {...POSES.stand(t), x: 16.8, z: 13, yaw: 14, armL: [-24, 8, 40], armR: [-24, 8, 40], head: [6, 0, 4], face: k > .3 ? 'gene' : 'coinDroit'}); }},
  {id: 'dix-ans', d: 'dix', ...JOUR, ambiance: 'soir', reglages: {...SOIR, remplissage: 1.4, force: 2.2}, ombre: [[-34, 3, RZ], 12], cam: vue(-35, 4.9, 33, 3.4, {fov: 40, x1: -28, d1: 31, z: RZ, dx: 4, file: true, tremble: [[0, 1.7, .25]]}),
    jouer: (w, t, k) => { w.effacerRue({vers: [1, 0], seuil: -90}); auto(w, lerp(-34, -27, k), t); w.monter(w.objets.auto, w.petitMarc, conduit(t, 'happy', {y: .75, armL: [92, -4, 6], armR: [92, -4, 6]}), .78); }},
  {id: 'une-fois', d: 'dix:7', ...JOUR, ambiance: 'soir', reglages: {...SOIR, remplissage: 1.4, force: 2.2}, ombre: [[-30, 4, 8], 24], cam: vue(-37, 7, 45, 5.4, {fov: 46, x1: -27, d1: 43, z: 4, tremble: [[.2, 1.4, .3]]}),
    jouer: (w, t) => { const b = (u: number) => lerp(-50, -33, clamp(u / 1.3)); efface(w, t, b); auto(w, b(t) + 11.5, t); w.monter(w.objets.auto, w.petitMarc, conduit(t, 'happy', {y: .75, armL: [92, -4, 6], armR: [150 + 14 * Math.sin(t * 13), 16, 8]}), .78); }},
  {id: 'quartier', d: 'dix:10', ...JOUR, ambiance: 'soir', reglages: {...SOIR, remplissage: 1.4, force: 2.2}, ombre: [[-22, 3, RZ], 12], cam: {fov: 44, tremble: [[0, 1.6, .25]], keys: [{u: 0, pos: [-12, 5, RZ + 3], target: [-24, 4.2, RZ + .6]}, {u: 1, pos: [-9, 5, RZ + 2.6], target: [-22, 4.2, RZ + .8], ease: 'linear'}]},
    jouer: (w, t, k) => { const b = () => -32; efface(w, t, b); auto(w, lerp(-23.5, -20.5, k), t); w.monter(w.objets.auto, w.petitMarc, conduit(t, 'grin', {y: .75, armL: [92, -4, 6], armR: [92, -4, 6]}), .78); }},
  {id: 'rentre', d: 'rien', ...SALLE, ambiance: 'soir', reglages: SOIR, cam: {fov: 46, keys: [{u: 0, pos: [-1, 6.6, 18.6], target: [0, 3.8, -.4]}, {u: 1, pos: [0, 6.2, 17], target: [0, 3.7, -.4], ease: 'linear'}]},
    jouer: (w, t) => { table(w); w.lampe(0, [0, 7, 1], 26, 30, '#ffd9a0'); w.enfant(w.petitMarc, {...POSES.sit(t), x: -3.3, y: 1, z: .1, yaw: 62, head: [4, t > .9 ? 26 : 0, 0], face: t > .9 ? 'coinDroit' : 'smile'}); w.jouer(w.mamie, {...mange(t, 2), x: 0, y: CHAISE + .1, z: -2.7, face: 'happy'}); }},
  {id: 'crois', d: 'crois', ...JOUR, ombre: [[16.6, 3, 6], 7], cam: vue(16.6, 4.7, 17.6, 4.3, {fov: 33, d1: 15.6, z: 6, dx: -.6}),
    jouer: (w, t) => w.jouer(w.marc, {...POSES.stand(t), x: 16.6, z: 6, yaw: 8, head: [2, -16 * smooth(.5, .6, t), 0], face: t < .55 ? 'neutre' : 'coin'})},
  // ---------- la poursuite ----------
  compte('deux', 'deux', -52, 6),
  {id: 'saute', d: 'saute', ...JOUR, ombre: [[8, 3, RZ], 14], cam: vue(5.4, 5, 38, 4.4, {fov: 44, x1: 8, d1: 35, z: RZ, dx: 3, tremble: [[.66, 1.2, 1.2]]}),
    jouer: (w, t) => { const x = lerp(-3, 6.5, t / 1.4), a = t - .66, b = (u: number) => lerp(-3, 6.5, u / 1.4) - 10; efface(w, t, b); auto(w, x, t); if (a > 0) w.objets.auto.rotation.z += .05 * wobble(a, 20, 5); w.monter(w.objets.auto, w.momo, conduit(t, a > 0 ? 'shock' : 'happy'));
      if (a < 0) { const k = clamp(t / .66), y = 7.2 * k * (1 - k) + lerp(0, .9, k); w.jouer(w.marc, {...POSES.leap(k), x: lerp(14.5, x + 3.6, k), y, z: lerp(8, RZ, k), yaw: lerp(-20, -80, k)}); } else w.monter(w.objets.auto, w.marc, {...COUCHE, z: 4.6, face: 'wince'}); }},
  {id: 'capot', d: 'freine', ...JOUR, ombre: [[5, 3, RZ], 11], cam: {fov: 46, tremble: [[0, 1.5, .5]], keys: [{u: 0, pos: [-9.4, 7.4, RZ - 3.6], target: [2, 3.2, RZ + .2]}, {u: 1, pos: [-3.6, 7.2, RZ - 3.6], target: [7.8, 3.2, RZ + .2], ease: 'linear'}]},
    jouer: (w, t, k) => { auto(w, lerp(-2, 4, k), t); w.monter(w.objets.auto, w.momo, conduit(t, 'happy')); const c = t > de('freine', 'freine:1'); w.monter(w.objets.auto, w.marc, {...COUCHE, z: 4.7, yaw: 180, head: [-52, 6 * Math.sin(t * 19), 0], face: c ? parle(t, 'parleDur', 'dur') : 'fige'}); }},
  {id: 'momo-pense', d: 'frein', ...JOUR, ombre: [[2, 3, RZ], 8], cam: {fov: 36, tremble: [[0, 1.2, .25]], keys: [{u: 0, pos: [10.6, 4.9, RZ + 3.4], target: [1.4, 4.5, RZ + .9]}, {u: 1, pos: [9.6, 4.9, RZ + 3], target: [1.6, 4.5, RZ + .9], ease: 'linear'}]},
    jouer: (w, t) => { const q = de('frein', 'frein:3'); auto(w, 3, t); w.monter(w.objets.auto, w.momo, conduit(t, t < q ? cligne(t, 'neutre') : parle(t, 'parle', 'neutre'), {head: [0, 14, 16 * smooth(q - .3, q, t)]})); }},
  {id: 'marc-comprend', d: 'frein:6+0.1', ...JOUR, ombre: [[5, 3, RZ], 8], cam: {fov: 38, tremble: [[0, .8, .3]], keys: [{u: 0, pos: [-4.4, 5.6, RZ + 1.4], target: [6, 3.9, RZ]}, {u: 1, pos: [-3.4, 5.5, RZ + 1.2], target: [6, 3.9, RZ], ease: 'linear'}]},
    jouer: (w, t) => { auto(w, 2, t); w.monter(w.objets.auto, w.marc, {...COUCHE, z: 4.7, yaw: 180, face: 'fige'}); }},
  compte('une', 'une', 2, 5),
  {id: 'roue', d: 'avance', ...JOUR, ombre: [[2, 2, 12], 9], cam: {fov: 44, tremble: [[0, 2, .3]], keys: [{u: 0, pos: [-1.6, 2.6, 27], target: [-1.6, 2, RZ]}, {u: 1, pos: [3.4, 2.4, 25.4], target: [3.6, 2, RZ], ease: 'linear'}]},
    jouer: (w, t) => { const x = (u: number) => lerp(2, 8, u / de('avance', 'recule')); efface(w, t, (u) => x(u) - 8.2); auto(w, x(t), t); w.monter(w.objets.auto, w.momo, conduit(t, 'happy')); }},
  {id: 'declic', d: 'recule', ...JOUR, ombre: [[14, 3, RZ], 8], cam: {fov: 38, keys: [{u: 0, pos: [23.6, 5, RZ - 3.8], target: [12.6, 4.2, RZ - .6]}, {u: 1, pos: [20.6, 5, RZ - 3], target: [12.6, 4.4, RZ - .9], ease: 'easeInQuad'}]},
    jouer: (w, t) => { const q = de('recule', 'recule:3'), k = smooth(q - .1, q + .12, t); auto(w, 14, t); w.monter(w.objets.auto, w.momo, conduit(t, 'happy')); w.monter(w.objets.auto, w.marc, assis(k > .5 ? 'shock' : 'coin', {y: .1, armR: [lerp(20, 134, k), 6, lerp(30, 96, k)], head: [0, lerp(0, 18, k), 0]})); }},
  {id: 'levier', d: 'arriere', lieu: 'vide', ambiance: 'jour', ombre: [[0, 3, 0], 6], cam: {fov: 40, tremble: [[de('arriere', 'arriere:4'), 1.5, 1.3]], keys: [{u: 0, pos: [-1.4, 4.4, 9.4], target: [0, 2.2, 0]}, {u: 1, pos: [-1, 4, 8.8], target: [0, 2.3, 0], ease: 'easeOutQuad'}]},
    jouer: (w, t) => { const a = de('arriere', 'arriere:4'), k = smooth(a - .14, a, t); w.placer(w.objets.levier, 0, 3.4, 0, .12, 1, .03 * wobble(t - a, 30, 6)); w.regler(k); }},
  // ---------- tout revient ----------
  {id: 'revient', d: 'revenue', ...JOUR, ombre: [[MILIEU.boulangerie, 4, 6], 20], cam: vue(3.4, 6, 37, 5.6, {fov: 46, x1: 0, d1: 34, z: 4, dx: 2, file: true, tremble: [[0, 1.4, .35]]}),
    jouer: (w, t) => { const b = (u: number) => lerp(6.5, -7.6, clamp(u / 1.35)); efface(w, t, b, -1); auto(w, b(t) + 10.5, -t); equipage(w, t, 'happy'); }},
  {id: 'boulangere-revient', d: 'revenue:4', ...JOUR, ombre: [[MILIEU.piscine, 4, 5], 16], cam: vue(MILIEU.piscine + .5, 5.4, 32, 5, {fov: 46, x1: MILIEU.piscine - .5, d1: 30, z: 4, dx: -2, tremble: [[0, 1, .35]]}),
    jouer: (w, t) => { const b = (u: number) => lerp(-3, -17.6, clamp(u / .85)); efface(w, t, b, -1); const k = smooth(.45, .6, t); w.jouer(w.foule[4], {...mix({...POSES.stand(t), face: 'worry'}, POSES.cheer(t), k), x: PORTE.piscine + .6, y: k > .5 ? 0 : -.7, z: 5.6}); w.placer(w.objets.bouee, PORTE.piscine + .6, 1.7 + .7 * k, 5.6, 0, 1.08, .1); }},
  {id: 'ecole-envers', d: 'revenue:8', ...JOUR, ombre: [[MILIEU.ecole, 6, 4], 22], cam: vue(-18.6, 7, 43, 7.4, {fov: 46, x1: -19, d1: 40, z: 2, tremble: [[0, .9, .35]]}),
    jouer: (w, t) => { const b = (u: number) => lerp(-13, -26, clamp(u / .85)); efface(w, t, b, -1); w.renverser(1); auto(w, b(t) + 11.5, -t); equipage(w, t, 'happy'); }},
  {id: 'envers', d: 'envers', ...JOUR, ombre: [[MILIEU.ecole, 6, 4], 16], cam: vue(MILIEU.ecole, 5.2, 27, 6.4, {fov: 50, d1: 24.6, z: 2, dx: 2.4}),
    jouer: (w, t) => { w.renverser(1); [[-2.6, 7, 0], [.4, 2, 1]].forEach(([x, i, s]) => w.jouer(w.foule[i], {...mix({...POSES.stand(t, s), head: [-16, 0, 0], face: 'fige'}, {...POSES.stand(t, s), roll: 0, head: [-12, 0, s ? 34 : -34], face: 'neutre'}, smooth(.7, .95, t)), x: MILIEU.ecole + x, z: 6.4, yaw: x < 0 ? 24 : -24})); }},
  {id: 'nom', d: 'nom', ...JOUR, ombre: [[2, 3, 8], 16], cam: vue(.2, 6.6, 36, 5, {fov: 44, d1: 32, z: 7, dx: -2, file: true}),
    jouer: (w, t) => { foule(w, 1, (i) => POSES.cheer(t, i * 1.7)); auto(w, 1, 0, 11.4); w.monter(w.objets.auto, w.momo, conduit(t, 'happy')); w.monter(w.objets.auto, w.marc, {...POSES.cheer(t), y: 2.65, z: -3.8, x: .3, yaw: -90, legL: [0, 4, 0], legR: [0, 4, 0], face: 'happy'}); w.debris(t, () => [1, 9, 9], [16, 9, 8], {taille: .34, vie: 1.5, elan: -5}); }},
  {id: 'du-arreter', d: 'arreter', ...JOUR, ombre: [[2, 4, 11], 8], cam: vue(-2.7, 7.4, 26, 6.5, {fov: 34, d1: 22, z: 11.4, dx: .6}),
    jouer: (w, t) => { foule(w, 1, (i) => POSES.cheer(t, i * 1.7)); auto(w, 1, 0, 11.4); const k = smooth(.45, .9, t); w.monter(w.objets.auto, w.marc, {...mix(POSES.cheer(t), {...POSES.stand(t), face: 'coin'}, k), y: 2.65, z: -3.8, x: .3, yaw: -90, legL: [0, 4, 0], legR: [0, 4, 0], face: k > .5 ? 'coin' : 'happy'}); }},
  // ---------- cent mètres de trop ----------
  {id: 'trop', d: 'trop', ...JOUR, ombre: [[-34, 3, RZ], 22], cam: vue(-20.5, 6.4, 42, 4.8, {fov: 45, x1: -40, d1: 39, z: RZ, dx: 3, tremble: [[0, 1.6, .2]], ease: 'easeInOutSine'}),
    jouer: (w, t, k) => { auto(w, lerp(-19, -39, k), -t); equipage(w, t, t > .9 ? 'worry' : 'happy'); }},
  {id: 'maison', d: 'maison', ...JOUR, ombre: [[MILIEU.bleue, 5, 5], 20], cam: vue(-37, 6, 38, 5.8, {fov: 46, x1: -38, d1: 31, z: 2, dx: 3, ease: 'easeInOutSine', tremble: [[.2, 1.4, .3]]}),
    jouer: (w, t) => { const b = (u: number) => lerp(-31, -56, clamp(u / 1.3)); if (t < 1.75) efface(w, t, b, -1); else w.effacerRue({vers: [1, 0], seuil: -90}); }},
  {id: 'bleue', d: 'maison:5', ...JOUR, ombre: [[MILIEU.bleue, 5, 5], 15], cam: vue(-38, 4.6, 25, 5.4, {fov: 50, d1: 20.5, z: 1, dx: -2.4, ease: 'easeOutQuad'}), jouer: (w) => { w.effacerRue({vers: [1, 0], seuil: -90}); }},
  {id: 'connait', d: 'connait', ...JOUR, ombre: [[-33, 3, 6], 13], cam: vue(-31, 5, 24, 3.9, {fov: 45, d1: 22, z: 5, dx: 1.6}),
    jouer: (w, t) => { w.effacerRue({vers: [1, 0], seuil: -90}); foule(w, -31, (i) => ({...mix({...POSES.stand(t, i), face: 'fige'}, {...POSES.shrug(), face: 'neutre'}, i % 2 ? smooth(.45, .65, t) : 0), yaw: -34, head: [0, 14 * Math.sin(t * 3 + i * 2), 0]}), PLACES.filter(([x]) => Math.abs(x) < 4)); }},
  {id: 'porte', d: 'porte', ...JOUR, ombre: [[PORTE.bleue, 3, 3], 10], cam: vue(PORTE.bleue + .1, 3.7, 15.5, 3.5, {fov: 40, d1: 12.4, z: 1, dx: 1.4, ease: 'easeInOutSine'}),
    jouer: (w, t) => { w.effacerRue({vers: [1, 0], seuil: -90}); w.rue.portes[0].ouvrir(smooth(de('porte', 'porte:2'), de('porte', 'porte:3') + .3, t)); w.lampe(0, [PORTE.bleue, 4.6, -2.6], 22, 14, '#ffd9a0'); }},
  {id: 'garcon', d: 'garcon', ...JOUR, ombre: [[PORTE.bleue, 3, 3], 10], cam: vue(PORTE.bleue + .2, 3.4, 15.4, 3, {fov: 40, d1: 14, z: 2, dx: 1.6}),
    jouer: (w, t) => { w.effacerRue({vers: [1, 0], seuil: -90}); w.rue.portes[0].ouvrir(1); w.lampe(0, [PORTE.bleue, 4.6, -2.6], 22, 14, '#ffd9a0'); const z = lerp(-3.4, 3.2, smooth(0, 1.25, t)), m = z < 3.1; w.enfant(w.frere, {...(m ? marche(t * 9) : POSES.stand(t)), x: PORTE.bleue, y: z > -.2 && z < 2.1 ? .35 : 0, z, face: 'neutre'}); }},
  {id: 'sa-tete', d: 'garcon:5', ...JOUR, ombre: [[PORTE.bleue, 3, 3], 6], cam: vue(PORTE.bleue, 3.5, 11, 3.1, {fov: 34, d1: 10, z: 3.2, dx: .5}),
    jouer: (w, t) => { w.effacerRue({vers: [1, 0], seuil: -90}); w.rue.portes[0].ouvrir(1); w.enfant(w.frere, {...POSES.stand(t), x: PORTE.bleue, z: 3.2, head: [-8, 0, 0], face: cligne(t, 'neutre', 2.4)}); }},
  {id: 'ma-tete', d: 'garcon:7', ...JOUR, ombre: [[-33, 3, 6], 7], cam: vue(-33, 4.9, 15.6, 4.3, {fov: 34, d1: 14.4, z: 5, dx: .5}),
    jouer: (w, t) => { w.effacerRue({vers: [1, 0], seuil: -90}); w.jouer(w.marc, {...POSES.stand(t), x: -33, z: 5, head: [6, 0, 0], face: 'neutre'}); }},
  {id: 'du-temps', d: 'temps', ...JOUR, ombre: [[-36, 3, 5], 10], cam: vue(-36.6, 4.4, 21, 3.3, {fov: 42, d1: 18.6, z: 4.6, dx: .8}),
    jouer: (w, t) => { w.effacerRue({vers: [1, 0], seuil: -90}); w.rue.portes[0].ouvrir(1); const q = de('temps', 'temps:3'); w.enfant(w.frere, {...POSES.stand(t), x: -38.6, z: 4.8, yaw: 62, head: [-16, 0, 0], armL: t > q ? [-20, 40, 86] : [0, 5, 6], armR: t > q ? [-20, 40, 86] : [0, 5, 6], face: t > q ? parle(t, 'parleDur', 'dur') : 'neutre'}); w.jouer(w.marc, {...POSES.stand(t), x: -34.4, z: 4.8, yaw: -62, head: [16, 0, 0], face: 'fige'}); }},
  {id: 'souvenu', d: 'frere', ...JOUR, ombre: [[-34.4, 3, 5], 7], cam: vue(-34.4, 4.8, 15.4, 4.3, {fov: 34, d1: 13.2, z: 5, dx: -.6, ease: 'easeOutQuad'}),
    jouer: (w, t) => { w.effacerRue({vers: [1, 0], seuil: -90}); w.jouer(w.marc, {...POSES.stand(t), x: -34.4, z: 5, yaw: -14, head: [8, 0, 4 * smooth(.4, .9, t)], face: t < .55 ? 'fige' : 'larme'}); }},
  {id: 'deux-freres', d: 'frere:5', ...JOUR, ambiance: 'soir', reglages: {...SOIR, remplissage: 1.4, force: 2.2}, ombre: [[-36, 3, 7], 12], cam: vue(-38.2, 4.2, 23.5, 3, {fov: 42, x1: -33.9, d1: 21.5, z: 7, dx: 1.6}),
    jouer: (w, t, k) => { w.effacerRue({vers: [1, 0], seuil: -90}); const x = lerp(-38.6, -34, k); w.enfant(w.petitMarc, {...POSES.run(t * 13), armR: [30, 40, 10], x: x + 1.7, z: 7, yaw: 40, face: 'happy'}); w.enfant(w.frere, {...POSES.run(t * 13 + 1.4), armL: [30, 40, 10], x: x - 1.3, z: 7, yaw: 40, face: 'happy'}, .6); }},
  // ---------- l'assiette de trop ----------
  {id: 'assis', d: 'soir', ...SALLE, ambiance: 'soir', reglages: SOIR, cam: {fov: 46, keys: [{u: 0, pos: [-1.4, 6.4, 18.6], target: [.2, 3.8, -.4]}, {u: 1, pos: [-.4, 6, 17], target: [.2, 3.7, -.4], ease: 'linear'}]},
    jouer: (w, t) => { table(w, {frere: true}); w.lampe(0, [0, 7, 1], 26, 30, '#ffd9a0'); const q = de('soir', 'soir:4'), k = clamp((t - q + .28) / .3); w.jouer(w.marc, {...POSES.sit(t), x: -3.3, y: CHAISE, z: .1, yaw: 66, face: cligne(t, 'coinDroit')}); w.jouer(w.mamie, {...POSES.sit(t, 1), x: 0, y: CHAISE + .1, z: -2.7, head: [0, 26, 0], face: 'fige'});
      if (k <= 0) w.enfant(w.frere, {...marche(t * 9), x: lerp(9, 4.9, clamp(t / (q - .28))), z: 1.8, yaw: -90, face: 'neutre'}); else w.enfant(w.frere, {...mix(POSES.stand(t), POSES.sit(t), k), air: true, x: lerp(4.9, 3.3, k), y: lerp(0, 1, k) + 2.4 * k * (1 - k), z: lerp(1.8, .1, k), yaw: lerp(-90, -66, k), face: 'neutre'}); }},
  {id: 'devant', d: 'fin', ...SALLE, ambiance: 'soir', reglages: SOIR, cam: {fov: 38, keys: [{u: 0, pos: [-1.4, 5.6, 9.2], target: [2.4, 2.9, 0]}, {u: 1, pos: [-.8, 5.2, 8.2], target: [2.5, 2.8, 0], ease: 'easeOutQuad'}]},
    jouer: (w, t) => { table(w, {frere: true}); w.lampe(0, [0, 7, 1], 26, 30, '#ffd9a0'); w.enfant(w.frere, {...mange(t, 1), x: 3.3, y: 1, z: .1, yaw: -66, face: t > .8 ? 'smile' : 'happy'}); }},
  {id: 'famille', d: 'fin>0.12', ...SALLE, ambiance: 'soir', reglages: SOIR, cam: {fov: 48, keys: [{u: 0, pos: [0, 6.4, 16.8], target: [0, 4, -.6]}, {u: 1, pos: [0, 6.8, 18.6], target: [0, 4.2, -.6], ease: 'linear'}]},
    jouer: (w, t) => { table(w, {frere: true}); w.lampe(0, [0, 7, 1], 26, 30, '#ffd9a0'); w.jouer(w.marc, {...mange(t, 0), x: -3.3, y: CHAISE, z: .1, yaw: 62, face: 'happy'}); w.jouer(w.mamie, {...mange(t, 2), x: 0, y: CHAISE + .1, z: -2.7, face: 'happy'}); w.enfant(w.frere, {...mange(t, 1), x: 3.3, y: 1, z: .1, yaw: -62, face: 'happy'}); }},
  {id: 'cles-momo', d: 'fin>1.35', ...JOUR, ambiance: 'soir', reglages: {...SOIR, remplissage: 1.4, force: 2.2}, ombre: [[18, 3, 9], 9], cam: vue(19.2, 4.8, 25.4, 3.6, {fov: 38, d1: 22, z: 9, dx: -1, file: true, ease: 'easeOutQuad'}),
    jouer: (w, t) => { w.jouer(w.momo, {...POSES.stand(t), x: 18, z: 9, armR: [84, 34, 8], head: [0, 0, 6 * Math.sin(t * 9)], face: 'grin'}); const m = w.ou(w.momo.mainD); w.placer(w.objets.cles, m[0], m[1] - .15, m[2] + .55, 0, 1.25, 0, .35 * Math.sin(t * 22)); }},
];
