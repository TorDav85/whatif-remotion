// Pigeon de ville, à la taille des figurines : `tete` tourne et pique.
import * as THREE from 'three';
import {add, ball, block, group, tube} from './kit';

export const petitPigeon = (gris: string) => {
  const racine = new THREE.Group(), corps = group(racine, 0, .52, 0);
  add(corps, ball(.42), gris, 0, 0, 0, -14).scale.set(.8, .78, 1.3);
  add(corps, block(.42, .08, .7, {r: .03}), '#4a5366', 0, .08, -.66, 10);
  for (const s of [-1, 1]) { add(corps, ball(.3), '#7d889d', s * .26, .04, -.12, -14).scale.set(.35, .62, 1.45); add(racine, tube(.035, .3), '#e8735f', s * .13, .14, .02); add(racine, block(.16, .04, .24, {r: .015}), '#e8735f', s * .13, .02, .07); }
  add(corps, ball(.2), '#3f8f78', 0, .3, .32).scale.set(1, 1.5, 1);
  const tete = group(corps, 0, .6, .4);
  add(tete, ball(.2), '#66738c');
  add(tete, ball(.07), '#2f3440', 0, -.03, .22).scale.set(.8, .7, 1.8); add(tete, ball(.05), '#f3f0ea', 0, .02, .19);
  for (const s of [-1, 1]) { add(tete, ball(.062), '#ff8a1f', s * .15, .05, .1); add(tete, ball(.036), '#14131a', s * .185, .055, .125); }
  return {racine, corps, tete};
};
