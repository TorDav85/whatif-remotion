import {evalCamera, type Shake} from '../../blocs/moteur/camera/eval';
import {programs} from '../../blocs/moteur/Engine';
import type {NomAmbiance, Ambiance} from '../../blocs/decors/ambiance';
import {lireRepere, type Mots, type Repere} from '../../blocs/montage';
import {creerMonde, type Monde, type V3} from './monde';
import {ESSAIS} from './essais';
import {PLANS} from './plans';
import mots from './mots.json';

export const IPS = 30;
export type Cle = {u: number; pos: V3; target: V3; ease?: string};
export type Plan = {
  id: string;
  /** début : repère dans la voix, ou secondes */ d: Repere | number;
  lieu: 'ville' | 'rue' | 'chez'; ambiance: NomAmbiance; reglages?: Partial<Ambiance>; lune?: V3;
  /** centre et demi-largeur de la zone d'ombres */ ombre: [V3, number];
  cam: {fov?: number; near?: number; roll?: number; keys: Cle[]; /** [début s, fin s, amplitude °] */ tremble?: [number, number, number][]; /** panoramique filé à l'entrée */ file?: boolean};
  /** t : secondes depuis le début du plan ; k : 0 → 1 sur le plan ; T : secondes du film */
  jouer: (w: Monde, t: number, k: number, T: number) => void;
};
export const instant = (r: Repere | number) => typeof r === 'number' ? r : lireRepere(mots as Mots, r);
export const DUREE = Math.ceil((mots as Mots).duree * IPS);

/** storyboard : deux images par plan, vers le début et vers la fin */
const imageDePlanche = (image: number, debuts: number[]) => {
  const i = Math.min(debuts.length - 1, Math.floor(image / 2)), n = (debuts[i + 1] ?? DUREE) - debuts[i];
  return debuts[i] + Math.round((n - 1) * (image % 2 ? .82 : .18));
};

programs.add('dans-cette-ville', (e, props) => {
  const essai = props.essai === true, plans = essai ? ESSAIS : PLANS;
  const debuts = plans.map((p, i) => essai ? i : Math.round(instant(p.d) * IPS));
  debuts.forEach((f, i) => { if (i && f <= debuts[i - 1]) throw new Error(`Le plan ${plans[i].id} commence avant le précédent.`); });
  if (!essai) debuts[0] = 0;
  const monde = creerMonde(e.renderer, e.scene, e.camera);
  e.camera.far = 40000;
  e.usePost({toneMapping: 'neutral', exposure: 1.02, bloom: {strength: .16, radius: .7, threshold: 1.25}, grade: {saturation: 1.1, contrast: 1.03, lift: [0, 0, 0], gain: [1, 1, 1], gamma: 1, vignette: .12}});
  const index = (f: number) => { let i = debuts.length - 1; while (i > 0 && debuts[i] > Math.ceil(f - 1e-6)) i--; return i; };
  return {
    update: (image) => {
      const f = props.planche === true ? imageDePlanche(image, debuts) : image, i = index(f), p = plans[i], n = (debuts[i + 1] ?? (essai ? debuts[i] + 1 : DUREE)) - debuts[i], loc = Math.max(0, f - debuts[i]);
      const c = p.cam;
      if (e.camera.fov !== (c.fov ?? 45) || e.camera.near !== (c.near ?? .3)) { e.camera.fov = c.fov ?? 45; e.camera.near = c.near ?? .3; e.camera.updateProjectionMatrix(); }
      const shake: Shake[] = (c.tremble ?? []).map(([a, b, amp]) => ({f0: Math.round(a * IPS), f1: Math.round(b * IPS), ampDeg: [amp, amp * .8], mode: 'random', decay: b - a < 1 ? .86 : undefined}));
      evalCamera(e.camera, {fov: c.fov, roll: c.roll, shake, keys: c.keys.map((k) => ({f: k.u * Math.max(1, n - 1), pos: k.pos, target: k.target, ease: k.ease ?? 'easeInOutSine'}))}, loc, i * 131 + 7);
      if (c.file && loc < 7) { e.camera.rotateY(.55 * (1 - loc / 7) ** 3); e.camera.updateMatrixWorld(); }
      monde.vider(p.lieu);
      monde.eclairer(p.ambiance, p.ombre[0], p.ombre[1], p.lune, p.reglages);
      p.jouer(monde, loc / IPS, Math.min(1, loc / Math.max(1, n - 1)), f / IPS);
    },
    samples: (f) => { if (props.planche) return 1; const i = index(f); return plans[i].cam.file && f - debuts[i] < 6 ? 5 : 1; },
  };
});
