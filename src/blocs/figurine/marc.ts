import * as THREE from 'three';
import {D, add, ball, block, group, once, plastic, pose, smooth, tube, type Figurine} from './kit';
import type {Acteur} from './personnages';
import {arrondi, cordon, volume, type Point} from './sculpture';
import {teteMarc} from './teteMarc';

const bleu = '#0473de', nuit = '#094fbe', blanc = '#fffdf8', peau = '#ffb67f';
const tissu = (c: string) => plastic(c, {rough: .58});

// Chaque anneau décrit la hauteur depuis la hanche ou l'épaule et les deux demi-axes.
type Section = [number, number, number];
const manche: Section[] = [
  [.249, .02, .04], [.24, .099, .14], [.2, .178, .235], [.144, .242, .297], [.065, .278, .337],
  [-.04, .291, .35], [-.23, .294, .343], [-.38, .284, .323], [-.49, .274, .31], [-.575, .272, .297],
  [-.65, .267, .299], [-.71, .272, .309], [-.82, .276, .312], [-.93, .266, .306], [-1.04, .271, .304],
  [-1.095, .289, .319], [-1.16, .288, .314], [-1.225, .255, .283], [-1.253, .224, .254],
];
const jambe: Section[] = [
  [.148, .31, .362], [.076, .367, .42], [-.08, .378, .435], [-.26, .371, .423], [-.49, .358, .412],
  [-.64, .354, .404], [-.755, .353, .395], [-.85, .354, .399], [-.935, .352, .403], [-1.06, .354, .408],
  [-1.175, .358, .413], [-1.22, .346, .398], [-1.26, .356, .407], [-1.34, .358, .41], [-1.39, .33, .384],
];

function membre(parent: THREE.Group, profil: Section[], pivot: number, couleur: string, sens: number) {
  const bras = profil === manche;
  const geo = once('marc:' + [bras, sens], () => {
    const n = 144;
    const g = volume(n, profil.length - 1, (a, v) => {
      const [y, x, z] = profil[Math.round(v * (profil.length - 1))];
      const epaule = bras ? smooth(.005, .25, y) : 0;
      return new THREE.Vector3(x * arrondi(Math.cos(a), .69) - sens * .192 * epaule, y, z * arrondi(Math.sin(a), .69));
    });
    const pos = g.attributes.position, col = g.attributes.color;
    const indices = [], poids = [];
    // Les bandes sont teintes dans le même maillage que le vêtement.
    const fond = new THREE.Color(couleur), bande = new THREE.Color(blanc);
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i), k = 1 - smooth(-pivot - .26, -pivot + .26, y);
      indices.push(0, 1, 0, 0);
      poids.push(1 - k, k, 0, 0);
      const j = Math.abs((i % n) - (sens > 0 ? 11 : n / 2 - 11));
      const d = Math.min(j, n - j);
      const c = d >= 3 && d <= 9 && (!bras || y < .248) ? bande : fond;
      const ombre = col.getX(i);
      col.setXYZ(i, c.r * ombre, c.g * ombre, c.b * ombre);
    }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(poids, 4));
    return g;
  });
  const haut = new THREE.Bone(), bas = new THREE.Bone();
  const nom = (bras ? 'Bras' : 'Jambe') + (sens < 0 ? '.L' : '.R');
  haut.name = nom;
  bas.name = (bras ? 'Coude' : 'Genou') + nom.slice(-2);
  bas.position.y = -pivot;
  haut.add(bas);
  const mesh = new THREE.SkinnedMesh(geo, tissu('#ffffff'));
  mesh.add(haut);
  mesh.bind(new THREE.Skeleton([haut, bas]));
  mesh.name = nom + ' • survêtement';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
  return bas;
}

