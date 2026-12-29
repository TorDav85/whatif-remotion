// Découpage : chaque plan part d'un mot du récit (repères : voir blocs/montage.ts).
// « rue » : unités de figurine, façades en z = 0, maisons d'en face en z = 28. « ville » : mètres avec M(). « ciel » : la lune seule.
import {IPS, type Plan as PlanDe, type V3} from '../../blocs/film';
import {lireRepere, type Mots} from '../../blocs/montage';
import {POSES, clamp, easeOut, lerp, mix, smooth, wobble, type Pose} from '../../blocs/figurine/kit';
import type {Acteur} from '../../blocs/figurine/personnages';
import type {Humeur} from './lune';
import {M, type Lieu, type Monde} from './monde';
import mots from './mots.json';

type Plan = PlanDe<Monde, Lieu>;
const S = (r: string) => Math.round(lireRepere(mots as Mots, r) * IPS) / IPS;
/** secondes entre deux repères */
const de = (a: string, b: string) => S(b) - S(a);
const PORTE = {maire: -21.3, boulangere: -11.3, voisin: -1.3, marc: 8.7}, X = PORTE.marc;
const cligne = (t: number, face: string, s = 0) => (t + s) % 2.6 < .1 ? 'neutreClin' : face;
const parle = (t: number, ouverte: string, fermee: string) => Math.floor(t * 9) % 2 ? ouverte : fermee;
const plus = (a: V3, x: number, y: number, z: number): V3 => [a[0] + x, a[1] + y, a[2] + z];

// ---------- la lune ----------
/** portrait : la lune seule dans le ciel, rayon 300 */
const C: V3 = [0, 3000, -3000], R = 300;
const portrait = (d0: number, d1: number, o: {x?: number; y?: number; fov?: number; ease?: string; cy?: number; tremble?: [number, number, number][]} = {}): Plan['cam'] => ({
  fov: o.fov ?? 40, near: 20, tremble: o.tremble, keys: [{u: 0, pos: plus(C, o.x ?? 0, (o.y ?? -330), d0), target: plus(C, 0, o.cy ?? -50, 0)}, {u: 1, pos: plus(C, (o.x ?? 0) * .6, (o.y ?? -330), d1), target: plus(C, 0, o.cy ?? -50, 0), ease: o.ease ?? 'linear'}]});
const CIEL: Pick<Plan, 'lieu' | 'ambiance' | 'ombre'> = {lieu: 'ciel', ambiance: 'nuit', ombre: [C, 400]};
const NUIT_LUNE = {force: 2.3, soleil: '#fff0cc', remplissage: 1.15, de: [.35, .45, .8] as V3};
const JOLI = {force: 1.7, soleil: '#fff6e4', remplissage: 1.15, de: [-.45, .5, .8] as V3};
/** clignements réguliers de la lune */
const cil = (t: number, base = .12, s = 0) => (t + s) % 2.4 < .12 ? 1 : base;
const enFaceLune = (w: Monde, h: Partial<Humeur>, penche = 0, vers: V3 = plus(C, 0, -200, 1600)) => w.lune(C, R, vers, h, penche);

// ---------- les gens ----------
const tetes = (t: number, k: number, i: number): Pose => ({armL: [0, 5, 6], armR: [0, 5, 6], head: [lerp(-6, 46, k) + (k > .5 ? 1.5 * Math.sin(t * 3 + i) : 0), 0, 0], face: k > .5 ? 'bas' : 'neutre'});
const PLACES = [[-3, 5], [0, 5.6], [3, 5], [-1.6, 1.9], [1.6, 1.9], [4.4, 1.9], [-4.5, 1.9]] as const;
const FACE_RUE: Plan['cam'] = {fov: 46, keys: [{u: 0, pos: [0, 5.8, 22], target: [0, 2.7, 3]}, {u: 1, pos: [0, 5.5, 20], target: [0, 2.8, 3], ease: 'linear'}]};
/** Marc vu de dos, la lune au-dessus des maisons d'en face */
const dosMarc = (y0 = 12, y1 = 15): Plan['cam'] => ({fov: 60, keys: [{u: 0, pos: [X + 2.6, 2.8, .7], target: [X + 1.6, y0, 24]}, {u: 1, pos: [X + 2.4, 2.6, 1.2], target: [X + 1.6, y1, 24], ease: 'easeInOutSine'}]});
const HAUT: V3 = [X + 3, 128, 190];
const TENUE = {p: [0, -2.7, .1] as V3, r: [90, 180, 0] as V3};
const avecPoele = (w: Monde, a: Acteur, i: number, p: Pose) => { w.jouer(a, p); w.tenir(a, 'D', w.poeles[i], TENUE.p, TENUE.r, .95); };

// ---------- la tour ----------
const T0 = M(-139, 111.6, -185), LT = plus(T0, 0, 62, -340);
const surLaTour = (w: Monde, r: number, h: Partial<Humeur>, penche = 0) => { w.placer(w.objets.sommet, ...T0); w.lune(LT, r, plus(T0, 0, 6, 0), h, penche); };
const marcTour = (w: Monde, p: Pose) => w.jouer(w.marc, {...p, x: T0[0] + (p.x ?? 0), y: T0[1] + (p.y ?? 0), z: T0[2] + (p.z ?? 0)});

