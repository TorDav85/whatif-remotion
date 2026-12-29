import * as THREE from 'three';
import {add, group, once, plastic, shaded} from './kit';

export function ballonBasket() {
  const ballon = group(null);
  ballon.name = 'Ballon';
  const joint = plastic('#341d18', {rough: .69});
  const rayon = .588;
  add(ballon, once('marc:basket', () => shaded(new THREE.SphereGeometry(rayon, 80, 56))), plastic('#f1691c', {rough: .64}));
  for (const s of [-1, 0, 1]) {
    const geo = once('marc:joint:' + s, () => {
      const points = Array.from({length: 88}, (_, i) => {
        const a = i * Math.PI / 44, x = s * (.478 + .35 * Math.sin(a) ** 2), r = Math.sqrt(1 - x * x);
        return new THREE.Vector3(x, r * Math.sin(a), r * Math.cos(a)).multiplyScalar(rayon - .007);
      });
      return shaded(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 128, .018, 10, true));
    });
    add(ballon, geo, joint);
    if (!s) add(ballon, geo, joint, 0, 0, 90);
  }
  return ballon;
}
