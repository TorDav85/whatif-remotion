import * as T from 'three';
import {smooth} from './math';

// Each lobe is a separate folded surface. The tips separate along the veins.
export function makeLeaf() {
  const group = new T.Group();
  const outline = [
    [0, 1.03],
    [0.17, 0.54],
    [0.31, 0.65],
    [0.23, 0.22],
    [0.69, 0.55],
    [0.66, 0.35],
    [0.93, 0.31],
    [0.73, 0.14],
    [0.84, 0.06],
    [0.41, -0.19],
    [0.62, -0.36],
    [0.47, -0.39],
    [0.49, -0.55],
    [0.14, -0.47],
    [0, -0.55],
  ];
  const pieces: T.Group[] = [];
  for (const sign of [-1, 1]) {
    for (const [k, start, end] of [
      [0, 0, 3],
      [1, 3, 9],
      [2, 9, 14],
    ]) {
      const piece = new T.Group();
      const p: number[] = [],
        c: number[] = [];
      const tri = (a: number[], b: number[], d: number[], tone: string) => {
        p.push(...a, ...b, ...d);
        const rgb = new T.Color(tone).toArray();
        c.push(...rgb, ...rgb, ...rgb);
      };
      const base = [0, -0.39, 0];
      const edge = outline.slice(start, end + 1).map(([x, y], j) => [x * sign, y, -0.09 * Math.sin(x * 5 + y * 2) - 0.08 * (j % 2)]);
      for (let j = 1; j < edge.length; j++) {
        tri(base, edge[j - 1], edge[j], ['#ffb326', '#ff7b12', '#e34b0b', '#ff9121', '#ffbc39'][(j + k * 2 + (sign === 1 ? 2 : 0)) % 5]);
        const [x, y, z] = edge[j];
        tri([-0.013, -0.39, 0.006], [0.013, -0.39, 0.006], [x, y, z + 0.006], '#ffda65');
      }
      if (k === 0) tri([0, -0.39, 0.01], [sign * 0.025, -0.39, 0.01], [0.14, -0.97, 0.13], '#a93c10');
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      g.computeVertexNormals();
      piece.add(new T.Mesh(g, new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide, emissive: 0x551100})));
      group.add(piece);
      pieces.push(piece);
    }
  }
  function update(t: number) {
    group.visible = t > 20.35 && t < 30.48;
    const enter = smooth(20.35, 21.8, t),
      arc = smooth(21.3, 25.8, t),
      close = smooth(24.4, 26.8, t);
    group.position.set(-0.56 * (1 - enter) - 0.105 + 0.205 * arc - 0.18 * close, 0.055 + 0.047 * Math.sin(2 * t) - 0.075 * arc, -1.05);
    group.rotation.set(0.22 * Math.sin(t * 2.7), 0.68 * Math.cos(t * 2.2), -0.6 + 0.38 * Math.sin(t * 2));
    group.scale.setScalar(0.063 + 0.052 * enter + 0.099 * close);
    pieces.forEach((piece, i) => {
      const f = smooth(26.65 + i * 0.28, 28.95 + i * 0.28, t);
      piece.position.set((0.38 + 0.11 * i) * f, (0.54 - 0.15 * i) * Math.sin(f * Math.PI) + 0.3 * f, -f * (2.1 + 0.19 * i));
      piece.rotation.set(f * (i - 2), -f * (i + 1), f * 3.1);
      piece.scale.setScalar(1 - f);
    });
  }
  return {group, update};
}
