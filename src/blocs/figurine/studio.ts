import {ballonBasket} from './basket';
import {creerMarc} from './personnages';
import {D, type Pose} from './kit';

const poses: Record<string, Pose> = {
  Marc: {armL: [-4, 11, 23], armR: [0, 8, 14], head: [0, 3, -2]},
  'Marc-basket': {armL: [0, 52, 48], armR: [0, 7, 9], face: 'grin'},
  'Marc-rire': {armL: [16, 45, 28], armR: [145, 33, 18], head: [-7, 2, -8], face: 'happy'},
  'Marc-focus': {armL: [12, 21, 33], armR: [4, 23, 24], head: [9, 0, 0], face: 'focus'},
};
export const modeles = Object.keys(poses);

export function marcStudio(nom: string) {
  const marc = creerMarc();
  marc.poser({legL: [0, 4, 0], legR: [0, 4, 0], ...poses[nom]});
  if (nom === 'Marc-basket') {
    const ballon = ballonBasket();
    ballon.position.set(-1.329, 2.421, .41);
    marc.mainG.getObjectByName('Doigts')!.rotation.set(.23, -.28, .99);
    ballon.rotation.set(-.12, .09, -.12);
    marc.root.add(ballon);
  }
  // Pieds à plat malgré les jambes écartées.
  marc.k.kneeL.getObjectByName('Basket.L')!.rotation.z = 4 * D;
  marc.k.kneeR.getObjectByName('Basket.R')!.rotation.z = -4 * D;
  marc.root.updateMatrixWorld(true);
  return marc;
}
