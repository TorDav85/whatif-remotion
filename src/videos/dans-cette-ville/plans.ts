// Le découpage : chaque plan part d'un mot du récit (voir montage.ts pour l'écriture des repères).
// Lieux : « rue » et « chez » en unités de figurine ; « ville » en mètres avec M(). Le nord est vers −z, le pigeon regarde vers +z.
import type {Plan} from './film';
import {instant} from './film';
import {M, type Monde, type V3} from './monde';
import {POSES, clamp, easeOut, lerp, mix, smooth, wobble, type Pose} from '../../blocs/figurine/kit';
import type {Acteur} from '../../blocs/figurine/personnages';

const PORTE = {maire: -21.3, boulangere: -11.3, voisin: -1.3, marc: 8.7, dernier: 18.7};
/** clignement : regard fermé 0,1 s toutes les 2,6 s */
const cligne = (t: number, face: string, s = 0) => (t + s) % 2.6 < .1 ? 'neutreClin' : face;
/** bouche qui parle pendant qu'on cite une réplique */
const parle = (t: number, ouverte: string, fermee: string) => Math.floor(t * 9) % 2 ? ouverte : fermee;
const glisse = (t: number): Pose => { const s = Math.sin(t * 5.5); return {lean: 16, legL: [14 + 24 * s, 8, 26], legR: [14 - 24 * s, 8, 26], armL: [20 - 46 * s, 16, 30], armR: [20 + 46 * s, 16, 30], roll: 6 * s, head: [-14, 0, 0]}; };
const pas = (f: number) => (t: number) => Math.sin(t * f);
const secousse = (t: number, k = 1): V3 => [k * .12 * Math.sin(t * 47), k * .07 * Math.sin(t * 61), k * .1 * Math.sin(t * 53)];

/** « non » de la tête, tous ensemble */
const refus = (w: Monde, t: number) => [0, 1, 2, 4, 3].forEach((n, i) => {
  w.jouer(w.foule[n], {x: [-2.9, 0, 2.9, -1.5, 1.5][i], z: i < 3 ? 5 : 1.5, y: i < 3 ? 0 : .36, armL: [0, 5, 6], armR: [0, 5, 6], head: [4, 26 * Math.sin(t * 9), 0], face: cligne(t, 'neutre', i * .4)});
});
const agenouille = (k: number): Pose => mix({armR: [40, 4, 20], face: 'neutre'}, {legL: [80, 4, 96], legR: [18, 6, 74], lean: 44, armR: [74, -6, 4], armL: [12, 10, 40], head: [6, 0, 0], face: 'bas'}, smooth(0, 1, k));

const bord = (w: Monde, a: Acteur, x: number, z: number, p: Pose = {}) => w.jouer(a, {...p, x: x * 3, z: z * 3, y: (p.y ?? 0)});
/** foule paniquée au bout de la rue */
const panique = (w: Monde, t: number) => w.foule.forEach((h, i) => {
  const x = -34.5 + (i % 5) * 3 + (i % 3) * .4, z = 57 - Math.floor(i / 5) * 3.4 + (i % 2) * .8;
  bord(w, h, x, z, {yaw: 30 * Math.sin(i * 2.1), ...(i % 3 === 0 ? POSES.panic(t, i) : i % 3 === 1 ? POSES.yell(t, i) : POSES.balance(t, i))});
});
/** la tête du pigeon posée devant le bout de la rue */
const TETE: V3 = [-23, 40, 146];
const face = (w: Monde, o: Parameters<Monde['oiseau']>[0] = {}) => w.oiseau({tete: TETE, cap: 180, tangage: 12, paupiere: .12, ailes: 1, battement: 6, ...o});
/** tête penchée au ras du bord, pour les profils avec Marc */
const BAS: V3 = [-23, 33.5, 141];
const offrir = (w: Monde, p: Pose = {}) => { bord(w, w.marc, -23, 60.8, {armL: [104, -8, 14], armR: [104, -8, 14], head: [-14, 0, 0], face: 'worry', ...p}); w.placer(w.objets.baguette, -69, 4.5, 60.8 * 3 + .9, 0, 1.25, 1.25); };
const envol = (w: Monde, T: number, k = 1) => { const a = Math.max(0, T - instant('ailes')); w.nuages.position.y -= Math.min(a, 40) * 40 * k; };
const nuitVille = {lieu: 'ville', ambiance: 'nuit'} as const;

