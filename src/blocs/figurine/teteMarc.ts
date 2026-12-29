import * as THREE from 'three';
import {D, FACES, add, ball, block, group, once, plastic, shaded} from './kit';
import {cordon, ruban, type Point} from './sculpture';

const brun = '#48261b';
const peau = '#ffb67f';

function coiffure(tete: THREE.Group) {
  const g = group(tete);
  g.name = 'Cheveux';
  const base = plastic('#331912', {rough: .48});
  const tons = [brun, '#512b1d', '#402017', '#593022'].map((c) => plastic(c, {rough: .455}));
  add(g, block(1.86, .68, 1.65, {r: .3, n: 9}), base, 0, .61, -.015);
  add(g, block(1.78, 1.32, .613, {r: .24, n: 8}), base, 0, .1, -.536);
  for (const s of [-1, 1]) {
    const cote = group(g);
    cote.scale.x = s;
    add(cote, block(.24, .54, .33, {r: .09}), base, .814, .094, .39, -5);
    add(cote, block(.27, 1.04, .72, {r: .12}), base, .802, .01, -.4);
    for (let i = 0; i < 4; i++) {
      const z = .46 - .318 * i, h = .07 - .12 * i;
      ruban(cote, tons[[0, 1, 0, 2][i]], [[.54, .84, z + .06], [.847, .68, z], [.926, .37, z - .04], [.906, h, z - .112]],
        .214, .102, [1, 0, 0], .84, .45);
    }
    ruban(cote, tons[2], [[.84, .29, -.17], [.924, -.1, -.35], [.844, -.52, -.53]], .25, .075, [1, 0, 0]);
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * .34, d = .012 * i * i;
    ruban(g, tons[[2, 0, 1, 0, 2][i + 2]], [[x - .074, .859, -.443], [x, .61, -.878 + d], [x + .029, .02, -.902 + d],
      [x - .035, -.561 + d, -.783 + d]], .235, .107, [0, 0, -1], .85, .44);
  }
  // Les mèches partent de la raie décalée, épousent le sommet et reviennent sur le front.
  for (let i = 0; i < 4; i++) {
    const z = -.51 + i * .307;
    ruban(g, tons[[2, 0, 3, 0][i]], [[.74, .73, z], [.4, .94, z - .03], [-.11, .958 + .025 * i, z], [-.64, .86, z + .08], [-.954, .55, z + .1]],
      .25, .119, [0, 1, 0], .55, .54);
  }
  const frange = (i: number, p: Point[], l: number, r: number) => ruban(g, tons[i], p, l, r, [0, .38, 1], .46, .52);
  frange(2, [[-.04, .87, .46], [-.45, .714, .67], [-.804, .46, .663], [-.946, .156, .516]], .222, .135);
  frange(1, [[.24, .915, .47], [-.149, .806, .783], [-.529, .556, .825], [-.89, .302, .731]], .214, .139);
  frange(0, [[.465, .91, .418], [.13, .751, .824], [-.195, .553, .88], [-.656, .314, .819]], .205, .126);
  frange(1, [[.532, .888, .407], [.466, .721, .75], [.285, .52, .85], [-.058, .286, .838]], .187, .123);
  frange(0, [[.58, .815, .357], [.69, .65, .638], [.668, .419, .756], [.543, .314, .754]], .146, .105);
}

const encre = () => plastic('#21141a', {rough: .32});
const blanc = () => plastic('#fffaf5');
const rose = () => plastic('#ed685a');
const trait = (g: THREE.Group, pts: [number, number][], r = .02) => {
  const chemin = pts.map(([x, y]): Point => [x, y, 0]);
  cordon(g, encre(), chemin, r);
  for (const p of [chemin[0], chemin[chemin.length - 1]]) add(g, ball(r), encre(), ...p);
};

