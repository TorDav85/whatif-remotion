// Lecture d'un découpage « blocs » : caméra, lumière et jeu de chaque plan, calés sur les mots de la voix.
import type * as THREE from 'three';
import {evalCamera, type Shake} from './moteur/camera/eval';
import {programs} from './moteur/Engine';
import type {Ambiance, NomAmbiance} from './decors/ambiance';
import {lireRepere, type Mots, type Repere} from './montage';

export type V3 = [number, number, number];
export const IPS = 30;
export type Cle = {u: number; pos: V3; target: V3; ease?: string};
export type Plan<W, L extends string> = {
  id: string;
  /** début : repère dans la voix, ou secondes */ d: Repere | number;
  lieu: L; ambiance: NomAmbiance; reglages?: Partial<Ambiance>;
  /** centre et demi-largeur de la zone d'ombres */ ombre: [V3, number];
  cam: {fov?: number; near?: number; roll?: number; keys: Cle[]; /** [début s, fin s, amplitude °] */ tremble?: [number, number, number][]; /** panoramique filé à l'entrée */ file?: boolean};
  /** t : secondes depuis le début du plan ; k : 0 → 1 sur le plan ; T : secondes du film */
  jouer: (w: W, t: number, k: number, T: number) => void;
};
export type Scene<L extends string> = {vider: (lieu: L) => void; eclairer: (nom: NomAmbiance, centre: V3, etendue: number, reglages?: Partial<Ambiance>) => void};

/** déclare le programme `nom` ; options : `planche` (deux images par plan), `essai` (une image par plan d'essai) */
export const declarerFilm = <L extends string, W extends Scene<L>>({nom, mots, plans: PLANS, essais = [], creer}: {
  nom: string; mots: Mots; plans: Plan<W, L>[]; essais?: Plan<W, L>[]; creer: (r: THREE.WebGLRenderer, s: THREE.Scene, c: THREE.PerspectiveCamera) => W;
}) => {
  const duree = Math.ceil(mots.duree * IPS);
  programs.add(nom, (e, props) => {
    const essai = props.essai === true, plans = essai ? essais : PLANS;
    const debuts = plans.map((p, i) => essai ? i : i === 0 ? 0 : Math.round((typeof p.d === 'number' ? p.d : lireRepere(mots, p.d)) * IPS));
    debuts.forEach((f, i) => { if (i && f <= debuts[i - 1]) throw new Error(`Le plan ${plans[i].id} commence avant le précédent.`); });
    const fin = (i: number) => debuts[i + 1] ?? (essai ? debuts[i] + 1 : duree);
    const monde = creer(e.renderer, e.scene, e.camera);
    e.camera.far = 40000;
    e.usePost({toneMapping: 'neutral', exposure: 1.02, bloom: {strength: .16, radius: .7, threshold: 1.25}, grade: {saturation: 1.1, contrast: 1.03, lift: [0, 0, 0], gain: [1, 1, 1], gamma: 1, vignette: .12}});
    const index = (f: number) => { let i = debuts.length - 1; while (i > 0 && debuts[i] > Math.ceil(f - 1e-6)) i--; return i; };
    const dePlanche = (image: number) => { const i = Math.min(debuts.length - 1, Math.floor(image / 2)); return debuts[i] + Math.round((fin(i) - debuts[i] - 1) * (image % 2 ? .82 : .18)); };
    return {
      update: (image) => {
        const f = props.planche === true ? dePlanche(image) : image, i = index(f), p = plans[i], n = fin(i) - debuts[i], loc = Math.max(0, f - debuts[i]), c = p.cam;
        if (e.camera.fov !== (c.fov ?? 45) || e.camera.near !== (c.near ?? .3)) { e.camera.fov = c.fov ?? 45; e.camera.near = c.near ?? .3; e.camera.updateProjectionMatrix(); }
        const shake: Shake[] = (c.tremble ?? []).map(([a, b, amp]) => ({f0: Math.round(a * IPS), f1: Math.round(b * IPS), ampDeg: [amp, amp * .8], mode: 'random', decay: b - a < 1 ? .86 : undefined}));
        evalCamera(e.camera, {fov: c.fov, roll: c.roll, shake, keys: c.keys.map((k) => ({f: k.u * Math.max(1, n - 1), pos: k.pos, target: k.target, ease: k.ease ?? 'easeInOutSine'}))}, loc, i * 131 + 7);
        if (c.file && loc < 7) { e.camera.rotateY(.55 * (1 - loc / 7) ** 3); e.camera.updateMatrixWorld(); }
        monde.vider(p.lieu);
        monde.eclairer(p.ambiance, p.ombre[0], p.ombre[1], p.reglages);
        p.jouer(monde, loc / IPS, Math.min(1, loc / Math.max(1, n - 1)), f / IPS);
      },
      samples: (f) => { if (props.planche) return 1; const i = index(f); return plans[i].cam.file && f - debuts[i] < 6 ? 5 : 1; },
    };
  });
  return {duree};
};
