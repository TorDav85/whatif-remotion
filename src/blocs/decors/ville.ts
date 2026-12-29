// La ville Blender (scripts/blocs/ville.py), posée sur une motte de terre. À l'intérieur du groupe, 1 unité = 1 m ;
// le groupe est agrandi ×3 pour que les figurines (5,2 unités) mesurent 1,75 m.
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {staticFile} from 'remotion';
import {rng} from '../figurine/kit';

export const ECHELLE = 3;
/** bords de la motte, en mètres : x, puis z (le sud est vers +z) */
export const ILE = {x0: -172, x1: 126, z0: -262, z1: 62, y: -.08};

const charge = new Map<string, Promise<THREE.Group>>(), prets = new Map<string, THREE.Group>();
/** à appeler avant de construire le moteur : il ne sait pas attendre */
export const prechargerModeles = (...noms: string[]) => Promise.all(noms.map((n) => {
  if (!charge.has(n)) charge.set(n, new GLTFLoader().loadAsync(staticFile(`blocs/${n}.glb`)).then((g) => { prets.set(n, g.scene as THREE.Group); return g.scene as THREE.Group; }));
  return charge.get(n)!;
}));
const modele = (n: string) => {
  const g = prets.get(n);
  if (!g) throw new Error(`Modèle « ${n} » non chargé : le passer à prechargerModeles() avant le rendu.`);
  return g;
};

type Mats = {vitre: THREE.MeshStandardMaterial; allumee: THREE.MeshStandardMaterial; vitrine: THREE.MeshStandardMaterial; lampe: THREE.MeshStandardMaterial; solide: THREE.MeshStandardMaterial};
const materiaux = (): Mats => {
  const m = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({roughness: .82, metalness: 0, flatShading: true, ...o});
  return {
    solide: m({vertexColors: true}), vitre: m({color: '#4f6276', roughness: .25}), allumee: m({color: '#4f6276', roughness: .3, emissive: '#ffb45a'}),
    vitrine: m({color: '#86a3b4', roughness: .2, emissive: '#ffc983'}), lampe: m({color: '#ffe9b8', emissive: '#ffc46a'}),
  };
};
const habiller = (racine: THREE.Object3D, mats: Mats) => racine.traverse((o) => {
  const x = o as THREE.Mesh;
  if (!x.isMesh) return;
  const g = String(x.userData.groupe ?? x.parent?.userData.groupe ?? '');
  x.castShadow = x.receiveShadow = true;
  if (g === 'Solide') x.material = mats.solide;
  else if (g === 'Vitre') x.material = mats.vitre;
  else if (g === 'Vitre allumée') x.material = mats.allumee;
  else if (g === 'Vitrine') x.material = mats.vitrine;
  else if (g === 'Lampe') { x.material = mats.lampe; x.castShadow = false; }
  else if (g === 'Eau') x.material = new THREE.MeshStandardMaterial({color: '#3f9fc4', roughness: .18});
  else if (g === 'Verre') { x.material = new THREE.MeshStandardMaterial({vertexColors: true, transparent: true, opacity: .5, roughness: .1}); x.castShadow = false; }
});

/** la motte : anneaux d'un rectangle arrondi qui rétrécissent vers le bas */
const motte = () => {
  const cx = (ILE.x0 + ILE.x1) / 2, cz = (ILE.z0 + ILE.z1) / 2, L = (ILE.x1 - ILE.x0) / 2, P = (ILE.z1 - ILE.z0) / 2, R = 26, n = 96, r = rng(5);
  const contour = Array.from({length: n}, (_, i) => {
    const q = Math.floor(i / n * 4), a = (i / (n / 4) - q) * Math.PI / 2 + q * Math.PI / 2, sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1;
    return [sx * (L - R) + R * Math.cos(a), sz * (P - R) + R * Math.sin(a)];
  });
  const anneaux: [number, number, number, string][] = [[0, 1, 0, '#6fae55'], [-1.6, 1.004, 0, '#5d9a48'], [-2.2, .995, 0, '#8a6242'], [-9, .97, 1.4, '#7a5438'], [-17, .92, 3, '#6b4830'], [-26, .82, 4, '#5a3c29'], [-40, .6, 5, '#4a3123']];
  const pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color();
  for (const [y, k, jeu, teinte] of anneaux) for (const [x, z] of contour) {
    pos.push(cx + x * k + (r() - .5) * jeu * 2, ILE.y + y + (r() - .5) * jeu, cz + z * k + (r() - .5) * jeu * 2);
    c.set(teinte).offsetHSL(0, 0, (r() - .5) * .04); col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < anneaux.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const bord = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: .95, side: THREE.DoubleSide}));
  const forme = new THREE.Shape(contour.map(([x, z]) => new THREE.Vector2(cx + x, -(cz + z))));
  const dessus = new THREE.Mesh(new THREE.ShapeGeometry(forme), new THREE.MeshStandardMaterial({color: '#6fae55', roughness: .95}));
  dessus.rotation.x = -Math.PI / 2; dessus.position.y = ILE.y;
  const dalle = new THREE.Mesh(new THREE.PlaneGeometry(248, 226), new THREE.MeshStandardMaterial({color: '#aaa294', roughness: .95}));
  dalle.rotation.x = -Math.PI / 2; dalle.position.set(-12, ILE.y + .03, -57);
  const s = new THREE.Group(); s.add(bord, dessus, dalle);
  s.traverse((o) => { o.receiveShadow = true; o.castShadow = o === bord; });
  return s;
};

export const creerVille = () => {
  const racine = new THREE.Group(), mats = materiaux(), bati = modele('ville').clone();
  habiller(bati, mats);
  racine.add(bati, motte());
  racine.scale.setScalar(ECHELLE);
  return {
    racine,
    /** 0 = plein jour, 1 = fenêtres et réverbères allumés */
    nuit: (k: number) => {
      mats.allumee.emissiveIntensity = 1.7 * k; mats.vitrine.emissiveIntensity = .75 * k; mats.lampe.emissiveIntensity = 2.6 * k;
      mats.vitre.color.set('#4f6276').lerp(new THREE.Color('#1f2a44'), k);
    },
  };
};

/** l'appartement de Marc, façade ouverte : x −4,8…4,8 m, z −3,25…3,25 m */
export const creerChezMarc = () => {
  const racine = new THREE.Group(), mats = materiaux(), m = modele('chez-marc').clone();
  habiller(m, mats);
  mats.vitrine.emissiveIntensity = 0; mats.vitrine.color.set('#28345e');
  racine.add(m);
  racine.scale.setScalar(ECHELLE);
  return racine;
};