function bouche(g: THREE.Group, type: string) {
  const ovale = (x: number, y: number, z: number, w: number, h: number, m: THREE.Material) =>
    add(g, ball(1), m, x, y, z).scale.set(w, h, .015);
  switch (type) {
    case 'line': return trait(g, [[-.116, 0], [0, .006], [.116, 0]]);
    case 'side': return trait(g, [[-.126, 0], [.02, -.01], [.15, .043]]);
    case 'wavy': return trait(g, [[-.14, -.012], [-.07, .021], [0, -.012], [.069, .021], [.14, -.012]], .016);
    case 'o': return ovale(0, 0, 0, .084, .116, encre());
    case 'tongue':
      ovale(.062, -.055, 0, .067, .076, rose());
      return trait(g, [[-.15, .012], [0, -.009], [.15, .014]]);
    case 'teeth':
      add(g, block(.365, .134, .035, {r: .017}), encre());
      add(g, block(.329, .102, .035, {r: .017}), blanc(), 0, 0, .009);
      return;
    case 'smile': return trait(g, [[-.158, .031], [-.09, -.004], [0, -.016], [.092, -.003], [.162, .033]], .022);
  }
  const h = type === 'YELL' ? 1.67 : type === 'yell' ? 1.25 : 1;
  g.scale.set(type === 'yell' ? .74 : 1, h, 1);
  // Pièces incrustées, avec la lèvre, les dents et la langue à trois profondeurs.
  const forme = (nom: string, mat: THREE.Material, z: number, dessin: (s: THREE.Shape) => void) => {
    const geo = once('marc:bouche:' + nom, () => {
      const s = new THREE.Shape();
      dessin(s);
      return shaded(new THREE.ExtrudeGeometry(s, {depth: .007, bevelSize: .005, bevelThickness: .004, bevelSegments: 3}));
    });
    add(g, geo, mat, 0, 0, z);
  };
  forme('fond', encre(), 0, (s) => {
    s.moveTo(-.21, .075); s.quadraticCurveTo(0, .055, .21, .075);
    s.bezierCurveTo(.189, -.153, -.189, -.153, -.21, .075);
  });
  forme('dents', blanc(), .01, (s) => {
    s.moveTo(-.162, .06); s.quadraticCurveTo(0, .046, .162, .06);
    s.bezierCurveTo(.163, .009, -.163, .009, -.162, .06);
  });
  forme('langue', rose(), .01, (s) => {
    s.moveTo(-.117, -.056); s.quadraticCurveTo(0, .005, .117, -.056);
    s.quadraticCurveTo(0, -.114, -.117, -.056);
  });
}

function expression(parent: THREE.Group, nom: string) {
  const f = FACES[nom] ?? FACES.smile;
  const [dx, dy] = f.look ?? [0, 0];
  const g = group(parent, 0, -.06, .748);
  g.name = nom;
  for (const s of [-1, 1]) {
    const oeil = group(g, .326 * s + dx * .0024, -dy * .0024, 0);
    const sourcil = group(g, .332 * s + dx * .0014, .268 + f.lift * .0019, 0);
    sourcil.rotation.z = s * f.brow * D;
    ruban(sourcil, plastic('#351c16'), [[-s * .157, -.01, 0], [0, f.brow > 12 ? .009 : .037, .004], [s * .155, -.022, 0]], .042, .019);
    if (f.eyes === 'dot' || f.eyes === 'wide') {
      const grand = f.eyes === 'wide';
      if (grand) add(oeil, ball(1), blanc()).scale.set(.146, .175, .038);
      const z = grand ? .037 : 0;
      add(oeil, ball(1), encre(), 0, 0, z).scale.set(grand ? .073 : .086, grand ? .11 : .143, .034);
      add(oeil, ball(.018), blanc(), -.026, .056, z + .028).scale.z = .36;
    } else if (f.eyes === 'x') {
      for (const k of [-1, 1]) trait(oeil, [[-.073, .08 * k], [.073, -.08 * k]]);
    } else if (f.eyes === 'shut') trait(oeil, [[s * .087, .069], [-s * .056, 0], [s * .087, -.069]]);
    else trait(oeil, [[-.102, -.024], [-.065, f.eyes === 'happy' ? .034 : -.041], [0, f.eyes === 'happy' ? .06 : -.049], [.065, f.eyes === 'happy' ? .034 : -.041], [.102, -.024]], .024);
  }
  bouche(group(g, dx * .001, -.327, .002), f.mouth);
  return g;
}

export function teteMarc(tete: THREE.Group) {
  tete.name = 'Tête';
  add(tete, block(1.66, 1.49, 1.49, {r: .194, n: 12, shade: .09}), plastic(peau, {rough: .53}));
  for (const s of [-1, 1]) {
    add(tete, block(.273, .416, .293, {r: .131, n: 8}), plastic(peau), s * .858, -.185, .197, -7, s * 12);
    add(tete, ball(1), plastic('#f29766'), s * .986, -.181, .19, -7, s * 12).scale.set(.022, .094, .061);
  }
  coiffure(tete);
  const expressions = new Map<string, THREE.Group>();
  let active: THREE.Group | undefined;
  return {faceMat: encre(), expression: (nom: string) => {
    if (active?.name === nom) return;
    if (active) active.visible = false;
    active = expressions.get(nom) ?? expression(tete, nom);
    expressions.set(nom, active);
    active.visible = true;
  }};
}
