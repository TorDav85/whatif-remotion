// Banc d'essai : une image par plan écrit ici, pour régler un cadrage sans rendre le film (composition DansCetteVilleEssais).
import type {Plan} from './film';
import {POSES} from '../../blocs/figurine/kit';

export const ESSAIS: Plan[] = [
  {id: 'essai', d: 0, lieu: 'chez', ambiance: 'interieur', ombre: [[0, 2, 2], 22], cam: {fov: 45, keys: [{u: 0, pos: [0, 5, 20], target: [0, 4, 0]}]}, jouer: (w) => w.jouer(w.marc, {...POSES.stand(0)})},
];