function veste(g: THREE.Group) {
  g.name = 'Veste';
  add(g, block(1.533, 1.49, 1.02, {r: .243, n: 9, prof: [[0, -.064], [.092, .053], [.18, .066], [.32, .003], [.65, 0], [1, -.02]]}),
    tissu(bleu), 0, .799, 0);
  add(g, block(1.505, .186, 1.052, {r: .084, n: 7}), tissu(nuit), 0, .097, 0);
  add(g, block(1.49, .044, 1.034, {r: .021}), tissu('#073f99'), 0, .183, 0);
  add(g, tube(.291, .329, {seg: 36}), peau, 0, 1.523, 0);
  add(g, block(1.118, .271, .886, {r: .127, n: 8}), tissu(nuit), 0, 1.51, 0);
  const zip = plastic('#132c49', {rough: .36}), acier = plastic('#697d92', {rough: .3});
  const ligne: Point[] = [[0, .012, .526], [0, .153, .53], [0, .32, .55], [0, .476, .541],
    [0, .681, .515], [0, 1.265, .509], [0, 1.404, .481], [0, 1.47, .441]];
  cordon(g, zip, ligne, .038);
  for (const s of [-1, 1]) {
    const pan = group(g);
    pan.scale.x = s;
    cordon(pan, tissu('#3685ef'), ligne.map(([x, y, z]) => [x + .051, y, z]), .012);
    add(pan, block(.49, .208, .147, {r: .066}), tissu('#0756bc'), .27, 1.522, .38, -7, 11, 18);
    cordon(pan, tissu('#084aa7'), [[.407, .349, .54], [.502, .515, .532], [.612, .702, .496]], .019);
    cordon(pan, tissu('#2476de'), [[.436, .338, .54], [.531, .504, .529], [.634, .692, .481]], .013);
  }
  add(g, block(.121, .132, .081, {r: .03}), zip, 0, 1.36, .51);
  add(g, block(.087, .164, .034, {r: .014}), acier, 0, 1.303, .566, -10);
  add(g, block(.04, .058, .015, {r: .007}), zip, 0, 1.276, .584, -10);
}

function main(coude: THREE.Bone, s: number) {
  const g = group(coude, 0, -.92, .045);
  g.name = s < 0 ? 'Paume.L' : 'Paume.R';
  const poignet = group(g);
  poignet.name = 'Doigts';
  poignet.scale.x = s;
  const vinyl = plastic(peau, {rough: .48});
  add(poignet, block(.48, .476, .495, {r: .195, n: 9}), vinyl, 0, -.011, 0);
  for (let i = 0; i < 4; i++) {
    const j = i - 1.5;
    add(poignet, block(.324, .262 - .019 * j * j, .147, {r: .072, n: 7}), vinyl,
      -.004, -.197 + .019 * j * j, j * .12, -4, 0, -22);
  }
  add(poignet, block(.222, .364, .212, {r: .101, n: 8}), vinyl, -.163, -.042, .178, -20, -8, -24);
  add(coude, block(.542, .18, .601, {r: .085, n: 7}), tissu(nuit), 0, -.646, 0);
  for (let i = 0; i < 7; i++) {
    add(coude, block(.012, .114, .014, {r: .005}), tissu('#095cca'), (i - 3) * .052, -.646, .299);
  }
  return g;
}

// Semelle arrondie en plan, talon plus étroit que la pointe.
function semelle(h: number, largeur: number) {
  return once('semelle' + [h, largeur], () => volume(56, 14, (a, v) => {
    const b = (v - .5) * Math.PI;
    const r = 1 - .108 * (1 - Math.cos(b));
    const z = arrondi(-Math.sin(a), .61);
    return new THREE.Vector3(largeur * (.964 + .043 * z) * r * arrondi(Math.cos(a), .61),
      h * Math.sin(b), .655 * r * z);
  }));
}