export const PLANS: Plan[] = [
  // ---------- la règle ----------
  {id: 'ouverture', d: 0, lieu: 'ville', ambiance: 'nuit', ombre: [M(-60, 0, -60), 330], reglages: {force: 2.2, soleil: '#dfe6ff', remplissage: 1.3, de: [-.3, .6, .4], densite: .00005},
    cam: {fov: 46, near: 10, keys: [{u: 0, pos: M(-34, 78, 150), target: M(-92, 96, -160)}, {u: 1, pos: M(-46, 66, 112), target: M(-96, 104, -160), ease: 'linear'}]},
    jouer: (w, t) => w.lune(M(-120, 250, -620), 250, M(-46, 60, 112), {sourire: .1, large: .13, paupiere: cil(t, .32, 1.2), regard: [lerp(-.8, .3, smooth(.3, .8, t)), -.7]})},
  {id: 'interdit', d: 'regle:3', lieu: 'rue', ambiance: 'nuit', ombre: [[0, 2, 3], 13], reglages: {remplissage: 1.35, force: 2},
    cam: {...FACE_RUE, file: true}, jouer: (w, t) => { w.lampe(0, [0, 9, 10], 40, 40); PLACES.forEach(([x, z], i) => w.jouer(w.foule[i], {...tetes(t, 1, i), x, z, y: z < 3 ? .3 : 0, head: [40, 20 * Math.sin(t * 8), 0]})); }},
  {id: 'la-lune', d: 'regle:8', ...CIEL, reglages: JOLI, cam: portrait(1900, 1500, {ease: 'easeOutCubic'}),
    jouer: (w, t) => enFaceLune(w, {sourire: .35, large: .16, paupiere: cil(t, .28, .2), regard: [0, -.8], sourcils: -.2}, 4)},
  {id: 'baisse', d: 'soir', lieu: 'rue', ambiance: 'nuit', ombre: [[0, 2, 3], 13], reglages: {remplissage: 1.35, force: 2},
    cam: FACE_RUE, jouer: (w, t) => { w.lampe(0, [0, 9, 10], 40, 40); const k = smooth(0, .16, t - de('soir', 'soir:4') + .2); PLACES.forEach(([x, z], i) => w.jouer(w.foule[i], {...tetes(t, k, i), x, z, y: z < 3 ? .3 : 0, face: k > .5 ? 'bas' : cligne(t, 'happy', i)})); }},
  {id: 'dessous', d: 'soir:7', lieu: 'rue', ambiance: 'nuit', ombre: [[0, 2, 3], 10], reglages: {remplissage: 1.7, force: 1.2},
    cam: {fov: 62, keys: [{u: 0, pos: [0, .5, 7.6], target: [0, 5, 4.2]}, {u: 1, pos: [0, .4, 7.2], target: [0, 5, 4.4], ease: 'linear'}]},
    jouer: (w, t) => { w.lampe(0, [0, 1, 8.4], 20, 20, '#ffe2b0'); [[-2.6, 4.6, 40], [0, 3.4, 0], [2.6, 4.6, -40]].forEach(([x, z, yaw], i) => w.jouer(w.foule[[4, 6, 7][i]], {...tetes(t, 1, i), x, z, yaw, head: [58, 0, 0], face: cligne(t, 'bas', i * .7)})); }},
  {id: 'seau', d: 'maire', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.maire, 2, 2], 11], reglages: {remplissage: 1.3},
    cam: {fov: 42, file: true, keys: [{u: 0, pos: [PORTE.maire + 2, 5, 16.5], target: [PORTE.maire + .4, 3.6, 2]}, {u: 1, pos: [PORTE.maire + 1.4, 4.8, 15], target: [PORTE.maire + .4, 3.7, 2], ease: 'linear'}]},
    jouer: (w, t) => { w.lampe(0, [PORTE.maire + 3, 8, 8], 34, 34); w.jouer(w.maire, {x: PORTE.maire + .4, z: 3.4, yaw: 8, armR: [lerp(10, 150, easeOut((t - .15) / .2)), 6, 88 + 14 * Math.max(0, Math.sin(t * 22)) * (t > .3 && t < .85 ? 1 : 0)], armL: [0, 6, 8], head: [0, 0, 5 * wobble(t - .3, 20, 5)], face: 'dur'}); w.coiffer(w.maire, w.objets.seau, -.62, .9, 5 * wobble(t - .3, 22, 5)); }},
  {id: 'reverbere', d: 'boulangere', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.boulangere, 2, 4], 11], reglages: {remplissage: 1.3},
    cam: {fov: 44, file: true, tremble: [[.95, 1.3, 1]], keys: [{u: 0, pos: [PORTE.boulangere + 1, 5, 18.5], target: [PORTE.boulangere + .7, 3.9, 3]}, {u: 1, pos: [PORTE.boulangere + 1, 4.8, 16.5], target: [PORTE.boulangere + .9, 4, 3], ease: 'linear'}]},
    jouer: (w, t) => {
      const a = t - .95, x = PORTE.boulangere + (a < 0 ? lerp(-2.6, 1.2, t / .95) : 1.2 - .9 * easeOut(a / .25)); w.lampe(0, [PORTE.boulangere + 2.6, 8, 5.5], 40, 34);
      w.placer(w.objets.reverbere, PORTE.boulangere + 2.7, 0, 3.6, 0, 1, 0, .05 * wobble(a, 26, 5));
      w.jouer(w.boulangere, a < 0 ? {...POSES.run(t * 8), x, z: 4, yaw: 82, lean: 2, armL: [54, 6, 10], armR: [54, 6, 10], face: 'neutreClin'} : {x, z: 4, yaw: 62, lean: -12 * Math.exp(-a * 2), armL: [20, 40, 20], armR: [20, 40, 20], head: [-6, 0, 12 * wobble(a, 14, 3)], face: 'dizzy'});
    }},
  {id: 'pigeons', d: 'pigeons', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.voisin, 1, 3], 7], reglages: {remplissage: 1.4},
    cam: {fov: 36, keys: [{u: 0, pos: [PORTE.voisin + .6, 2.2, 13.4], target: [PORTE.voisin, 1.75, 3]}, {u: 1, pos: [PORTE.voisin + .3, 2, 11.8], target: [PORTE.voisin, 1.75, 3], ease: 'linear'}]},
    jouer: (w, t) => { w.lampe(0, [PORTE.voisin + 2, 6, 8], 26, 30); w.pigeons.forEach((p, i) => { const x = PORTE.voisin + [-1.5, 1.5, -.15, 3][i] - .5, z = [3.4, 3, 4.6, 4.4][i], b = .06 * Math.abs(Math.sin(t * 7 + i * 1.3)); p.racine.visible = true; p.racine.position.set(x, b, z); p.racine.scale.setScalar(1.25); p.racine.rotation.y = [.5, -.4, 0, -.7][i]; p.tete.rotation.set(.35, .5 * Math.sin(Math.floor(t * 2.4 + i) * 2.2), 0); w.placer(w.pluies[i], x + .25, 3.2 + b, z - .1, i, 1.05, .06 * Math.sin(t * 5 + i), -.1); }); }},
  {id: 'pourquoi', d: 'pourquoi', lieu: 'rue', ambiance: 'nuit', ombre: [[0, 2, 3], 13], reglages: {remplissage: 1.35, force: 2},
    cam: {fov: 40, keys: [{u: 0, pos: [-1.6, 5, 18.5], target: [-.6, 3.1, 3]}, {u: 1, pos: [1.6, 5, 18.5], target: [.6, 3.1, 3], ease: 'linear'}]},
    jouer: (w, t) => { w.lampe(0, [0, 9, 10], 40, 40); const k = easeOut((t - .25) / .25); [[-2.9, 5], [0, 5.4], [2.9, 5], [-1.5, 1.9], [1.5, 1.9]].forEach(([x, z], i) => w.jouer(w.foule[5 + i], {...mix(tetes(t, 1, i), {...POSES.shrug(), face: 'gene'}, k), x, z, y: z < 3 ? .3 : 0, head: [34, 12 * Math.sin(t * 2 + i), 0]})); }},
  // ---------- la crêpe ----------
  {id: 'marc', d: 'marc', lieu: 'rue', ambiance: 'nuit', ombre: [[X, 2, 3], 11], reglages: {remplissage: 1.35},
    cam: {fov: 42, keys: [{u: 0, pos: [X + 1.8, 5, 16.5], target: [X, 3.6, 3]}, {u: 1, pos: [X + 1.2, 4.9, 14.6], target: [X, 3.7, 3], ease: 'linear'}]},
    jouer: (w, t) => { w.lampe(0, [X + 3, 8, 9], 36, 34); w.jouer(w.marc, {x: X, z: 3.4, armL: [lerp(10, 158, easeOut(t / .25)), 14 + 14 * Math.sin(t * 12), 16], armR: [0, 6, 8], face: cligne(t, 'smile', .9)}); }},
  {id: 'crepes', d: 'marc:3', lieu: 'rue', ambiance: 'nuit', ombre: [[X, 2, 4], 11], reglages: {remplissage: 1.35},
    cam: {fov: 44, keys: [{u: 0, pos: [X + 1.4, 4.8, 18.4], target: [X, 4, 4]}, {u: 1, pos: [X + 1, 4.7, 17], target: [X, 4.1, 4], ease: 'linear'}]},
    jouer: (w, t) => {
      const per = .92, a = t % per, v = clamp(a / .7), saut = 5.4 * v * (1 - v); w.lampe(0, [X + 3, 8, 11], 36, 34);
      avecPoele(w, w.marc, 0, {x: X + 1.5, z: 3.4, yaw: -58, armR: [64 + 16 * Math.max(0, wobble(a, 9, 5)), 4, 14], armL: [30, 24, 60], head: [4 - 14 * smooth(0, .3, a) * smooth(.8, .5, a), 0, 0], face: 'happy'});
      const p = w.ou(w.poeles[0]); w.placer(w.crepes[0], p[0], p[1] + .16 + 1.35 * saut, p[2], 0, .84, v < 1 ? v * Math.PI * 2 : 0);
    }},
  {id: 'lance', d: 'saute', lieu: 'rue', ambiance: 'nuit', ombre: [[X, 2, 4], 11], reglages: {remplissage: 1.35},
    cam: {fov: 48, tremble: [[.46, .8, 1]], keys: [{u: 0, pos: [X + 1.4, 3, 18.6], target: [X, 4.2, 4]}, {u: .5, pos: [X + 1.4, 2.6, 18.2], target: [X, 4.6, 4]}, {u: 1, pos: [X + 1.4, 2.4, 18], target: [X, 9.6, 4], ease: 'easeOutCubic'}]},
    jouer: (w, t) => {
      const a = t - .46; w.lampe(0, [X + 3, 8, 11], 36, 34);
      avecPoele(w, w.marc, 0, {x: X + 1.5, z: 3.4, yaw: -58, sq: 1 + .09 * wobble(a, 16, 6) - (a < 0 ? .1 * smooth(-.35, 0, a) : 0), armR: [a < 0 ? lerp(66, 28, smooth(-.35, -.02, a)) : lerp(120, 76, smooth(.1, .7, a)), 4, 12], armL: [30, 34, 60], head: [a < 0 ? 8 : -30, 0, 0], face: a < 0 ? 'go' : 'shock'});
      const p = w.ou(w.poeles[0]); w.placer(w.crepes[0], a < 0 ? p[0] : p[0], a < 0 ? p[1] + .16 : 4.6 + 17 * a, p[2], 0, .84, a < 0 ? 0 : a * 15);
    }},
  {id: 'trop-haut', d: 'saute:4', lieu: 'ville', ambiance: 'nuit', ombre: [M(-28, 0, 20), 200], reglages: {force: 2.2, soleil: '#fff0cc', remplissage: 1.3, de: [-.1, .7, -.3], densite: .00006},
    cam: {fov: 54, near: 3, keys: [{u: 0, pos: M(-28, 32, 74), target: M(-32, 42, 20)}, {u: 1, pos: M(-28, 62, 80), target: M(-48, 116, -20), ease: 'easeOutQuad'}]},
    jouer: (w, t, k) => { const y = lerp(38, 148, easeOut(k * .9)); w.placer(w.crepes[0], ...M(-31 - 22 * k, y, 14 - 40 * k), t * 3, 14, .5 + t * 11); w.lune(M(-90, 235, -330), 105, M(-30, y, 60), {sourire: .05, large: .1, ouvert: .25 * smooth(.3, .8, k), paupiere: .1, regard: [.1, -.7], sourcils: -.6}); }},
  {id: 'leve', d: 'tete', lieu: 'rue', ambiance: 'nuit', ombre: [[X, 3, 4], 8], reglages: {...NUIT_LUNE},
    cam: {fov: 34, keys: [{u: 0, pos: [X + .5, 4.2, 13.6], target: [X, 4.3, 4]}, {u: 1, pos: [X + .3, 6.4, 11], target: [X, 4.5, 4], ease: 'easeInOutSine'}]},
    jouer: (w, t) => { const k = smooth(.25, 1.05, t); w.jouer(w.marc, {x: X, z: 4, armL: [0, 6, 8], armR: [0, 6, 8], head: [lerp(30, -34, k), 0, 0], face: k < .5 ? 'bas' : 'fige'}); }},
  {id: 'regarde', d: 'lune', lieu: 'rue', ambiance: 'nuit', ombre: [[X, 3, 6], 12], reglages: {...NUIT_LUNE, remplissage: 2.8, de: [.1, .6, 1]},
    cam: dosMarc(), jouer: (w, t) => { w.jouer(w.marc, {x: X + .3, z: 9, y: -.3, armL: [0, 8, 10], armR: [0, 8, 10], head: [-26, 0, 0]}); const k = smooth(.5, .72, t); w.lune(HAUT, 30, [X, 5, 4], {sourire: .05, large: .12, paupiere: cil(t, .15, 2.1), regard: [lerp(-1, 0, k), lerp(.2, -.35, k)], crepes: 1}); }},
  {id: 'sourit', d: 'lune:4', ...CIEL, reglages: JOLI, cam: portrait(1560, 1180, {ease: 'easeOutQuad'}),
    jouer: (w, t) => { const k = smooth(.35, 1.1, t); enFaceLune(w, {sourire: lerp(.1, 1, k), large: lerp(.12, .32, k), ouvert: .28 * smooth(.8, 1.2, t), paupiere: t > .95 && t < 1.07 ? 1 : lerp(.12, .3, k), regard: [0, -.55], joues: lerp(.3, .85, k), sourcils: -.5 * k, crepes: 1}, lerp(0, -8, k)); }},
  // ---------- elle approche ----------
  {id: 'plus-pres', d: 'cinq', lieu: 'rue', ambiance: 'nuit', ombre: [[X, 3, 6], 12], reglages: {...NUIT_LUNE, remplissage: 2.8, de: [.1, .6, 1]},
    cam: dosMarc(13, 14), jouer: (w, t) => { const k = smooth(.75, 1.15, t); w.jouer(w.marc, {x: X + .3, z: 9, y: -.3, armL: [lerp(0, 40, k), 14, 50], armR: [0, 8, 10], lean: -8 * k, head: [-26, 0, 0]}); w.lune(plus(HAUT, 0, lerp(0, -6, k), lerp(0, -20, k)), lerp(32, 60, k), [X, 5, 4], {sourire: .8, large: .3, paupiere: cil(t, .28, .4), regard: [0, -.4], joues: .8, crepes: 1}, -6); }},
  {id: 'toit', d: 'pres', lieu: 'rue', ambiance: 'nuit', ombre: [[X, 5, 3], 16], reglages: {...NUIT_LUNE, de: [-.2, .7, .5]},
    cam: {fov: 56, tremble: [[.2, .7, .5]], keys: [{u: 0, pos: [X, 3, 23], target: [X, 12.6, 0]}, {u: 1, pos: [X, 2.6, 21.5], target: [X, 13.2, 0], ease: 'linear'}]},
    jouer: (w, t) => { const k = easeOut((t - .1) / .5); w.lampe(0, [X, 9, 9], 40, 40, '#fff0cc'); w.jouer(w.marc, {...POSES.balance(t), x: X, z: 5, yaw: 0, head: [lerp(0, -20, k), 30 * smooth(.3, .6, t), 0], face: 'fige'}); w.lune([X, lerp(8, 28, k) + .5 * wobble(t - .6, 9, 3), -15], 12.5, [X, 4, 24], {sourire: 1, large: .34, ouvert: .3, paupiere: cil(t, .15, .9), regard: [0, -.9], joues: .95, sourcils: -.5, crepes: 1}, 6); }},
  // ---------- Momo ----------
  {id: 'sonne', d: 'singe', lieu: 'rue', ambiance: 'nuit', ombre: [[X, 2, 2], 11], reglages: {remplissage: 1.35},
    cam: {fov: 42, keys: [{u: 0, pos: [X + 5.6, 4.6, 13.4], target: [X + .5, 3.9, 1]}, {u: 1, pos: [X + 4.6, 4.5, 11.6], target: [X + .4, 3.9, 1], ease: 'linear'}]},
    jouer: (w, t) => { w.lampe(0, [X + 3.4, 7, 5], 18, 24); const c = Math.abs(Math.sin(t * 9)); w.jouer(w.momo, {x: X - .2, y: .36, z: 1.9, yaw: 172, armR: [96 + 10 * c, 4, 30 - 18 * c], armL: [4, 6, 8]}); }},
  {id: 'rollers', d: 'singe:4', lieu: 'rue', ambiance: 'nuit', ombre: [[X, 2, 3], 9], reglages: {remplissage: 1.35},
    cam: {fov: 42, keys: [{u: 0, pos: [X + 2.4, .9, 9.4], target: [X, .45, 2.6]}, {u: 1, pos: [X + 1.8, 4.8, 13.4], target: [X, 3.8, 2.6], ease: 'easeInOutSine'}]},
    jouer: (w, t) => { const s = Math.sin(t * 7); w.rue.portes[3].ouvrir(1); w.lampe(0, [X + 2.6, 7, 7], 24, 26); w.lampe(1, [X, 6, -3], 14, 26, '#ffd9a0'); w.jouer(w.momo, {x: X + .3 * s, z: 3.4, yaw: 8, legL: [14 * s, 4, 6], legR: [-14 * s, 4, 6], armL: [0, 9, 10], armR: [0, 9, 10], face: cligne(t, 'blase', 1.4)}); }},
  {id: 'bravo', d: 'bravo', lieu: 'rue', ambiance: 'nuit', ombre: [[X, 3, 3], 8], reglages: {remplissage: 1.35},
    cam: {fov: 34, keys: [{u: 0, pos: [X + .8, 5.2, 13], target: [X, 4.4, 3.4]}, {u: 1, pos: [X + .5, 5.1, 11.6], target: [X, 4.5, 3.4], ease: 'linear'}]},
    jouer: (w, t) => { const a = t - de('bravo', 'bravo:3'), c = a > 0 ? Math.sin(a * 24) : 0; w.lampe(0, [X + 2, 7, 9], 22, 26); w.jouer(w.momo, {x: X, z: 3.4, armL: [74, -20 - 8 * c, 28], armR: [74, -20 - 8 * c, 28], face: parle(t, a > 0 ? 'parle' : 'neutre', 'blase')}); }},
  {id: 'amoureuse', d: 'bravo:4', lieu: 'rue', ambiance: 'nuit', ombre: [[X, 3, 3], 14], reglages: {...NUIT_LUNE, de: [-.2, .7, .5]},
    cam: {fov: 56, keys: [{u: 0, pos: [X + 1, 2.4, 20], target: [X, 12.4, 0]}, {u: 1, pos: [X + .6, 2.4, 18.6], target: [X, 13, 0], ease: 'linear'}]},
    jouer: (w, t) => { w.lampe(0, [X, 9, 9], 40, 40, '#fff0cc'); w.jouer(w.momo, {x: X + 1.9, z: 5, yaw: -14, armR: [lerp(20, 172, easeOut(t / .2)), 6, 4], armL: [0, 7, 6], face: parle(t, 'parle', 'blase')}); w.jouer(w.marc, {x: X - 2, z: 5, yaw: 14, armL: [0, 6, 8], armR: [0, 6, 8], face: 'fige'}); w.lune([X, 28, -15], 12.5, [X, 4, 24], {sourire: .8, large: .22, paupiere: cil(t, .4, 1.5), regard: [-.2, -.9], joues: 1, crepes: 1}, 8 * Math.sin(t * 3)); w.coeurs.forEach((c, i) => { const u = (t * .7 + i / 7) % 1; w.placer(c, X + (i - 3) * 1.5 + Math.sin(t * 3 + i), 16 + 12 * u, -3, .4 * Math.sin(t * 4 + i), .75 * Math.sin(Math.PI * u)); }); }},
  {id: 'qui-ca', d: 'qui', lieu: 'rue', ambiance: 'nuit', ombre: [[X, 3, 3], 8], reglages: {remplissage: 1.35},
    cam: {fov: 32, keys: [{u: 0, pos: [X + .5, 4.9, 13], target: [X, 4.3, 3.4]}, {u: 1, pos: [X + .3, 4.8, 11.4], target: [X, 4.4, 3.4], ease: 'linear'}]},
    jouer: (w, t) => { w.lampe(0, [X + 2, 7, 9], 22, 26); const a = t - de('qui', 'qui:2'); w.jouer(w.marc, {x: X, z: 3.4, armL: [0, 6, 8], armR: [0, 6, 8], head: [0, 0, 8 * smooth(0, .3, a)], face: a > 0 && a < .45 ? parle(t, 'parle', 'neutre') : a >= .45 ? 'coin' : 'neutre'}); }},
  {id: 'rouge', d: 'rouge', ...CIEL, reglages: JOLI, cam: portrait(1240, 1020, {ease: 'linear', cy: -70}),
    jouer: (w, t) => {
      const k = smooth(.25, 1.05, t), a = t - 1.35, moue = smooth(0, .15, a) * smooth(.75, .5, a);
      enFaceLune(w, {sourire: lerp(.35, .1, moue) + .5 * smooth(.6, .9, a), large: lerp(.24, .11, moue), ouvert: .14 * smooth(.1, .3, t) * smooth(1.35, 1.1, t), levres: lerp(.034, .055, k), rouge: k, paupiere: a > .1 && a < .6 ? 1 : .34, regard: [0, lerp(-.3, -.6, k)], joues: .9, crepes: 1}, 4 * Math.sin(t * 2));
      if (t < 1.4) w.placer(w.objets.baton, C[0] + 60 * Math.sin(t * 9), C[1] - 122 - 260 * smooth(1.1, 1.4, t), C[2] + 312, 0, 62, .35, Math.PI + .3);
      w.coeurs.forEach((c, i) => { const u = clamp((a - .15 - i * .05) / .9); if (u > 0 && u < 1) w.placer(c, C[0] + (i - 3) * 105 * u, C[1] - 110 + 150 * u * (i % 2 ? 1.7 : .5), C[2] + 420, .5 * Math.sin(i + t * 5), 34 * Math.sin(Math.PI * u)); });
    }},
  // ---------- tout devient léger ----------
  {id: 'approche', d: 'leger', lieu: 'ville', ambiance: 'nuit', ombre: [M(-40, 0, -60), 330], reglages: {force: 2.4, soleil: '#fff0cc', remplissage: 1.35, de: [-.1, .7, -.5], densite: .00004},
    cam: {fov: 48, near: 10, tremble: [[0, 4, .15]], keys: [{u: 0, pos: M(30, 56, 150), target: M(-10, 80, -100)}, {u: 1, pos: M(16, 48, 128), target: M(-19, 82, -100), ease: 'linear'}]},
    jouer: (w, t, k) => w.lune(M(lerp(-60, -36, k), lerp(290, 158, k), lerp(-420, -210, k)), lerp(200, 270, k), M(10, 40, 130), {sourire: .9, large: .3, rouge: 1, levres: .05, paupiere: cil(t, .3, 1.8), regard: [0, -.6], joues: .9, crepes: 1}, 5 * Math.sin(t * 2))},
  {id: 'flotte', d: 'leger:4', lieu: 'rue', ambiance: 'nuit', ombre: [[X, 5, 3], 14], reglages: NUIT_LUNE,
    cam: {fov: 48, keys: [{u: 0, pos: [X + 1.6, 4, 19], target: [X, 5.4, 3]}, {u: 1, pos: [X + .8, 4.6, 17.4], target: [X, 6, 3], ease: 'linear'}]},
    jouer: (w, t) => {
      const h = 3.4 * smooth(0, 1.7, t); w.rue.portes[3].ouvrir(1);
      w.jouer(w.marc, {...POSES.flail(t * .32), x: X, y: .2 + h, z: 4, yaw: 10, side: lerp(0, 24, smooth(.2, 1.6, t)), armL: [130 + 24 * Math.sin(t * 6), 30, 20], armR: [60 + 24 * Math.cos(t * 6), 40, 30], face: 'shock'});
      const vol = (o: Parameters<Monde['placer']>[0], i: number, s: number) => w.placer(o, X + [-3.2, 3, -2.4, 2.7, -3.4, 3.4, .4][i], [1.4, 2.4, 6.2, 7.4, 4, 5, 9.4][i] + h * (.5 + .08 * i), [4.6, 5, 4, 3.4, 5.4, 4.6, 3][i], t * 1.1 + i, s, t * .9 + i * 2, t * .7);
      vol(w.croissants[0], 0, .95); vol(w.poeles[0], 1, .8); vol(w.croissants[1], 2, .95); vol(w.crepes[1], 3, .85); vol(w.objets.brioche, 4, 1.3); vol(w.pluies[0], 5, 1); vol(w.crepes[2], 6, .85);
    }},
  {id: 'voitures', d: 'voitures', lieu: 'ville', ambiance: 'nuit', ombre: [M(-28, 0, 20), 130], reglages: {force: 2.3, soleil: '#fff0cc', remplissage: 1.4, de: [.2, .7, .4], densite: .00006},
    cam: {fov: 56, near: 1, keys: [{u: 0, pos: M(-28.4, 1.5, 59), target: M(-28, 9, 20)}, {u: 1, pos: M(-28.2, 3.4, 55), target: M(-28, 14.5, 20), ease: 'linear'}]},
    jouer: (w, t) => { w.lune(M(-28, 92, -260), 215, M(-28, 4, 58), {sourire: 1, large: .32, ouvert: .3, rouge: 1, levres: .05, paupiere: cil(t, .15, 1), regard: [0, -.8], joues: .9, crepes: 1}, -5); w.voitures.forEach((v, i) => { const a = Math.max(0, t - i * .06), x = [-30.6, -25.4, -28.4, -31, -25, -28, -30, -26, -28][i], z = [44, 40, 34, 29, 24, 18, 12, 6, 0][i]; w.placer(v, ...M(x, .1 + (1.2 + (i * 37 % 5) * .55) * 3.2 * a * a * .55 + 2.4 * a, z), i % 2 ? .1 : Math.PI + .1, .95, .22 * a * Math.sin(i * 2.1 + 1), .3 * a * Math.sin(i * 1.7)); }); }},
  {id: 'maire-vole', d: 'vole', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.maire, 6, 2], 14], reglages: NUIT_LUNE,
    cam: {fov: 46, keys: [{u: 0, pos: [PORTE.maire + 2, 4, 18], target: [PORTE.maire + .4, 5, 3]}, {u: 1, pos: [PORTE.maire + 1.6, 4.4, 18], target: [PORTE.maire + .4, 12.6, 3], ease: 'easeInQuad'}]},
    jouer: (w, t) => { const y = .8 + 7.6 * (t / 1.3) ** 1.7; w.jouer(w.maire, {...POSES.flail(t * .8), x: PORTE.maire + .4, y, z: 4, roll: 0, side: -16 - 20 * t, face: 'shock'}); w.placer(w.objets.seau, PORTE.maire + 2.9, 3 + y * .9, 3.6, 0, .9, t * 2, 1 + t * 2); }},
  {id: 'quitte', d: 'quitte', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.maire, 14, 2], 9], reglages: NUIT_LUNE,
    cam: {fov: 40, tremble: [[0, 3, .3]], keys: [{u: 0, pos: [PORTE.maire + 1, 16, 14.6], target: [PORTE.maire, 15.6, 3]}, {u: 1, pos: [PORTE.maire + .6, 16, 12.6], target: [PORTE.maire, 15.2, 3], ease: 'linear'}]},
    jouer: (w, t) => { w.lampe(0, [PORTE.maire + 2, 17, 11], 26, 30, '#fff0cc'); const a = t - de('quitte', 'quitte:3'); w.jouer(w.maire, {air: true, x: PORTE.maire, y: 16.3 + .3 * Math.sin(t * 3), z: 3.4, side: 172 + 7 * Math.sin(t * 2.4), armL: [150, 40, 16], armR: [a > 0 ? 88 + 10 * Math.sin(t * 16) : 150, a > 0 ? 10 : 40, 10], legL: [20 * Math.sin(t * 7), 10, 26], legR: [-20 * Math.sin(t * 7), 10, 26], face: a > -.1 ? parle(t, 'parleDur', 'dur') : 'shock'}); }},
  // ---------- la tour Eiffel ----------
  {id: 'tour', d: 'tour', lieu: 'ville', ambiance: 'nuit', ombre: [M(-100, 0, -100), 330], reglages: {force: 2.3, soleil: '#fff0cc', remplissage: 1.45, de: [.3, .7, .5], densite: .00003},
    cam: {fov: 46, near: 10, keys: [{u: 0, pos: M(-66, 44, 6), target: M(-139, 62, -185)}, {u: 1, pos: M(-72, 74, -8), target: M(-139, 82, -185), ease: 'easeInOutSine'}]},
    jouer: (w, t) => { w.placer(w.objets.sommet, ...T0); w.lune(M(-206, 118, -365), 255, M(-72, 70, 0), {sourire: .8, large: .28, rouge: 1, levres: .05, paupiere: cil(t, .3, .5), regard: [.1, -.1], joues: .9, crepes: 1}, 6); }},
  {id: 'face-a-face', d: 'tour:4', lieu: 'ville', ambiance: 'nuit', ombre: [T0, 14], reglages: {...NUIT_LUNE, densite: .00003, de: [-.3, .6, .7]},
    cam: {fov: 56, near: .5, keys: [{u: 0, pos: plus(T0, 3.4, 5.4, 15), target: plus(T0, 0, 11, -30)}, {u: 1, pos: plus(T0, 2.4, 5.2, 12.6), target: plus(T0, 0, 11, -30), ease: 'linear'}]},
    jouer: (w, t) => { w.lampe(0, plus(T0, 2, 8, 8), 16, 30, '#fff0cc'); surLaTour(w, 104, {sourire: 1, large: .3, ouvert: .22, rouge: 1, levres: .05, paupiere: cil(t, .2, .6), regard: [0, -.75], joues: 1, crepes: 1}, 5 * Math.sin(t * 2)); marcTour(w, {yaw: 180, z: 1, armL: [lerp(0, 150, smooth(.4, .7, t)), 14 + 12 * Math.sin(t * 11), 14], armR: [0, 6, 8], head: [-14, 0, 0]}); }},
  {id: 'pas-toi', d: 'gravite', lieu: 'ville', ambiance: 'nuit', ombre: [T0, 12], reglages: {...NUIT_LUNE, densite: .00005, de: [.2, .5, -1]},
    cam: {fov: 40, near: .5, keys: [{u: 0, pos: plus(T0, -6.6, 9.8, -11), target: plus(T0, 0, 4, 0)}, {u: 1, pos: plus(T0, -5.8, 9, -9.6), target: plus(T0, 0, 4.1, 0), ease: 'linear'}]},
    jouer: (w, t) => { w.placer(w.objets.sommet, ...T0); w.lampe(0, plus(T0, -2, 9, -8), 24, 30, '#fff0cc'); const a = t - de('gravite', 'gravite:2'); marcTour(w, {yaw: 208, z: -.6, armL: [lerp(0, 58, smooth(-.1, .1, a)), -6, 40 + 8 * Math.sin(t * 9)], armR: [lerp(0, 58, smooth(-.1, .1, a)), -6, 40 - 8 * Math.sin(t * 9)], head: [-8, 6 * Math.sin(t * 5), 0], face: a > 0 ? parle(t, 'parle', 'gene') : 'gene'}); }},
  {id: 'coeur-brise', d: 'gravite:5', ...CIEL, reglages: JOLI, cam: portrait(1450, 1150),
    jouer: (w, t) => { const k = smooth(.45, 1.15, t); enFaceLune(w, {sourire: lerp(.9, -.7, k), large: lerp(.3, .17, k), ouvert: .2 * (1 - k), rouge: 1, levres: .05, paupiere: t > .5 && t < .62 ? 1 : .1, regard: [0, lerp(-.5, -.2, k)], sourcils: -k, joues: lerp(.9, .3, k), crepes: 1}, lerp(-6, 3, k)); }},
  {id: 'pleure', d: 'pleure', ...CIEL, reglages: JOLI, cam: portrait(1080, 960, {cy: -40}),
    jouer: (w, t) => { const f = Math.sin(t * 38); enFaceLune(w, {sourire: -.9 + .05 * f, large: .2 + .008 * f, ouvert: .12, rouge: 1, levres: .05, paupiere: lerp(.15, .42, smooth(0, .6, t)), regard: [0, -.3], sourcils: -1, larme: smooth(.05, .8, t), joues: .4, crepes: 1}, 3 + .6 * f); }},
  {id: 'larme', d: 'pleure:3', lieu: 'ville', ambiance: 'nuit', ombre: [M(-28, 0, 20), 160], reglages: {force: 2.2, soleil: '#fff0cc', remplissage: 1.4, densite: .00005},
    cam: {fov: 62, near: 1, keys: [{u: 0, pos: M(-28, 1.8, 56), target: M(-28, 34, 14)}, {u: 1, pos: M(-28, 1.8, 57), target: M(-28, 25, 14), ease: 'linear'}]},
    jouer: (w, t, k) => { w.placer(w.objets.goutte, ...M(-28, lerp(150, 13, k ** 1.6), 12), 0, 26, 0, .05 * Math.sin(t * 9)); w.lune(M(-28, 240, -190), 230, M(-28, 0, 56), {sourire: -.9, large: .2, rouge: 1, levres: .05, paupiere: .5, regard: [0, -.9], sourcils: -1, crepes: 1}); }},
  {id: 'piscine', d: 'piscine', lieu: 'ville', ambiance: 'nuit', ombre: [M(-28, 0, 40), 60], reglages: {force: 2.4, soleil: '#fff0cc', remplissage: 1.5, densite: .00006, de: [-.3, .7, .6]},
    cam: {fov: 54, near: .5, tremble: [[0, .5, 1.2]], keys: [{u: 0, pos: M(-27, 5.4, 58), target: M(-28.4, 2.6, 44)}, {u: 1, pos: M(-28.8, 4.4, 55.6), target: M(-28.4, 3.2, 42), ease: 'easeInOutSine'}]},
    jouer: (w, t) => {
      w.inonder(1.5 * easeOut(t / .5), t); const y = (i: number) => 5.1 * easeOut(t / .5) + .3 * Math.sin(t * 2.6 + i * 1.7);
      const nage = (a: Acteur, o: Parameters<Monde['placer']>[0], i: number, x: number, z: number, yaw: number, face: string, bas = 1.2) => { w.placer(o, x * 3, y(i), z * 3, yaw * Math.PI / 180, 1, .06 * Math.sin(t * 2.4 + i), .08 * Math.sin(t * 2 + i)); w.jouer(a, {...POSES.sit(t, i), air: true, x: x * 3, y: y(i) - bas, z: z * 3, yaw, armL: [30, 62, 24], armR: [30, 62, 24], face}); };
      nage(w.maire, w.objets.canard, 0, -28.4, 47.6, 8, 'blase'); nage(w.boulangere, w.bouees[0], 1, -30.6, 43.8, 24, 'dizzy');
      [[-26.2, 43.6, -20], [-28.6, 39.6, 0], [-31.4, 37.4, 18], [-25.6, 36.6, -14], [-28.8, 33, 0]].forEach(([x, z, yaw], i) => nage(w.foule[i], w.bouees[1 + i], i + 2, x, z, yaw, ['happy', 'fige', 'smile', 'gene', 'happy'][i]));
    }},
  // ---------- toute seule ----------
  {id: 'compris', d: 'compris', lieu: 'ville', ambiance: 'nuit', ombre: [T0, 12], reglages: {...NUIT_LUNE, densite: .00005, de: [.2, .5, -1]},
    cam: {fov: 32, near: .5, keys: [{u: 0, pos: plus(T0, -7, 9, -11.6), target: plus(T0, 0, 4.4, 0)}, {u: 1, pos: plus(T0, -5.6, 7.6, -9.2), target: plus(T0, 0, 4.5, 0), ease: 'easeInOutSine'}]},
    jouer: (w, t) => { w.placer(w.objets.sommet, ...T0); w.lampe(0, plus(T0, -2, 9, -8), 24, 30, '#fff0cc'); const k = smooth(.35, .75, t); marcTour(w, {yaw: 208, z: -.6, armL: [0, 6, 8], armR: [0, 6, 8], head: [lerp(26, -8, k), 0, 0], face: k < .5 ? 'bas' : 'larme'}); }},
  {id: 'renifle', d: 'seule', ...CIEL, reglages: JOLI, cam: portrait(1500, 1420, {x: 260}),
    jouer: (w, t) => { const s = Math.max(0, Math.sin(t * 5)) ** 6; enFaceLune(w, {sourire: -.6, large: .14, rouge: .75, levres: .04, paupiere: t % 1.3 < .12 ? 1 : .45, regard: [-.9, -.8], sourcils: -1, larme: .5, joues: .5, crepes: 1}, -9 + 2 * s, plus(C, -380, -480, 1300)); }},
  {id: 'vide', d: 'seule:4', ...CIEL, reglages: JOLI, cam: {fov: 40, near: 20, keys: [{u: 0, pos: plus(C, 0, -1500, 5200), target: plus(C, 0, 150, 0)}, {u: 1, pos: plus(C, 0, -2300, 8600), target: plus(C, 0, 300, 0), ease: 'easeOutQuad'}]},
    jouer: (w) => enFaceLune(w, {sourire: -.5, large: .14, rouge: .75, levres: .04, paupiere: .5, regard: [0, -1], sourcils: -1, crepes: 1}, -8)},
  {id: 'mille-ans', d: 'mille', lieu: 'ville', ambiance: 'nuit', ombre: [M(-20, 0, -30), 330], reglages: {force: 2, remplissage: 1.4, soleil: '#dfe6ff', de: [-.3, .6, .4], densite: .00004},
    cam: {fov: 50, near: 10, keys: [{u: 0, pos: M(74, 262, 300), target: M(-16, 96, 0)}, {u: 1, pos: M(48, 246, 276), target: M(-18, 96, 0), ease: 'linear'}]},
    jouer: (w) => w.lune(M(-4, 172, 128), 118, M(-40, 0, -80), {sourire: -.5, paupiere: .5, rouge: .7, crepes: 1}, 10)},
  {id: 'appel', d: 'tous', lieu: 'ville', ambiance: 'nuit', ombre: [T0, 14], reglages: {...NUIT_LUNE, densite: .00003, de: [.3, .6, .7]},
    cam: {fov: 52, near: .5, tremble: [[.3, 2.4, .25]], keys: [{u: 0, pos: plus(T0, -.6, 2.7, 16), target: plus(T0, .3, 6.2, -10)}, {u: 1, pos: plus(T0, -.4, 2.7, 14), target: plus(T0, .3, 5.8, -10), ease: 'linear'}]},
    jouer: (w, t) => { w.lampe(0, plus(T0, 2, 7, 9), 22, 30, '#ffe6c0'); surLaTour(w, 96, {sourire: -.3, large: .14, rouge: .8, levres: .045, paupiere: cil(t, .3, .8), regard: [0, -.8], sourcils: -.8, crepes: 1}, -6); const c = Math.floor(t * 5) % 2; marcTour(w, {x: 2.1, z: 1.4, armL: [128, -20, 84], armR: [128, -20, 84], lean: c ? -8 : 2, head: [c ? -14 : 0, 0, 0], face: c ? 'yell' : 'go'}); }},
  {id: 'levent', d: 'leve', lieu: 'rue', ambiance: 'nuit', ombre: [[0, 2, 3], 13], reglages: {...NUIT_LUNE, remplissage: 1.4},
    cam: {fov: 46, keys: [{u: 0, pos: [0, 8.4, 20], target: [0, 2.9, 3]}, {u: 1, pos: [0, 11.5, 17.5], target: [0, 3.4, 3], ease: 'easeInOutSine'}]},
    jouer: (w, t) => PLACES.forEach(([x, z], i) => { const k = smooth(.25 + i * .07, .55 + i * .07, t); w.jouer(w.foule[i], {...tetes(t, 1 - k, i), x, z, y: z < 3 ? .3 : 0, head: [lerp(44, -32, k), 0, 0], face: k > .6 ? (i % 2 ? 'smile' : 'fige') : 'bas'}); })},
  {id: 'sans-seau', d: 'leve:5', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.maire, 3, 3], 9], reglages: {...NUIT_LUNE, remplissage: 1.4},
    cam: {fov: 38, keys: [{u: 0, pos: [PORTE.maire + 1, 7, 14.6], target: [PORTE.maire, 4.7, 3.4]}, {u: 1, pos: [PORTE.maire + .6, 7.6, 12.6], target: [PORTE.maire, 4.9, 3.4], ease: 'linear'}]},
    jouer: (w, t) => { const k = easeOut((t - .1) / .4); w.jouer(w.maire, {x: PORTE.maire, z: 3.4, armL: [lerp(120, 174, k), 10, 14], armR: [lerp(120, 174, k), 10, 14], head: [-18 * smooth(.3, .7, t), 0, 0], face: t > .75 ? 'happy' : 'fige'}); w.placer(w.objets.seau, PORTE.maire, lerp(4.2, 7.1, k), 3.5, 0, .9); }},
  {id: 'vue', d: 'leve>0.12', ...CIEL, reglages: JOLI, cam: portrait(1500, 1250, {ease: 'easeOutQuad'}),
    jouer: (w, t) => enFaceLune(w, {sourire: 0, large: .12, ouvert: .3 * smooth(0, .15, t), rouge: 1, levres: .045, paupiere: -.05, regard: [Math.sin(t * 9) * .5, -.5], sourcils: -.9, joues: .5, crepes: 1})},
  {id: 'rougit', d: 'rougit', ...CIEL, reglages: JOLI, cam: portrait(1300, 1060, {ease: 'linear'}),
    jouer: (w, t) => { const k = smooth(.25, 1.3, t); enFaceLune(w, {sourire: lerp(.2, 1, k), large: lerp(.16, .34, k), ouvert: .34 * k, rouge: 1, levres: .05, paupiere: lerp(.1, 1, smooth(.7, 1, t)), regard: [0, -.4], sourcils: -.6, joues: 1, rougit: k, crepes: 1}, 5 * Math.sin(t * 7) * k); }},
  {id: 'remonte', d: 'remonte', lieu: 'rue', ambiance: 'nuit', ombre: [[0, 3, 6], 14], reglages: {...NUIT_LUNE, remplissage: 2.8, de: [.1, .6, 1]},
    cam: {fov: 60, keys: [{u: 0, pos: [1, 3.4, -.4 + 1.6], target: [0, 11, 24]}, {u: 1, pos: [1, 3.2, 1.2], target: [0, 16.5, 24], ease: 'easeInOutSine'}]},
    jouer: (w, t) => { const k = smooth(.1, 1.9, t); [-3.4, 0, 3.4].forEach((x, i) => w.jouer(w.foule[i], {x: x + .4, z: 9 + (i % 2) * 1.2, y: -.3, yaw: 0, armL: [160, 20 + 16 * Math.sin(t * 10 + i), 10], armR: [0, 6, 8], head: [-24, 0, 0]})); w.lune([2, lerp(88, 176, k), lerp(150, 205, k)], lerp(52, 24, k), [0, 6, 4], {sourire: 1, large: .3, rouge: 1, levres: .05, paupiere: lerp(.3, 1, smooth(1.2, 1.7, t)), regard: [0, -.7], joues: 1, rougit: lerp(.6, .1, k), crepes: 1}, 9 * Math.sin(t * 5) * (1 - k)); }},
  // ---------- la chute ----------
  {id: 'tous-les-soirs', d: 'depuis', lieu: 'rue', ambiance: 'nuit', ombre: [[0, 3, 4], 15], reglages: {...NUIT_LUNE, remplissage: 1.4},
    cam: {fov: 52, keys: [{u: 0, pos: [0, 5, 24], target: [0, 5, 3]}, {u: .5, pos: [0, 4.4, 23], target: [0, 5.4, 3]}, {u: 1, pos: [0, 4, 22.6], target: [0, 11, 3], ease: 'easeInOutSine'}]},
    jouer: (w, t) => {
      const a = t - de('depuis', 'depuis:4'); w.lampe(0, [0, 9, 12], 44, 44);
      ([[w.foule[0], -3.6, 6], [w.maire, 0, 6.6], [w.foule[1], 3.6, 6], [w.boulangere, -1.9, 2.2], [w.momo, 2, 2.2]] as [Acteur, number, number][]).forEach(([p, x, z], i) => {
        avecPoele(w, p, i, {x: x + .5, z, y: z < 3 ? .3 : 0, sq: 1 + .07 * wobble(a, 16, 6), armR: [a < 0 ? lerp(70, 34, smooth(-.3, -.03, a)) : lerp(122, 84, smooth(.1, .7, a)), 4, 12], armL: [0, 10, 14], head: [a < 0 ? 6 : -28, 0, 0], face: p === w.momo ? 'blase' : a < 0 ? 'go' : 'happy'});
        const q = w.ou(w.poeles[i]); w.placer(w.crepes[i], q[0], a < 0 ? q[1] + .16 : q[1] + 1 + (13 + i * 1.6) * a, q[2], 0, .84, a < 0 ? 0 : a * (12 + i));
      });
    }},
  {id: 'pile', d: 'depuis:7', ...CIEL, reglages: JOLI, cam: portrait(1700, 1420, {cy: 20}),
    jouer: (w, t) => { const n = Math.floor(2 + t * 3.4); enFaceLune(w, {sourire: 1, large: .26, rouge: 1, levres: .045, paupiere: 1, joues: .9, crepes: Math.min(6, n)}, 3 * Math.sin(t * 3)); w.crepes.slice(0, 4).forEach((c, i) => { const u = (t * 3.4 + i) % 4 / 4; if (u > .5 && n < 6) w.placer(c, C[0] - 90, C[1] + 290 + 900 * (1 - u), C[2] + 90, 0, 170, t * 6 + i, .3); }); }},
  {id: 'matin', d: 'enfin', lieu: 'rue', ambiance: 'matin', ombre: [[X, 2, 3], 11],
    cam: {fov: 42, keys: [{u: 0, pos: [X + 1.4, 4.9, 16], target: [X, 3.7, 3]}, {u: 1, pos: [X + 1, 4.8, 14.6], target: [X, 3.8, 3], ease: 'linear'}]},
    jouer: (w, t) => { w.rue.portes[3].ouvrir(1); const k = smooth(.1, .5, t) * smooth(1.25, .95, t); w.jouer(w.marc, {x: X, z: 3.4, armL: [lerp(0, 168, k), 18, 20], armR: [lerp(0, 168, k), 18, 20], lean: -6 * k, head: [-10 * k, 0, 0], face: t > 1.2 ? 'neutre' : k > .5 ? 'yell' : 'smile'}); }},
  {id: 'encore-la', d: 'enfin:3', lieu: 'rue', ambiance: 'matin', ombre: [[X, 5, 3], 16], reglages: {haut: '#4fa6ee', horizon: '#cfe8ff'},
    cam: {fov: 56, keys: [{u: 0, pos: [X, 3, 23], target: [X, 6, 0]}, {u: .45, pos: [X, 2.8, 22], target: [X, 12.8, 0], ease: 'easeInOutSine'}, {u: 1, pos: [X, 2.6, 21], target: [X, 13, 0], ease: 'linear'}]},
    jouer: (w, t) => { w.jouer(w.marc, {x: X - 1.8, z: 5, armL: [0, 6, 8], armR: [0, 6, 8], head: [-6, 0, 0], face: 'fige'}); w.jouer(w.momo, {x: X + 1.9, z: 5, yaw: 176, armL: [0, 7, 6], armR: [0, 7, 6]}); w.lune([X, 28, -15], 12.5, [X, 4, 24], {sourire: .55, large: .2, rouge: 1, levres: .05, paupiere: cil(t, .38, .7), regard: [.95, -.75], joues: 1, crepes: 6}, -5); }},
  {id: 'regard-singe', d: 'regard-singe', lieu: 'rue', ambiance: 'matin', ombre: [[X, 2, 3], 9],
    cam: {fov: 34, keys: [{u: 0, pos: [X - 1.2, 4.9, 12], target: [X - 1, 4.4, 4]}, {u: 1, pos: [X - 1.1, 4.9, 9.8], target: [X - 1, 4.6, 4], ease: 'linear'}]},
    jouer: (w, t) => w.jouer(w.marc, {x: X - 1.2, z: 4, armL: [0, 5, 8], armR: [0, 5, 8], head: [0, lerp(0, 34, smooth(.35, 1.05, t)), 0], twist: 12 * smooth(.6, 1.1, t), face: t > .3 ? 'coinDroit' : 'fige'})},
  {id: 'bisous', d: 'fin', lieu: 'rue', ambiance: 'matin', ombre: [[X, 2, 3], 9],
    cam: {fov: 36, keys: [{u: 0, pos: [X + 1.8, 5, 13.4], target: [X + 1.6, 4, 4]}, {u: 1, pos: [X + 1.7, 4.9, 10], target: [X + 1.6, 4.3, 4], ease: 'easeOutQuad'}]},
    jouer: (w, t) => { w.bisous(true); w.jouer(w.momo, {x: X + 1.6, z: 4, yaw: -4, armL: [0, 7, 6], armR: [0, 7, 6], head: [0, 0, 3 * Math.sin(t * 2)], face: t < 1 ? 'blase' : 'coin'}); w.coeurs.slice(0, 5).forEach((c, i) => { const u = (t * .6 + i / 5) % 1; w.placer(c, X + 1.6 + (i - 2) * .75, 5.9 + 2.2 * u, 3.4, .5 * Math.sin(t * 4 + i), .26 * Math.sin(Math.PI * u)); }); }},
  {id: 'clin-doeil', d: 'fin>0.35', ...CIEL, ambiance: 'matin', reglages: {haut: '#4fa6ee', horizon: '#cfe8ff', force: 1.15, remplissage: .85, de: [-.45, .5, .8]}, cam: portrait(1300, 1100, {ease: 'easeOutQuad'}),
    jouer: (w, t) => { const b = smooth(.1, .22, t) * smooth(.62, .45, t); enFaceLune(w, {sourire: lerp(.9, .1, b), large: lerp(.26, .1, b), rouge: 1, levres: lerp(.05, .06, b), paupiere: .25, clin: lerp(.25, 1, b), regard: [0, -.4], joues: 1, crepes: 6}, lerp(-4, 5, b)); }},
];