export const PLANS: Plan[] = [
  // ---------- la règle ----------
  {id: 'ouverture', d: 0, lieu: 'ville', ambiance: 'soir', ombre: [M(-30, 0, -60), 330],
    cam: {fov: 46, near: 10, keys: [{u: 0, pos: M(46, 104, 130), target: M(-58, 22, -110)}, {u: 1, pos: M(30, 82, 96), target: M(-62, 26, -120), ease: 'linear'}]},
    jouer: (w) => { w.oiseau(); w.pigeon.racine.visible = false; }},
  {id: 'refus', d: 'regle:3', lieu: 'rue', ambiance: 'soir', ombre: [[0, 2, 3], 13],
    cam: {fov: 44, file: true, keys: [{u: 0, pos: [0, 5.4, 23], target: [0, 3.1, 3]}, {u: 1, pos: [0, 5.2, 21], target: [0, 3.3, 3], ease: 'linear'}]},
    jouer: (w, t) => { w.objets.croutons.visible = true; refus(w, t); }},
  {id: 'crouton', d: 'regle:7', lieu: 'rue', ambiance: 'soir', ombre: [[-1.3, 1, 1], 6],
    cam: {fov: 34, keys: [{u: 0, pos: [-.2, 1.7, 6.2], target: [-1.3, .72, 1.1]}, {u: 1, pos: [-.7, 1.5, 4.6], target: [-1.3, .75, 1.1], ease: 'easeOutCubic'}]},
    jouer: (w, t) => { w.objets.croutons.visible = true; const c = w.objets.croutons.children[2]; c.scale.setScalar(1.25 + .25 * wobble(t, 18, 7)); }},
  {id: 'depose', d: 'soir', lieu: 'rue', ambiance: 'soir', ombre: [[-1.3, 2, 2], 11],
    cam: {fov: 44, keys: [{u: 0, pos: [-1.2, 4, 13], target: [-2.2, 2.7, 2]}, {u: 1, pos: [-1.2, 3, 11], target: [-2.2, 2, 2]}]},
    jouer: (w, t, k) => {
      const p = clamp(k * 1.5); w.jouer(w.foule[0], {...agenouille(p), x: -4, z: 3, yaw: 62});
      if (p < .92) w.tenir(w.foule[0], 'D', w.objets.crouton, [0, -.2, .2], [180, 0, 0], 1.25); else w.placer(w.objets.crouton, -1.5, .36, 1.7, 0, 1.25);
    }},
  {id: 'rangee', d: 'soir:5', lieu: 'rue', ambiance: 'soir', ombre: [[-3, 2, 2], 24],
    cam: {fov: 42, keys: [{u: 0, pos: [-20, 3.6, 9.5], target: [-14.4, 1.9, .6]}, {u: 1, pos: [-4, 3.6, 9.5], target: [1.8, 1.9, .6], ease: 'linear'}]},
    jouer: (w) => { w.objets.croutons.visible = true; }},
  {id: 'matin', d: 'matin', lieu: 'rue', ambiance: 'matin', ombre: [[-1.3, 2, 2], 11],
    cam: {fov: 40, keys: [{u: 0, pos: [2, 4.4, 13], target: [-1.2, 3, 1]}, {u: 1, pos: [1.4, 3.4, 9.6], target: [-1.2, 2.5, 1]}]},
    jouer: (w, t) => {
      w.rue.portes[2].ouvrir(easeOut(t / .35)); const c = w.objets.croutons; c.visible = true; c.children.forEach((o, i) => { o.visible = i !== 2; });
      w.jouer(w.foule[0], {x: -1.3, y: .36, z: lerp(-1.2, .5, easeOut(t / .5)), head: [lerp(0, 34, smooth(.4, .7, t)), 0, 0], face: t < .75 ? 'bas' : 'fige', ...(t > .75 ? {armL: [30, 34, 60], armR: [30, 34, 60]} as Pose : {})});
      if (t < .5) w.objets.croutons.children[2].visible = false;
    }},
  {id: 'maire', d: 'maire', lieu: 'rue', ambiance: 'soir', ombre: [[PORTE.maire, 2, 2], 11],
    cam: {fov: 42, file: true, keys: [{u: 0, pos: [PORTE.maire + 3, 5, 14.4], target: [PORTE.maire + 1.25, 3.7, 1]}, {u: 1, pos: [PORTE.maire + 2.4, 4.8, 13], target: [PORTE.maire + 1.25, 3.7, 1], ease: 'linear'}]},
    jouer: (w, t) => {
      w.placer(w.objets.crouton, PORTE.maire, .36, 1.6, 0, 1.25);
      w.jouer(w.maire, {x: PORTE.maire + 2.3, z: 3, yaw: -16, armR: [0, 3, 0], armL: [lerp(20, 118, easeOut(t / .25)), 26, 92], sq: 1 + .05 * wobble(t - .2, 20, 8), head: [4, 0, 0], face: cligne(t, 'dur', 1)});
    }},
  {id: 'boulangere', d: 'boulangere', lieu: 'rue', ambiance: 'soir', ombre: [[PORTE.boulangere, 2, 2], 11],
    cam: {fov: 42, file: true, keys: [{u: 0, pos: [PORTE.boulangere - .6, 5, 14.4], target: [PORTE.boulangere + 1.25, 3.7, 1]}, {u: 1, pos: [PORTE.boulangere - .2, 4.8, 13], target: [PORTE.boulangere + 1.25, 3.7, 1], ease: 'linear'}]},
    jouer: (w, t) => {
      w.placer(w.objets.crouton, PORTE.boulangere, .36, 1.6, 0, 1.25);
      w.jouer(w.boulangere, {x: PORTE.boulangere + 2.3, z: 3, yaw: -16, armR: [lerp(10, 44, easeOut(t / .3)), -22, 58], armL: [lerp(10, 44, easeOut(t / .3)), -22, 58], head: [lerp(0, 24, easeOut(t / .4)), 0, 0], face: 'neutreClin'});
    }},
  {id: 'pigeons', d: 'pigeons', lieu: 'rue', ambiance: 'soir', ombre: [[PORTE.voisin, 1, 4], 7],
    cam: {fov: 36, keys: [{u: 0, pos: [-.2, 1.9, 11.4], target: [-1.3, 1, 3.4]}, {u: 1, pos: [-.6, 1.5, 9.2], target: [-1.3, .95, 3.4], ease: 'linear'}]},
    jouer: (w, t) => {
      w.placer(w.objets.crouton, -1.3, .01, 3.2, .4, 1.4);
      w.pigeons.forEach((p, i) => {
        const a = i / 6 * Math.PI * 1.25 + 2.75, r = 1.75; p.racine.visible = true;
        const x = -1.3 + Math.cos(a) * r, z = 3.2 + Math.sin(a) * r * .8, vers = Math.atan2(-1.3 - x, 3.2 - z), choc = smooth(.85, 1, t);
        p.racine.position.set(x, 0, z); p.racine.rotation.y = lerp(vers, vers * .12, choc) + choc * (i - 2.5) * .06; p.corps.rotation.x = .1 * Math.sin(t * 6 + i);
        p.tete.rotation.set(lerp(.35, 0, choc), lerp(.35 * Math.sin(Math.floor(t * 5 + i) * 1.9), 0, choc), 0);
      });
    }},
  {id: 'pourquoi', d: 'pourquoi', lieu: 'rue', ambiance: 'soir', ombre: [[0, 2, 3], 15],
    cam: {fov: 44, keys: [{u: 0, pos: [-1, 5.4, 23], target: [0, 3.2, 3]}, {u: 1, pos: [1, 5.4, 22.4], target: [0, 3.2, 3]}]},
    jouer: (w, t) => [5, 6, 7, 2, 0].forEach((n, i) => {
      const k = easeOut((t - i * .07) / .22); w.jouer(w.foule[n], {...mix({face: 'neutre'}, {...POSES.shrug(), face: 'coin'}, k), x: [-3.1, 0, 3.1, -1.6, 1.6][i], z: i < 3 ? 5 : 1.4, y: i < 3 ? 0 : .36, sq: 1 + .06 * wobble(t - i * .07 - .1, 20, 7), face: k > .5 ? (i % 2 ? 'coin' : 'coinDroit') : 'neutre'});
    })},
  // ---------- Marc ----------
  {id: 'marc', d: 'marc', lieu: 'rue', ambiance: 'jour', ombre: [[PORTE.marc, 2, 2], 10],
    cam: {fov: 38, file: true, keys: [{u: 0, pos: [PORTE.marc + .6, 4.9, 15], target: [PORTE.marc + .3, 3.6, 2]}, {u: 1, pos: [PORTE.marc + .4, 4.8, 13], target: [PORTE.marc + .3, 3.8, 2], ease: 'linear'}]},
    jouer: (w, t) => w.jouer(w.marc, {x: PORTE.marc, z: 2.6, armR: [lerp(0, 150, easeOut(t / .22)), 18, 26 + 16 * Math.sin(t * 15)], armL: [0, 5, 6], head: [0, 0, -4], face: cligne(t, 'neutre', 2)})},
  {id: 'faim-marc', d: 'marc:3', lieu: 'chez', ambiance: 'interieur', ombre: [[6, 2, -8], 9],
    cam: {fov: 46, keys: [{u: 0, pos: [-5, 4.7, -6.6], target: [6, 3.3, -9.2]}, {u: 1, pos: [-3.4, 4.6, -7], target: [6, 3.4, -9.2], ease: 'linear'}]},
    jouer: (w, t) => {
      w.lampe(0, [1, 7, -7], 34, 40, '#ffd9a0'); w.jouer(w.marc, {x: 5.6, z: -9, yaw: -72, armR: [44, -14, 52], armL: [44, -14, 52], lean: 3, head: [16, 0, 0], face: cligne(t, 'bas', .8)});
      w.placer(w.objets.crouton, 3.65, 3.1, -8.35, -1.3, 1.5);
    }},
  {id: 'tentation', d: 'marc:6', lieu: 'chez', ambiance: 'interieur', ombre: [[6, 2, -8], 6],
    cam: {fov: 36, keys: [{u: 0, pos: [.6, 4.5, -8.6], target: [5, 4.2, -9]}, {u: 1, pos: [1.5, 4.5, -8.7], target: [5, 4.25, -9], ease: 'easeOutQuad'}]},
    jouer: (w, t) => {
      w.lampe(0, [0, 7, -7], 26, 40, '#ffd9a0'); w.jouer(w.marc, {x: 5.2, z: -9, yaw: -88, armR: [96, -14, 40], armL: [96, -14, 40], head: [4, 0, 0], face: 'fige'});
      w.placer(w.objets.crouton, 3.3, 3.35 + .05 * Math.sin(t * 5), -8.85, -1.3 + t * .5, 1.05);
    }},
  {id: 'croc', d: 'mange', lieu: 'chez', ambiance: 'interieur', ombre: [[6, 2, -8], 6],
    cam: {fov: 34, tremble: [[.62, 1.2, 1.1]], keys: [{u: 0, pos: [1, 4.8, -8.2], target: [5.2, 4.35, -9]}, {u: .34, pos: [2.2, 4.7, -8.6], target: [5.2, 4.4, -9], ease: 'easeInCubic'}, {u: 1, pos: [2, 4.7, -8.5], target: [5.2, 4.4, -9]}]},
    jouer: (w, t) => {
      const c = instant('mange:3') - instant('mange') + .2, a = t - c; w.lampe(0, [0, 7, -7], 26, 40, '#ffd9a0');
      const mache = a > .22; w.jouer(w.marc, {x: 5.2, z: -9, yaw: -84, armR: [mache ? 96 : 118, -22, mache ? 60 : 84], armL: [40, 6, 20], head: [mache ? 3 * Math.sin(a * 22) : lerp(-10, 6, smooth(-.12, 0, a)), 0, 0], sq: 1 + .05 * wobble(a, 26, 8), face: a < 0 ? 'croque' : mache ? (Math.floor(a * 7) % 2 ? 'mache' : 'happy') : 'croque'});
      w.placer(w.objets.crouton, lerp(3.6, 4.12, smooth(-.3, 0, a)), 3.95, -8.95, -1.4, a > 0 ? .7 : 1); if (a > .5) w.objets.crouton.visible = false;
      w.pluie.objet.position.set(4.1, 4.2, -8.9); w.pluie.objet.rotation.y = -1.5; w.pluie.jouer(a); w.miettesMarc(a > .1);
    }},
  // ---------- le singe ----------
  {id: 'minuit', d: 'minuit', lieu: 'chez', ambiance: 'interieur', ombre: [[0, 3, -8], 8],
    cam: {fov: 36, keys: [{u: 0, pos: [0, 5.6, -8], target: [0, 5.6, -17]}, {u: 1, pos: [0, 5.6, -10], target: [0, 5.6, -17], ease: 'linear'}]},
    jouer: (w, t) => { w.placer(w.objets.horloge, 0, 5.6, -14.4, 0, 1.15 + .06 * wobble(t, 24, 6)); w.lampe(0, [0, 6, -8], 16, 40); }},
  {id: 'toc', d: 'minuit:2', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.marc, 2, 2], 11],
    cam: {fov: 42, keys: [{u: 0, pos: [PORTE.marc + 5.4, 4.6, 12.6], target: [PORTE.marc + .5, 3.9, 1]}, {u: 1, pos: [PORTE.marc + 4.4, 4.5, 10.6], target: [PORTE.marc + .4, 3.8, 1], ease: 'linear'}]},
    jouer: (w, t) => {
      w.lampe(0, [PORTE.marc + 3.4, 7, 5], 16, 24); const a = t - (instant('minuit>0.12') - instant('minuit:2')), coup = a > 0 && a < .66 ? Math.abs(Math.sin(a * 14.3)) : 0;
      w.jouer(w.momo, {x: PORTE.marc - .2, y: .36, z: 1.75, yaw: 176, armR: [96 + 16 * coup, 4, 34 - 26 * coup], armL: [4, 6, 8]});
    }},
  {id: 'singe', d: 'singe', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.marc, 2, 2], 9], lune: [.25, .35, 1],
    cam: {fov: 44, file: true, keys: [{u: 0, pos: [PORTE.marc + .3, 4.9, -7.2], target: [PORTE.marc, 3.8, 2]}, {u: 1, pos: [PORTE.marc + .2, 4.8, -6.2], target: [PORTE.marc, 3.9, 2], ease: 'linear'}]},
    jouer: (w, t) => {
      w.rue.portes[3].ouvrir(easeOut(.35 + t / .3)); w.lampe(0, [PORTE.marc + .4, 5.6, -3.4], 12, 26, '#ffd9a0'); w.lampe(1, [PORTE.marc + 2, 6.8, 2.4], 18, 20);
      w.jouer(w.momo, {x: PORTE.marc, y: .36, z: 1.6, yaw: 180, armL: [0, 7, 6], armR: [0, 7, 6], sq: 1 + .06 * wobble(t - .1, 18, 7), face: cligne(t, 'blase', 1.6)});
    }},
  {id: 'rollers', d: 'singe:3', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.marc, 1, 2], 7],
    cam: {fov: 34, keys: [{u: 0, pos: [PORTE.marc + 5.4, 1.7, 10.6], target: [PORTE.marc, 1.1, 2.6]}, {u: .55, pos: [PORTE.marc + 5, 1.6, 9.6], target: [PORTE.marc, 1.1, 2.6], ease: 'easeOutCubic'}, {u: 1, pos: [PORTE.marc + 4.6, 5, 12.4], target: [PORTE.marc, 4.1, 2.6], ease: 'smooth'}]},
    jouer: (w, t) => { const s = Math.sin(t * 7); w.lampe(0, [PORTE.marc + 2.6, 6, 5], 16, 24); w.jouer(w.momo, {x: PORTE.marc + .25 * s, z: 2.7, yaw: 28, legL: [16 * s, 4, 6], legR: [-16 * s, 4, 6], armL: [0, 9, 10], armR: [0, 9, 10], face: 'blase'}); }},
  {id: 'liste', d: 'liste', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.marc, 3, 3], 9],
    cam: {fov: 40, keys: [{u: 0, pos: [PORTE.marc + 1.6, 4.4, 17.6], target: [PORTE.marc, 2.7, 4]}, {u: 1, pos: [PORTE.marc + 1, 4.3, 16.2], target: [PORTE.marc, 2.7, 4], ease: 'linear'}]},
    jouer: (w, t) => { // la feuille se déroule d'un coup
      w.lampe(0, [PORTE.marc + 2, 7, 9], 14, 24); const k = clamp(easeOut((t - .12) / .28) + .12 * wobble(t - .4, 20, 6), .02, 1.2), h = 2.66 * 1.08 * k;
      w.placer(w.objets.liste, PORTE.marc, 4.05 - h / 2, 4.75, 0, 1.08); w.objets.liste.scale.y = 1.08 * k;
      w.jouer(w.momo, {x: PORTE.marc, z: 3, armL: [80, -4, 4], armR: [80, -4, 4], head: [6, 0, 0], face: 'dur'});
    }},
  {id: 'cochee', d: 'cochee', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.marc, 4, 4], 7],
    cam: {fov: 34, keys: [{u: 0, pos: [PORTE.marc, 4.1, 15.2], target: [PORTE.marc, 3.35, 4]}, {u: 1, pos: [PORTE.marc, 3.9, 14.3], target: [PORTE.marc, 3.25, 4], ease: 'linear'}]},
    jouer: (w, t) => { w.lampe(0, [PORTE.marc + 1, 6.5, 9], 7, 24, '#ffe6c0'); w.placer(w.objets.liste, PORTE.marc, 4.3, 4, .06 * Math.sin(t * 2.4), 1.55, -.05, .02 * Math.sin(t * 3)); w.jouer(w.momo, {x: PORTE.marc + .1, z: 2.1, yaw: 0, armL: [78, 16, 12], armR: [78, 16, 12], face: 'dur'}); }},
  {id: 'sauf-moi', d: 'cochee:5', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.marc, 4, 4], 7],
    cam: {fov: 26, keys: [{u: 0, pos: [PORTE.marc, 3.3, 14.4], target: [PORTE.marc - .2, 3, 4]}, {u: 1, pos: [PORTE.marc - .2, 3, 12.6], target: [PORTE.marc - .35, 2.75, 4], ease: 'easeOutCubic'}]},
    jouer: (w) => { w.lampe(0, [PORTE.marc + 1, 5.5, 9], 7, 24, '#ffe6c0'); w.placer(w.objets.liste, PORTE.marc, 4.3, 4, 0, 1.55); }},
  {id: 'ou', d: 'ou', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.marc, 3, 3], 8],
    cam: {fov: 36, keys: [{u: 0, pos: [PORTE.marc - 1.6, 5, 10.2], target: [PORTE.marc + .1, 4.4, 3.4]}, {u: 1, pos: [PORTE.marc - 1.2, 4.9, 9.2], target: [PORTE.marc + .1, 4.4, 3.4], ease: 'linear'}]},
    jouer: (w, t) => { w.lampe(0, [PORTE.marc - 2, 7, 8], 16, 24, '#ffd9a0'); const p = t > instant('ou:3') - instant('ou'); w.jouer(w.momo, {x: PORTE.marc + .2, z: 3.4, yaw: -14, armR: [p ? 70 + 8 * Math.sin(t * 12) : 0, 2, 12], armL: [0, 7, 6], lean: p ? 8 : 0, head: [p ? 3 * Math.sin(t * 15) : 0, 0, 0], face: p ? parle(t, 'parleDur', 'dur') : 'dur'}); }},
  {id: 'quel', d: 'quel', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.marc, 3, 3], 8],
    cam: {fov: 26, keys: [{u: 0, pos: [PORTE.marc + .8, 5.3, 10.2], target: [PORTE.marc, 4.85, 1]}, {u: 1, pos: [PORTE.marc + .6, 5.3, 9.6], target: [PORTE.marc, 4.85, 1], ease: 'linear'}]},
    jouer: (w, t) => { w.rue.portes[3].ouvrir(1); w.lampe(0, [PORTE.marc + 2, 7, 6], 14, 24, '#ffd9a0'); w.miettesMarc(true); const p = t > instant('quel:2') - instant('quel'), fini = t > instant('quel>0') - instant('quel'); w.jouer(w.marc, {x: PORTE.marc, y: .36, z: 1.3, armL: [0, 5, 8], armR: [0, 5, 8], head: [0, fini ? -12 : 0, 3], face: fini ? 'coin' : p ? parle(t, 'parle', 'neutre') : 'neutre'}); }},
  {id: 'miettes', d: 'miettes', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.marc, 3, 3], 9],
    cam: {fov: 40, keys: [{u: 0, pos: [PORTE.marc + .8, 5.3, 9.6], target: [PORTE.marc, 4.8, 1]}, {u: .4, pos: [PORTE.marc + 1, 4.4, 12], target: [PORTE.marc, 3.6, 1], ease: 'easeOutCubic'}, {u: 1, pos: [PORTE.marc + .9, 4.3, 11.2], target: [PORTE.marc, 3.6, 1], ease: 'linear'}]},
    jouer: (w, t) => { w.rue.portes[3].ouvrir(1); w.lampe(0, [PORTE.marc + 2, 7, 6], 16, 24, '#ffd9a0'); w.miettesMarc(true); w.placer(w.objets.miettesSol, PORTE.marc, .36, 1.5); w.jouer(w.marc, {x: PORTE.marc, y: .36, z: 1.3, armL: [0, 5, 8], armR: [0, 5, 8], head: [0, -10, 3], face: t > .75 ? 'gene' : 'coin'}); }},
  // ---------- ça bouge ----------
  {id: 'sol', d: 'sol', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.marc, 2, 3], 12],
    cam: {fov: 46, tremble: [[.5, 3, .75]], keys: [{u: 0, pos: [PORTE.marc + .8, 5.2, 18], target: [PORTE.marc + .5, 3.8, 2]}, {u: 1, pos: [PORTE.marc + .8, 5, 17], target: [PORTE.marc + .5, 3.8, 2], ease: 'linear'}]},
    jouer: (w, t) => {
      const k = smooth(.45, .7, t), s = secousse(t, k); w.rue.portes[3].ouvrir(1 - .1 * k * Math.sin(t * 19)); w.lampe(0, [PORTE.marc + 1 + s[0] * 6, 7, 6], 18 * (1 - .5 * k * Math.max(0, Math.sin(t * 31))), 26, '#ffd9a0'); w.miettesMarc(true);
      w.jouer(w.marc, {...mix({armL: [0, 5, 8], armR: [0, 5, 8], face: 'neutre'}, {...POSES.balance(t), face: 'scared'}, k), x: PORTE.marc - 1.3 + s[0], y: .36 + Math.abs(s[1]), z: 1.4});
      w.jouer(w.momo, {...mix({armL: [0, 7, 6], armR: [0, 7, 6]}, {roll: 5 * Math.sin(t * 9), armL: [0, 24, 10], armR: [0, 24, 10]}, k), x: PORTE.marc + 1.7 + s[2] * 3, z: 3.4, yaw: -20, face: 'blase'});
    }},
  {id: 'seisme', d: 'seisme', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.marc, 3, 3], 8],
    cam: {fov: 40, tremble: [[0, 3, .28]], keys: [{u: 0, pos: [PORTE.marc + 3, 5, 9.6], target: [PORTE.marc - .7, 4.3, 1.6]}, {u: 1, pos: [PORTE.marc + 2.4, 4.9, 8.2], target: [PORTE.marc - .7, 4.4, 1.6], ease: 'linear'}]},
    jouer: (w, t) => { w.rue.portes[3].ouvrir(1); w.miettesMarc(true); w.lampe(0, [PORTE.marc + 2, 7, 7], 16, 24, '#ffd9a0'); const s = secousse(t, .5), p = t > instant('seisme:2') - instant('seisme'); w.jouer(w.marc, {...POSES.panic(t * .6), x: PORTE.marc - .7 + s[0], y: .36, z: 1.4, yaw: 22, face: p ? parle(t, 'yell', 'worry') : 'scared'}); }},
  {id: 'non', d: 'faim', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.marc, 3, 3], 8],
    cam: {fov: 34, tremble: [[0, 3, .14]], keys: [{u: 0, pos: [PORTE.marc - 1, 5, 9.4], target: [PORTE.marc + .1, 4.6, 3]}, {u: .5, pos: [PORTE.marc - .8, 5, 8.6], target: [PORTE.marc + .1, 4.6, 3], ease: 'linear'}, {u: 1, pos: [PORTE.marc - .4, 4.9, 7.6], target: [PORTE.marc + .1, 4.7, 3], ease: 'easeOutCubic'}]},
    jouer: (w, t) => { w.lampe(0, [PORTE.marc - 2, 7, 8], 15, 24, '#ffd9a0'); const n = t - (instant('faim:3') - instant('faim')), f = t - (instant('faim:4') - instant('faim')); w.jouer(w.momo, {x: PORTE.marc + .2, z: 3, yaw: -8, head: [f > .1 ? 14 : 0, n > 0 && n < .4 ? 20 * Math.sin(n * 16) : 0, 0], armL: [0, 7, 6], armR: [0, 7, 6], face: f > .5 ? 'bas' : f > 0 || (n > 0 && n < .25) ? parle(t, 'parleDur', 'blase') : 'blase'}); }},
  {id: 'route', d: 'bout', ...nuitVille, ombre: [M(-29, 0, 14), 60], lune: [-.4, .5, -1],
    cam: {fov: 52, tremble: [[0, 4, .12]], keys: [{u: 0, pos: M(-28.6, 1.9, 9.4), target: M(-29, 1.35, 1)}, {u: 1, pos: M(-28.6, 1.9, 32.4), target: M(-29, 1.35, 24), ease: 'linear'}]},
    jouer: (w, t, k) => { w.oiseau(); w.pigeon.racine.visible = false; const z = lerp(2, 25, k) * 3; w.lampe(0, [-84, 8, z + 11], 22, 40, '#ffd9a0'); w.jouer(w.momo, {...glisse(t), x: -85.4, z, face: 'blase'}); w.jouer(w.marc, {...POSES.run(t * 15), x: -88.6, z: z - 4.6, face: 'worry'}); w.miettesMarc(true); }},
  {id: 'fin-de-ville', d: 'bout:8', ...nuitVille, ombre: [M(-26, 0, 54), 50], lune: [-.12, .3, 1],
    cam: {fov: 46, keys: [{u: 0, pos: M(-27, 2.4, 43), target: M(-26, 2, 60)}, {u: 1, pos: M(-26.6, 2.2, 46), target: M(-25.8, 1.9, 60), ease: 'linear'}]},
    jouer: (w, t) => { w.oiseau(); w.pigeon.racine.visible = false; w.lampe(0, M(-26, 3.4, 54), 34, 40, '#ffd9a0'); bord(w, w.marc, -25.8, 57.6, {...POSES.stand(t), head: [0, -10, 0]}); bord(w, w.momo, -23.6, 57.4, {...POSES.stand(t, 2)}); }},
  {id: 'bas', d: 'bas', ...nuitVille, ombre: [M(-26, 0, 58), 40], lune: [-.4, .5, -1],
    cam: {fov: 44, keys: [{u: 0, pos: M(-24, .2, 68.4), target: M(-24.6, 1.1, 61)}, {u: 1, pos: M(-24.2, .3, 67.4), target: M(-24.6, 1.1, 61), ease: 'linear'}]},
    jouer: (w, t) => { w.oiseau(); w.lampe(0, M(-24, 3, 65), 22, 40, '#cfd8ff'); const k = easeOut(t / .45); bord(w, w.marc, -25.4, 61.4, {lean: 34 * k, head: [18 * k, 0, 0], armL: [-20 * k, 40 * k, 10], armR: [-20 * k, 40 * k, 10], face: t > .8 ? 'shock' : 'bas'}); bord(w, w.momo, -23.6, 61.3, {armL: [0, 7, 6], armR: [0, 7, 6], face: 'blase'}); }},
  {id: 'plumes', d: 'plumes', ...nuitVille, ombre: [M(-24, -40, 90), 210], reglages: {remplissage: 1.25, force: 2.2, de: [-.9, .55, -.2]},
    cam: {fov: 62, keys: [{u: 0, pos: M(-25, 7, 61), target: M(-24, -30, 82)}, {u: 1, pos: M(-25, 1, 67), target: M(-24, -40, 96), ease: 'easeInOutSine'}]},
    jouer: (w, t) => w.oiseau({tete: [-23, 78 + Math.sin(t * 2) * 1.5, 262]})},
  {id: 'recul', d: 'pose', ...nuitVille, ombre: [M(-23, -20, 0), 900], lune: [-.7, .28, -1], reglages: {remplissage: 1.5, force: 2.3, densite: .00004},
    cam: {fov: 48, near: 3, keys: [{u: 0, pos: M(-10, 6, 84), target: M(-26, 0, 56)}, {u: 1, pos: M(640, 235, 760), target: M(-34, -30, 80), ease: 'smooth'}]},
    jouer: (w) => w.oiseau({tete: [-23, 92, 214], tangage: 4, paupiere: .4})},
  {id: 'geant', d: 'geant', ...nuitVille, ombre: [M(-23, 0, 60), 700], lune: [.35, .42, -1], reglages: {remplissage: 1.5, force: 2.3, densite: .00004, de: [.4, .6, .8]},
    cam: {fov: 52, near: 10, keys: [{u: 0, pos: M(170, 26, 560), target: M(-23, 52, 190)}, {u: 1, pos: M(120, 40, 500), target: M(-23, 56, 190), ease: 'linear'}]},
    jouer: (w, t) => w.oiseau({tete: [-23, 92, 214], cap: 14 * Math.sin(t * 1.2), tangage: 2, paupiere: t > .55 && t < .68 ? 1 : .2})},
  {id: 'repas', d: 'envoler', ...nuitVille, ombre: [M(-23, 0, 64), 60], lune: [-.7, .5, -1], reglages: {remplissage: 1.45, force: 2.1, de: [-.3, .6, -.8]},
    cam: {fov: 60, keys: [{u: 0, pos: M(-25.6, 1.4, 50), target: M(-23.4, 6.6, 66)}, {u: 1, pos: M(-25, 1.4, 51), target: M(-23.4, 7, 66), ease: 'linear'}]},
    jouer: (w, t) => {
      face(w, {bec: .8 + .2 * Math.sin(t * 8), paupiere: .5, ailes: 0}); w.lampe(0, M(-24, 3.4, 53), 20, 34, '#ffd9a0');
      bord(w, w.momo, -23.3, 57, {armL: [150 + 24 * Math.sin(t * 9), 14, 8], armR: [150 + 24 * Math.sin(t * 9), 14, 8]});
      w.objets.tas.visible = true; w.objets.tas.children.forEach((c, i) => { const u = (t * .95 + i / 40) % 1; c.position.set((-23.2 + (i % 7 - 3) * .32 * (1.4 - u)) * 3, (2.4 + 19 * u - 12 * u * u) * 3, lerp(57.4, 72, u) * 3); c.rotation.set(t * 6 + i, i, t * 4); c.scale.setScalar(1.25); });
    }},
  {id: 'dort', d: 'envoler:5', ...nuitVille, ombre: [M(-23, 0, 60), 600], lune: [-.2, .3, -1], reglages: {remplissage: 1.45, force: 2.2, densite: .00005, de: [.5, .6, .7]},
    cam: {fov: 46, near: 10, keys: [{u: 0, pos: M(-300, 120, 520), target: M(-14, 30, 140)}, {u: 1, pos: M(-270, 112, 490), target: M(-14, 32, 140), ease: 'linear'}]},
    jouer: (w, t) => w.oiseau({tete: [-23, 76 + 2 * Math.sin(t * 2), 206], cap: -28, tangage: 16, paupiere: lerp(.5, 1, smooth(.1, .7, t))})},
  // ---------- l'envol ----------
  {id: 'oeil', d: 'sauf', ...nuitVille, ombre: [M(0, 60, 230), 130], reglages: {remplissage: 1.3, force: 2.1, de: [.7, .5, .8]},
    cam: {fov: 38, near: 2, keys: [{u: 0, pos: M(96, 96, 292), target: M(3, 87, 236)}, {u: 1, pos: M(76, 94, 280), target: M(3, 87, 236), ease: 'easeOutQuad'}]},
    jouer: (w, t) => w.oiseau({tete: [-23, 78, 210], cap: 0, tangage: 0, paupiere: t < .42 ? 1 : lerp(1, -.05, easeOut((t - .42) / .1))})},
  {id: 'ailes', d: 'ailes', ...nuitVille, ombre: [M(-23, 0, 0), 1500], lune: [.1, .33, -1], reglages: {remplissage: 1.6, force: 2.5, densite: .00003, de: [.3, .7, .8]},
    cam: {fov: 58, near: 30, tremble: [[.9, 1.5, .5]], keys: [{u: 0, pos: M(110, 420, 1080), target: M(-23, 60, 60)}, {u: 1, pos: M(70, 640, 1210), target: M(-23, 30, 20), ease: 'easeOutQuad'}]},
    jouer: (w, t, k, T) => { const o = easeOut(t / 1.05); w.oiseau({tete: [-23, 96, 216], tangage: -4, paupiere: 0, bec: .4 * o, ailes: o, battement: t < 1.1 ? 64 * smooth(.1, 1, t) : 64 - 84 * smooth(1.1, 1.5, t) + 70 * smooth(1.55, 2.1, t)}); envol(w, T, .4); }},
  {id: 'crie', d: 'crie', ...nuitVille, ombre: [M(-28, 0, 54), 42], lune: [-.5, .5, -1], reglages: {remplissage: 1.2},
    cam: {fov: 54, roll: 9, tremble: [[0, 3, .8]], keys: [{u: 0, pos: M(-27.6, 3.2, 67.5), target: M(-28.4, .9, 54)}, {u: 1, pos: M(-28.4, 3, 65.6), target: M(-28.4, 1, 54), ease: 'linear'}]},
    jouer: (w, t) => { w.oiseau(); w.objets.panneau.visible = false; w.lampe(0, M(-28, 4, 62), 70, 46, '#ffd9a0'); panique(w, t); }},
  {id: 'brioche', d: 'brioche', ...nuitVille, ombre: [M(-23, 0, 66), 60], lune: [-1, .5, -.6], reglages: {remplissage: 1.4, force: 2.1, de: [-.4, .6, -.8]},
    cam: {fov: 60, tremble: [[0, 4, .2]], keys: [{u: 0, pos: M(-26.4, 1.5, 52.2), target: M(-23.6, 6, 66)}, {u: 1, pos: M(-26, 1.5, 53), target: M(-23.6, 6, 66), ease: 'linear'}]},
    jouer: (w, t, k, T) => {
      const l = instant('brioche:3') - instant('brioche'), a = t - l, u = clamp(a / 1.05), rate = t - (instant('brioche:6') - instant('brioche') - .08); envol(w, T);
      face(w, {bec: a > -.1 && a < .8 ? .8 : .08, roulis: 9 * smooth(.45, .8, a) * smooth(1.6, 1.2, a), tete: [TETE[0], TETE[1] + 1.2 * Math.sin(T * 5), TETE[2]]}); w.lampe(0, M(-25, 3.4, 54), 24, 34, '#ffd9a0');
      bord(w, w.maire, -23.9, 59.4, {yaw: lerp(0, 190, easeOut(rate / .22)), armR: [rate > 0 ? 40 : a < 0 ? lerp(20, -70, smooth(-.5, -.12, a)) : lerp(170, 60, easeOut(a / .3)), rate > 0 ? 40 : 10, rate > 0 ? 60 : a < 0 ? 40 : 6], armL: rate > 0 ? [40, 40, 60] : [0, 8, 8], lean: rate > 0 ? 0 : a < 0 ? -10 : 16, face: 'awkward'});
      if (a < 0) w.tenir(w.maire, 'D', w.objets.brioche, [0, -.3, .1], [180, 0, 0], 1.7); else w.placer(w.objets.brioche, lerp(-23.6, -19.4, u) * 3, (2.2 + 11 * u - 17 * u * u) * 3, lerp(60.8, 71, u) * 3, t * 5, 2, t * 6);
    }},
  {id: 'croissant', d: 'croissant', ...nuitVille, ombre: [M(-23, 0, 66), 60], lune: [.8, .5, -.6], reglages: {remplissage: 1.4, force: 2.1, de: [.4, .6, -.8]},
    cam: {fov: 60, tremble: [[0, 4, .2]], keys: [{u: 0, pos: M(-23.2, 1.2, 52.6), target: M(-23.6, 6, 66)}, {u: 1, pos: M(-23.4, 1.2, 53.4), target: M(-23.6, 6, 66), ease: 'linear'}]},
    jouer: (w, t, k, T) => {
      const l = instant('croissant:3') - instant('croissant') - .05, a = t - l, u = clamp(a / .62), ferme = a > .62; envol(w, T); face(w, {bec: ferme ? .05 + .22 * Math.abs(Math.sin(t * 12)) : a > -.2 ? .9 : .1, tete: [TETE[0], TETE[1] + 1.2 * Math.sin(T * 5), TETE[2]]}); w.lampe(0, M(-25, 3.4, 55), 24, 34, '#ffd9a0');
      bord(w, w.boulangere, -24.5, 59.4, {armR: [a < 0 ? lerp(20, -70, smooth(-.5, -.12, a)) : lerp(170, 60, easeOut(a / .3)), 10, a < 0 ? 40 : 6], lean: a < 0 ? -10 : 14, face: 'go'});
      if (a < 0) w.tenir(w.boulangere, 'D', w.objets.croissant, [0, -.3, .1], [0, 0, 0], 1.7); else { w.placer(w.objets.croissant, lerp(-24.2, -23, u) * 3, lerp(2.4, 9, u) * 3 + 7 * Math.sin(u * 3.14), lerp(60.8, 74, u) * 3, t * 4, 2, t * 7); w.objets.croissant.visible = !ferme; }
    }},
  {id: 'recrache', d: 'croissant:6', ...nuitVille, ombre: [M(-23, 0, 68), 70], lune: [-.5, .4, -1], reglages: {remplissage: 1.4, force: 2.1, de: [-.3, .6, -.8]},
    cam: {fov: 56, near: 1, tremble: [[.3, .8, 1.1]], keys: [{u: 0, pos: M(-22.6, 3.4, 53), target: M(-23, 11, 72)}, {u: 1, pos: M(-22.6, 3, 52), target: M(-23, 10, 72), ease: 'linear'}]},
    jouer: (w, t, k, T) => {
      const a = t - .3, u = clamp(a / .5); envol(w, T); w.lampe(0, M(-23, 5, 61), 90, 60, '#ffdcb0'); face(w, {bec: a > 0 ? 1 - .9 * smooth(.45, .8, a) : .1, tangage: 12 - 12 * wobble(a, 9, 4) + (a < 0 ? -8 * smooth(-.3, 0, a) : 0), paupiere: a > .5 ? .5 : .1});
      w.placer(w.objets.croissant, lerp(-23, -22.4, u) * 3, lerp(10, 3.5, u) * 3, lerp(72, 53.6, u) * 3, t * 9, 3, t * 11); w.objets.croissant.visible = a > 0 && a < .5;
    }},
  // ---------- la baguette ----------
  {id: 'baguette', d: 'baguette', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.marc, 3, 2], 11], reglages: {de: [.5, .7, .8]},
    cam: {fov: 48, keys: [{u: 0, pos: [PORTE.marc + 1.8, 1.7, 12.6], target: [PORTE.marc, 4.4, 2]}, {u: 1, pos: [PORTE.marc + 1.4, 1.4, 11.4], target: [PORTE.marc, 4.8, 2], ease: 'linear'}]},
    jouer: (w, t) => {
      const k = easeOut((t - .3) / .35); w.rue.portes[3].ouvrir(1); w.lampe(0, [PORTE.marc, 6, -2.5], 14, 26, '#ffd48a'); w.lampe(1, [PORTE.marc + 1, 8.4, 5], 16 * k, 24, '#ffe2a0'); w.miettesMarc(true);
      w.jouer(w.marc, {x: PORTE.marc, y: .36, z: 1.4, armR: [lerp(10, 176, k), 6, 2], armL: [0, 8, 10], lean: -4, head: [-10 * k, 0, 0], sq: 1 + .05 * wobble(t - .6, 20, 7), face: 'dur'}); w.tenir(w.marc, 'D', w.objets.baguette, [0, .7, .1], [180, 0, 0], 1.25);
    }},
  {id: 'toute-baguette', d: 'baguette:5', lieu: 'rue', ambiance: 'nuit', ombre: [[PORTE.marc, 3, 2], 9], reglages: {de: [.5, .7, .8]},
    cam: {fov: 34, keys: [{u: 0, pos: [PORTE.marc + 1, 5, 11.4], target: [PORTE.marc, 4.5, 1.4]}, {u: 1, pos: [PORTE.marc + .6, 5, 9.8], target: [PORTE.marc, 4.6, 1.4], ease: 'linear'}]},
    jouer: (w, t) => { w.rue.portes[3].ouvrir(1); w.lampe(0, [PORTE.marc + 2, 7, 7], 16, 24, '#ffe2b0'); w.miettesMarc(true); w.jouer(w.marc, {x: PORTE.marc, y: .36, z: 1.4, armR: [48, -18, 66], armL: [60, -20, 58], head: [2, 0, 0], face: cligne(t, 'dur', 1.2)}); w.placer(w.objets.baguette, PORTE.marc + 1.1, 2.3, 3.05, 0, 1.25, 0, .62); }},
  {id: 'course', d: 'bec', ...nuitVille, ombre: [M(-28, 0, 44), 60], lune: [-.7, .5, -1], reglages: {remplissage: 1.4, force: 2.1, de: [-.3, .6, -.8]},
    cam: {fov: 58, tremble: [[0, 4, .5]], keys: [{u: 0, pos: M(-29, 1.5, 27), target: M(-26, 8.6, 58)}, {u: 1, pos: M(-26, 1.6, 50), target: M(-23.4, 9.6, 80), ease: 'linear'}]},
    jouer: (w, t, k, T) => { envol(w, T); face(w, {bec: .1 + .1 * Math.sin(t * 6), battement: 20 * Math.sin(T * 4)}); const z = lerp(33, 56, k) * 3; w.lampe(0, [lerp(-85, -73, k), 9, z - 7], 22, 40, '#ffd9a0'); w.jouer(w.marc, {...POSES.run(t * 17), x: lerp(-87, -75, k), z, yaw: 8}); w.tenir(w.marc, 'D', w.objets.baguette, [0, .5, .3], [100, 0, 0], 1.2); }},
  {id: 'pardon', d: 'pardon', ...nuitVille, ombre: [M(-23, 0, 66), 60], lune: [-1, .5, -.2], reglages: {remplissage: 1.4, force: 2.1, de: [.7, .6, .2]},
    cam: {fov: 48, near: 1, keys: [{u: 0, pos: M(-1.5, 3, 66), target: M(-23, 5.2, 63.9)}, {u: 1, pos: M(-3.5, 2.8, 65.6), target: M(-23, 4.9, 63.5), ease: 'linear'}]},
    jouer: (w, t, k, T) => { envol(w, T); face(w, {tete: BAS, bec: .05}); offrir(w); }},
  {id: 'aveu', d: 'pardon:3', ...nuitVille, ombre: [M(-23, 0, 62), 24], lune: [-.4, .5, -1], reglages: {remplissage: 1.2, force: 1.9, de: [.5, .6, .8]},
    cam: {fov: 32, keys: [{u: 0, pos: M(-21.6, 1.9, 65.6), target: M(-23, 1.35, 61)}, {u: 1, pos: M(-21.8, 1.8, 65.1), target: M(-23, 1.35, 61), ease: 'linear'}]},
    jouer: (w, t) => { w.oiseau(); w.pigeon.racine.visible = false; w.miettesMarc(true); w.lampe(0, M(-21, 3, 64.6), 15, 30, '#ffe2b0'); const fini = t > instant('pardon>0') - instant('pardon:3'); bord(w, w.marc, -23, 61, {armL: [78, -8, 14], armR: [78, -8, 14], head: [fini ? 10 : -6, 0, 5], face: fini ? 'larme' : parle(t, 'parle', 'worry')}); w.placer(w.objets.baguette, -66.9, 2.75, 61 * 3 + 2.5, 0, 1.25, 0, 1.57); }},
  {id: 'regard', d: 'regarde', ...nuitVille, ombre: [M(-40, 40, 130), 130], reglages: {remplissage: 1.4, force: 2.1, de: [-.7, .5, -.6]},
    cam: {fov: 40, near: 2, keys: [{u: 0, pos: M(-112, 44, 62), target: M(-48, 44, 122)}, {u: 1, pos: M(-100, 44, 72), target: M(-48, 44, 122), ease: 'linear'}]},
    jouer: (w, t, k, T) => { envol(w, T); face(w, {bec: 0, paupiere: t > .5 && t < .62 ? 1 : .22, roulis: 5 * smooth(.2, .8, t)}); }},
  {id: 'longtemps', d: 'regarde:3', ...nuitVille, ombre: [M(-23, 6, 80), 90], lune: [-.7, .5, -1], reglages: {remplissage: 1.45, force: 2.1, de: [-.3, .6, -.8]},
    cam: {fov: 62, keys: [{u: 0, pos: M(-25.4, 1.4, 44), target: M(-23, 13, 80)}, {u: 1, pos: M(-25, 1.4, 46), target: M(-23, 13, 80), ease: 'linear'}]},
    jouer: (w, t, k, T) => { envol(w, T); face(w, {bec: 0, paupiere: t > .75 && t < .87 ? 1 : .15, roulis: 6 * smooth(.3, 1.2, t)}); w.lampe(0, M(-24, 3.4, 55), 24, 34, '#ffd9a0'); offrir(w); }},
  {id: 'mange-tout', d: 'toute', ...nuitVille, ombre: [M(-23, 0, 66), 60], lune: [-1, .5, -.2], reglages: {remplissage: 1.4, force: 2.1, de: [.7, .6, .2]},
    cam: {fov: 48, near: 1, tremble: [[.72, 1.1, .8]], keys: [{u: 0, pos: M(-3.5, 2.8, 65.6), target: M(-23, 4.9, 63.5)}, {u: 1, pos: M(-5.5, 2.6, 65), target: M(-23, 4.5, 62.8), ease: 'linear'}]},
    jouer: (w, t, k, T) => {
      envol(w, T, .8); const pris = smooth(.1, .62, t), croque = t > .72; face(w, {tete: [BAS[0], BAS[1] - 1.6 * pris, BAS[2] - 1.6 * pris], bec: croque ? .08 + .3 * Math.abs(Math.sin(t * 12)) : .7 * smooth(0, .3, t), paupiere: croque ? .9 : .2});
      if (croque) bord(w, w.marc, -23, 60.6, {armL: [112, -8, 10], armR: [112, -8, 10], lean: -8, head: [-16, 0, 0], face: 'shock'}); else offrir(w);
      w.pluie.objet.position.set(-68, 9.5, 63.6 * 3); w.pluie.objet.scale.setScalar(2.6); w.pluie.jouer((t - .72) * .9);
    }},
  {id: 'reste', d: 'sauf-crouton', ...nuitVille, ombre: [M(-23, 5, 68), 40], lune: [-.8, .5, -1], reglages: {remplissage: 1.4, force: 2.1, de: [-.3, .6, -.8]},
    cam: {fov: 40, near: 1, keys: [{u: 0, pos: M(-22.4, 5, 56), target: M(-23, 6.8, 68)}, {u: 1, pos: M(-22.6, 5.4, 59.5), target: M(-23, 6.1, 68), ease: 'easeOutQuad'}]},
    jouer: (w, t, k, T) => { envol(w, T, .8); w.lampe(0, M(-22, 5, 61), 60, 50, '#ffdcb0'); face(w, {bec: .04, paupiere: .3}); w.placer(w.objets.crouton, -69, 5.9 * 3 + .4 * Math.sin(t * 5), 67 * 3, .25 * Math.sin(t * 3) + Math.PI, 2.6 + .5 * wobble(t - .1, 16, 6)); }},
  {id: 'cadeau', d: 'laisse', ...nuitVille, ombre: [M(-23, 0, 62), 30], lune: [-.4, .5, -1], reglages: {remplissage: 1.25, force: 1.9, de: [.5, .6, .8]},
    cam: {fov: 38, keys: [{u: 0, pos: M(-21.6, 2.1, 66), target: M(-23, 1.2, 61)}, {u: 1, pos: M(-22, 1.9, 64.9), target: M(-23, 1.15, 61), ease: 'linear'}]},
    jouer: (w, t) => {
      w.oiseau(); w.pigeon.racine.visible = false; w.lampe(0, M(-21, 3, 65), 15, 30, '#ffe2b0'); const a = t - .5, y = a < 0 ? lerp(12, 2.85, clamp((t / .5) ** 2)) : 2.85 + .25 * Math.abs(wobble(a, 14, 6));
      bord(w, w.marc, -23, 61, {armL: [56, -18, 34], armR: [56, -18, 34], head: [a < 0 ? -16 : 16, 0, 0], sq: 1 + .06 * wobble(a, 20, 8), face: a < 0 ? 'shock' : a > .5 ? 'happy' : 'larme'}); w.placer(w.objets.crouton, -69, y, 61 * 3 + 1.9, a < 0 ? t * 6 : 0, 1.3);
    }},
  // ---------- la chute ----------
  {id: 'depuis', d: 'depuis', lieu: 'ville', ambiance: 'matin', ombre: [M(-23, 0, 20), 800], reglages: {densite: .00004, haut: '#4fa6ee', horizon: '#cfe8ff', brume: '#ffe9d2'},
    cam: {fov: 46, near: 10, keys: [{u: 0, pos: M(400, 190, 660), target: M(-20, 10, 100)}, {u: 1, pos: M(350, 170, 630), target: M(-20, 12, 100), ease: 'linear'}]},
    jouer: (w, t) => w.oiseau({tete: [-23, 74 + 2 * Math.sin(t * 2), 206], cap: 22, tangage: 16, paupiere: 1})},
  {id: 'enfin', d: 'enfin', lieu: 'rue', ambiance: 'matin', ombre: [[PORTE.marc, 2, 3], 11],
    cam: {fov: 44, tremble: [[.72, 4, .55]], keys: [{u: 0, pos: [PORTE.marc + .3, 5, 22.4], target: [PORTE.marc + .3, 2.7, 2.6]}, {u: 1, pos: [PORTE.marc + .3, 4.9, 21], target: [PORTE.marc + .3, 2.7, 2.6], ease: 'linear'}]},
    jouer: (w, t) => {
      const k = smooth(.7, .85, t), s = secousse(t, k); w.placer(w.objets.crouton, PORTE.marc + .1, .36 + Math.abs(s[1]), 1.7, 0, 1.4); w.rue.portes[3].ouvrir(1);
      w.jouer(w.marc, {...mix({...POSES.stand(t), face: 'smile'}, {...POSES.balance(t), face: 'fige'}, k), x: PORTE.marc - 2 + s[0], z: 4 + s[2], face: k > .5 ? 'fige' : 'smile'});
      w.jouer(w.momo, {x: PORTE.marc + 2.5 + s[2], z: 4, yaw: 140, armL: [0, 7, 6], armR: [0, 7, 6]});
    }},
  {id: 'regard-singe', d: 'regard-singe', lieu: 'rue', ambiance: 'matin', ombre: [[PORTE.marc, 2, 3], 9],
    cam: {fov: 34, tremble: [[0, 4, .16]], keys: [{u: 0, pos: [PORTE.marc - 1.2, 4.9, 11.4], target: [PORTE.marc - 1, 4.4, 4]}, {u: 1, pos: [PORTE.marc - 1.1, 4.9, 9.4], target: [PORTE.marc - 1, 4.6, 4], ease: 'linear'}]},
    jouer: (w, t) => w.jouer(w.marc, {x: PORTE.marc - 1.2, z: 4, armL: [0, 5, 8], armR: [0, 5, 8], head: [0, lerp(0, 34, smooth(.35, 1.05, t)), 0], twist: 12 * smooth(.6, 1.1, t), face: t > .3 ? 'coinDroit' : 'fige'})},
  {id: 'miettes-singe', d: 'fin', lieu: 'rue', ambiance: 'matin', ombre: [[PORTE.marc, 2, 3], 9],
    cam: {fov: 36, tremble: [[0, 4, .14]], keys: [{u: 0, pos: [PORTE.marc + 1.8, 5, 12.4], target: [PORTE.marc + 1.6, 4, 4]}, {u: 1, pos: [PORTE.marc + 1.7, 4.9, 9.6], target: [PORTE.marc + 1.6, 4.3, 4], ease: 'easeOutQuad'}]},
    jouer: (w, t) => { w.miettesMomo(true); w.placer(w.objets.miettesSol, PORTE.marc + 1.6, .01, 4.4); w.jouer(w.momo, {x: PORTE.marc + 1.6, z: 4, yaw: -6, armL: [0, 7, 6], armR: [0, 7, 6], head: [2 * pas(20)(t), 0, 0], face: t < .9 ? (Math.floor(t * 7) % 2 ? 'mache' : 'happy') : 'coin'}); }},
  {id: 'dernier-oeil', d: 'fin>0.35', lieu: 'ville', ambiance: 'matin', ombre: [M(0, 60, 230), 130], reglages: {de: [.7, .5, .8]},
    cam: {fov: 38, near: 2, tremble: [[.22, .9, .6]], keys: [{u: 0, pos: M(84, 95, 286), target: M(3, 87, 236)}, {u: 1, pos: M(58, 92, 268), target: M(3, 87, 236), ease: 'easeInQuad'}]},
    jouer: (w, t) => w.oiseau({tete: [-23, 78, 210], cap: 0, tangage: 0, paupiere: t < .22 ? 1 : lerp(1, -.05, easeOut((t - .22) / .08))})},
];