function basket(genou: THREE.Bone, s: number) {
  const g = group(genou, 0, -1, 0);
  g.name = s < 0 ? 'Basket.L' : 'Basket.R';
  g.rotation.y = s * 6 * D;
  const cuir = plastic('#fff9f0', {rough: .46}), neige = plastic(blanc), gris = plastic('#d7e2ef');
  const glace = plastic('#8eb6e2');
  add(genou, tube(.264, .28, {seg: 36}), neige, 0, -.478, 0);
  add(genou, block(.76, .178, .864, {r: .087, n: 7}), tissu('#0758bc'), 0, -.321, 0);
  add(g, semelle(.077, .47), gris, 0, .078, .147);
  add(g, semelle(.079, .48), neige, 0, .138, .147);
  add(g, block(.898, .352, 1.239, {r: .17, n: 9}), cuir, 0, .293, .132);
  add(g, block(.858, .474, .762, {r: .19, n: 9}), cuir, 0, .361, -.06);
  add(g, block(.807, .145, .721, {r: .07, n: 7}), neige, 0, .525, -.069);
  add(g, block(.837, .264, .579, {r: .131, n: 8}), cuir, 0, .315, .457);
  add(g, block(.441, .168, .476, {r: .078, n: 7}), gris, 0, .533, .325, 26);
  add(g, block(.816, .18, .233, {r: .089}), glace, 0, .298, -.36);
  // Couture de la coque et perforations du dessus.
  cordon(g, gris, [[-.4, .359, .609], [-.329, .42, .62], [-.276, .447, .641], [0, .45, .655], [.276, .447, .641], [.329, .42, .62], [.4, .359, .609]], .009);
  for (let i = -2; i <= 2; i++) {
    add(g, ball(.015), plastic('#a5b1c2'), i * .084, .466, .587 - .006 * i * i).scale.y = .3;
  }
  for (const k of [-1, 1]) {
    add(g, block(.057, .109, .68, {r: .026}), glace, k * .421, .291, -.102, 9);
    add(g, block(.042, .066, .22, {r: .019}), glace, k * .427, .052, .012);
    cordon(g, gris, [[k * .232, .607, .21], [k * .272, .545, .354], [k * .303, .45, .547]], .04);
  }
  for (let i = 0; i < 3; i++) {
    const z = .25 + .12 * i, y = .66 - .054 * i;
    for (const k of [-1, 1]) add(g, ball(.052), gris, k * .242, y - .057, z);
    cordon(g, neige, [[-.25, y - .092, z], [-.191, y, z], [.059, y + .021, z + .018], [.193, y, z], [.25, y - .092, z]], .034);
  }
}

export function creerMarc(): Acteur {
  const root = new THREE.Group();
  root.name = 'Marc';
  const squash = group(root), tilt = group(squash, 0, 2, 0), trunk = group(tilt);
  const neck = group(trunk, 0, 1.575, 0), head = group(neck, 0, .753, 0);
  veste(trunk);
  add(tilt, block(1.495, .446, .886, {r: .173, n: 8}), tissu(nuit), 0, -.087, 0);
  const cote = (s: number) => {
    const bras = group(trunk, s * .948, 1.26, 0);
    const coude = membre(bras, manche, .64, bleu, s);
    const cuisse = group(tilt, s * .406, 0, 0);
    const genou = membre(cuisse, jambe, 1, '#0466ca', s);
    basket(genou, s);
    return {bras, coude, cuisse, genou, paume: main(coude, s)};
  };
  const G = cote(-1), R = cote(1);
  const k: Figurine = {
    spec: {skin: peau, shirt: bleu, pants: nuit, shoes: blanc}, root, squash, tilt, trunk, neck, head,
    armL: G.bras, armR: R.bras, elbowL: G.coude, elbowR: R.coude, legL: G.cuisse, legR: R.cuisse,
    kneeL: G.genou, kneeR: R.genou, ...teteMarc(head),
  };
  pose(k, {});
  return {k, root, mainG: G.paume, mainD: R.paume, semelle: 0, poser: (p) => pose(k, p)};
}
