import * as THREE from 'three';
import {add, once, shaded} from './kit';

export type Point = [number, number, number];
type Surface = (u: number, v: number) => THREE.Vector3;

// Sections fermées, sans couture de normales sur le premier méridien.
export function volume(n: number, m: number, surface: Surface) {
  const pos: number[] = [], indices: number[] = [];
  for (let j = 0; j <= m; j++) {
    for (let i = 0; i < n; i++) {
      pos.push(...surface(i / n * Math.PI * 2, j / m).toArray());
      if (j === m) continue;
      const a = j * n + i, b = j * n + (i + 1) % n;
      indices.push(a, b, a + n, a + n, b, b + n);
    }
  }
  for (let i = 1; i < n - 1; i++) {
    const k = n * m;
    indices.push(0, i + 1, i, k, k + i, k + i + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return shaded(geo);
}

export const arrondi = (v: number, puissance: number) => Math.sign(v) * Math.pow(Math.abs(v), puissance);

// Ruban bombé le long d'une courbe. L'axe donne la normale de la face large.
export function ruban(parent: THREE.Object3D, mat: THREE.Material, points: Point[], largeur: number, relief: number,
  axe: Point = [0, 0, 1], pointe = .75, puissance = .68) {
  const geo = once('ruban' + [points, largeur, relief, axe, pointe, puissance], () => {
    const courbe = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const normal = new THREE.Vector3(...axe);
    return volume(20, 32, (a, v) => {
      const t = .5 - .5 * Math.cos(v * Math.PI);
      const dir = courbe.getTangent(t);
      const x = normal.clone().cross(dir).normalize();
      const z = dir.clone().cross(x);
      const b = Math.pow(Math.max(.00001, Math.sin(Math.PI * t)), .23);
      return courbe.getPoint(t)
        .addScaledVector(x, largeur * b * (1 - (1 - pointe) * t * t) * arrondi(Math.cos(a), puissance))
        .addScaledVector(z, relief * b * arrondi(Math.sin(a), puissance));
    });
  });
  return add(parent, geo, mat);
}

export function cordon(parent: THREE.Object3D, mat: THREE.Material, points: Point[], r: number) {
  const geo = once('cordon' + [points, r], () => shaded(new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 16, r, 10, false)));
  return add(parent, geo, mat);
}
