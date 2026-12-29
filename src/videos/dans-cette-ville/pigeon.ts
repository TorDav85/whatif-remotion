// Le pigeon qui porte la ville. Dimensions en mètres, dans le groupe de la ville (z+ = sud = l'avant du pigeon).
import * as THREE from 'three';
import {add, ball, clamp, group, lathe, lerp, once, plastic, rng, shaded, smooth} from '../../blocs/figurine/kit';

export type PosePigeon = {
  /** tête : position du centre du crâne, puis cap / tangage / roulis en degrés (cap 0 = vers le sud, 180 = vers la ville) */
  tete: [number, number, number]; cap: number; tangage: number; roulis?: number;
  /** 0 fermé … 1 grand ouvert */ bec: number; paupiere: number;
  /** 0 repliées … 1 déployées */ ailes: number; /** angle de battement en degrés */ battement: number;
};
export const CENTRE = {x: -23, y: -128, z: -100};
const RAYONS = {x: 178, y: 110, z: 272};
const GRIS = ['#8f9bb0', '#97a3b8', '#8793a9', '#9ca8bc'];

/** plume : lame bombée, pointe arrondie, de z = 0 (racine) à z = −1 (pointe), largeur 1 */
const plume = () => once('plume', () => {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], n = 8;
  for (let i = 0; i <= n; i++) {
    const v = i / n, w = .5 * (v < .55 ? lerp(.62, 1, v / .55) : Math.sqrt(Math.max(0, 1 - ((v - .55) / .45) ** 2.2))), y = .1 * Math.sin(v * Math.PI) + .02;
    const m = Math.min(w * .5, .035); // tuyau : fine bande claire au milieu
    pos.push(-w, y - .05, -v, -m, y + .02, -v, 0, y + .05, -v, m, y + .02, -v, w, y - .05, -v);
    const bas = lerp(.38, 1.08, smooth(0, .85, v)) * (v > .9 ? 1.12 : 1); // racine dans l'ombre, tuyau et bord clairs
    for (const k of [.98, .84, 1.55, .84, .98]) col.push(bas * k, bas * k, bas * k);
  }
  for (let i = 0; i < n; i++) for (const k of [0, 1, 2, 3]) { const a = i * 5 + k; idx.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
});
const matPlume = () => new THREE.MeshStandardMaterial({roughness: .8, side: THREE.DoubleSide, flatShading: true, vertexColors: true});
const instances = (n: number, ombre = true) => { const m = new THREE.InstancedMesh(plume(), matPlume(), n); m.castShadow = m.receiveShadow = ombre; m.frustumCulled = false; return m; };

const demiProfil = (v: number) => { // v : −1 queue … 1 poitrail ; rayon relatif
  const base = Math.sqrt(Math.max(0, 1 - Math.abs(v) ** 2.3));
  return v < -.2 ? base * lerp(1, .55, clamp((-.2 - v) / .8)) : base;
};

const creerAile = () => {
  const epaule = new THREE.Group(), roulis = group(epaule), dedans = group(roulis), dehors = group(roulis, 186, 0, 0);
  const os = (p: THREE.Group, l: number, r0: number, r1: number) => add(p, shaded(new THREE.CylinderGeometry(r1, r0, l, 14).rotateZ(-Math.PI / 2).translate(l / 2, 0, 0), .1), plastic('#8a96ac', {rough: .8}));
  os(dedans, 190, 22, 17); os(dehors, 150, 17, 5);
  add(dedans, ball(24), plastic('#8a96ac', {rough: .8}));
  const c = new THREE.Color(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const rang = (p: THREE.Group, liste: {x: number; y: number; z: number; l: number; w: number; cap: number; teinte: string}[]) => {
    const m = instances(liste.length);
    liste.forEach((f, i) => {
      q.setFromEuler(e.set(0, f.cap * Math.PI / 180, 0));
      M.compose(new THREE.Vector3(f.x, f.y, f.z), q, new THREE.Vector3(f.w, 26, f.l)); m.setMatrixAt(i, M);
      m.setColorAt(i, c.set(f.teinte).offsetHSL(0, 0, ((i * 7) % 5 - 2) * .008));
    });
    p.add(m);
  };
  const a: Parameters<typeof rang>[1] = [], b: Parameters<typeof rang>[1] = [];
  // rémiges, puis couvertures : du bas de l'aile vers le bord d'attaque ; deux barres noires comme sur un vrai pigeon biset
  for (let i = 0; i < 13; i++) a.push({x: 4 + i * 15, y: -6 + i * .25, z: -30, l: 118 + i * 1.5, w: 23, cap: 0, teinte: '#7c889e'});
  for (const [k, [z, l, teinte]] of ([[-34, 74, '#262b3a'], [-26, 62, '#a3aec2'], [-12, 58, '#262b3a'], [-6, 44, '#aab5c8'], [6, 34, '#9aa6bb']] as [number, number, string][]).entries()) for (let i = 0; i < 15; i++) a.push({x: -2 + i * 13.4, y: 2 + k * 3, z, l, w: 20, cap: 0, teinte});
  for (let i = 0; i < 10; i++) b.push({x: 4 + i * 15, y: -5 + i * .4, z: -20 + i * 1.6, l: 128 + 34 * Math.sin(i / 9 * 2.2), w: 25, cap: -i * 6.4, teinte: i > 5 ? '#3a4153' : '#6f7b92'});
  for (const [k, [z, l, teinte]] of ([[-16, 66, '#8d99af'], [-6, 48, '#a3aec2'], [4, 32, '#9aa6bb']] as [number, number, string][]).entries()) for (let i = 0; i < 11; i++) b.push({x: i * 13.4, y: 4 + k * 3, z: z + i * .8, l: l * (1 - i * .025), w: 20, cap: -i * 5, teinte});
  rang(dedans, a); rang(dehors, b);
  return {
    epaule,
    poser: (o: number, bat: number, retard: number) => {
      epaule.rotation.set(0, lerp(80, 4, o) * Math.PI / 180, 0);
      roulis.rotation.set(lerp(-72, 0, smooth(0, .8, o)) * Math.PI / 180, 0, bat * o * Math.PI / 180, 'ZXY');
      dehors.rotation.set(0, lerp(4, -4, o) * Math.PI / 180, retard * o * Math.PI / 180);
    },
  };
};

export const creerPigeon = () => {
  const racine = group(null, CENTRE.x, CENTRE.y, CENTRE.z), r = rng(21), c = new THREE.Color();
  // corps
  const corps = new THREE.SphereGeometry(1, 64, 48), p = corps.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = p.getZ(i), k = demiProfil(v) / Math.max(1e-4, Math.sqrt(Math.max(0, 1 - v * v)));
    p.setXYZ(i, p.getX(i) * (Number.isFinite(k) ? k : 0) * RAYONS.x, p.getY(i) * (Number.isFinite(k) ? k : 0) * RAYONS.y + (v < 0 ? v * v * 26 : 0), v * RAYONS.z);
  }
  corps.computeVertexNormals();
  add(racine, shaded(corps, .3), plastic('#8f9bb0', {rough: .9}));
  // plumes du dos et du poitrail, en écailles
  const S = (v: number, a: number) => { const k = demiProfil(v); return new THREE.Vector3(Math.sin(a) * k * RAYONS.x, Math.cos(a) * k * RAYONS.y + (v < 0 ? v * v * 26 : 0), v * RAYONS.z); };
  const rangs: THREE.Matrix4[] = [], teintes: THREE.Color[] = [];
  for (let j = 0; j < 58; j++) {
    const v = lerp(.985, -.9, j / 57), nb = Math.max(8, Math.round(96 * demiProfil(v)));
    for (let i = 0; i < nb; i++) {
      const a = ((i + (j % 2) * .5) / nb - .5) * Math.PI * 1.5;
      const s = S(v, a), avant = S(Math.min(.998, v + .02), a), cote = S(v, a + .03);
      const axeZ = avant.clone().sub(s).normalize(), axeX = cote.sub(s).normalize(), n = new THREE.Vector3().crossVectors(axeZ, axeX).normalize();
      axeX.crossVectors(n, axeZ).normalize();
      const M = new THREE.Matrix4().makeBasis(axeX, n, axeZ);
      M.multiply(new THREE.Matrix4().makeRotationX(.1 + r() * .08));
      M.scale(new THREE.Vector3(11.5 + r() * 2.5, 17, 20 + r() * 5)); M.setPosition(s.addScaledVector(n, .5));
      rangs.push(M); teintes.push(c.set(GRIS[Math.floor(r() * 4)]).offsetHSL(0, 0, (r() - .5) * .1).clone());
    }
  }
  const dos = instances(rangs.length);
  rangs.forEach((M, i) => { dos.setMatrixAt(i, M); dos.setColorAt(i, teintes[i]); });
  racine.add(dos);
  // queue
  const queue = instances(22);
  for (let i = 0; i < 22; i++) {
    const bande = i >= 11, k = (i % 11) - 5, cap = -k * 4.6 * Math.PI / 180, l = bande ? 58 : 205;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(.06, cap, 0)), o = new THREE.Vector3(k * 9, 26 + (5 - Math.abs(k)) * 1.4 + (bande ? 3 : 0), -232);
    if (bande) o.add(new THREE.Vector3(0, 0, -146).applyQuaternion(q));
    queue.setMatrixAt(i, new THREE.Matrix4().compose(o, q, new THREE.Vector3(38, 26, l))); queue.setColorAt(i, c.set(bande ? '#262b3a' : '#8590a6'));
  }
  racine.add(queue);
  // cou : tube recalculé à chaque image entre le poitrail et la tête, couvert de plumes irisées
  const NA = 26, NT = 30, cou = new THREE.BufferGeometry(), posCou = new Float32Array((NA + 1) * (NT + 1) * 3), colCou = new Float32Array(posCou.length), idx: number[] = [];
  const irise = (v: number, a: number) => c.set('#3f8f78').lerp(new THREE.Color('#7a4f9e'), clamp(.5 + .6 * Math.sin(v * 5 + a * 1.6))).lerp(new THREE.Color('#66738c'), smooth(.72, 1, v)).lerp(new THREE.Color('#8f9bb0'), smooth(.2, 0, v));
  for (let j = 0; j <= NT; j++) for (let i = 0; i <= NA; i++) { irise(j / NT, i / NA * 6.283).toArray(colCou, (j * (NA + 1) + i) * 3); if (j < NT && i < NA) { const a = j * (NA + 1) + i; idx.push(a, a + 1, a + NA + 1, a + 1, a + NA + 2, a + NA + 1); } }
  cou.setAttribute('position', new THREE.BufferAttribute(posCou, 3)); cou.setAttribute('color', new THREE.BufferAttribute(colCou, 3)); cou.setIndex(idx);
  const mCou = new THREE.Mesh(cou, plastic('#ffffff', {rough: .55})); mCou.frustumCulled = false; mCou.castShadow = mCou.receiveShadow = true; racine.add(mCou);
  const RC = 17, PC = 22, plumesCou = instances(RC * PC);
  (plumesCou.material as THREE.MeshStandardMaterial).roughness = .45;
  for (let j = 0; j < RC; j++) for (let i = 0; i < PC; i++) plumesCou.setColorAt(j * PC + i, irise((j + .5) / RC, i / PC * 6.283).offsetHSL(0, 0, (r() - .5) * .07));
  racine.add(plumesCou);
  // tête
  const tete = group(racine), crane = add(tete, once('crane', () => shaded(new THREE.SphereGeometry(1, 40, 30), .15)), plastic('#66738c', {rough: .7}));
  crane.scale.set(38, 38, 43);
  const plumesTete = instances(150);
  for (let i = 0; i < 150; i++) {
    const v = lerp(.6, -.95, i / 149), a = i * 2.39996, k = Math.sqrt(1 - v * v), n = new THREE.Vector3(Math.cos(a) * k, Math.sin(a) * k, v), z = new THREE.Vector3(0, 0, 1).addScaledVector(n, -n.z).normalize(), x = new THREE.Vector3().crossVectors(n, z);
    const M = new THREE.Matrix4().makeBasis(x, n, z).multiply(new THREE.Matrix4().makeRotationX(.08)); M.scale(new THREE.Vector3(15, 7, 20)); M.setPosition(n.x * 38.4, n.y * 38.4, n.z * 43.4);
    if (Math.abs(n.x) > .55 && n.z > -.1) M.scale(new THREE.Vector3(.001, .001, .001)); // la place des yeux
    plumesTete.setMatrixAt(i, M); plumesTete.setColorAt(i, c.set('#66738c').offsetHSL(0, 0, (r() - .5) * .06));
  }
  tete.add(plumesTete);
  // bec : deux mandibules et la cire blanche
  const cone = (cle: string, l: number, rx: number, ry: number, courbe: number) => once(cle, () => {
    const g = new THREE.SphereGeometry(1, 28, 20), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const z = (q.getZ(i) + 1) / 2, k = Math.sqrt(1 - z ** 1.7) * (z < .06 ? z / .06 : 1), h = Math.hypot(q.getX(i), q.getY(i)) || 1; q.setXYZ(i, q.getX(i) / h * rx * k, q.getY(i) / h * ry * k - courbe * z * z, z * l); }
    g.computeVertexNormals(); return shaded(g, .15);
  });
  const haut = group(tete, 0, -7, 32), bas = group(tete, 0, -12, 32);
  add(haut, cone('becH', 50, 12, 9, 9), plastic('#565d70', {rough: .6}));
  add(bas, cone('becB', 40, 9.5, 5.5, 2), plastic('#474d5e', {rough: .6}));
  add(tete, ball(1), plastic('#8e2230', {rough: .9}), 0, -10, 44).scale.set(8.6, 3.4, 26); // fond du bec
  add(bas, ball(5), plastic('#e0616f'), 0, 2.5, 14).scale.set(1, .4, 3.4);
  for (const s of [-1, 1]) add(haut, ball(7.6), plastic('#f3f0ea', {rough: .8}), s * 5, 7.2, 9).scale.set(1, .8, 1.45);
  // yeux : cernes, iris orange, pupille, reflet, paupières
  const paupieres: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const o = group(tete, s * 28.5, 9, 24); o.rotation.y = s * 50 * Math.PI / 180;
    const disque = (rr: number, z: number, mat: THREE.Material, x = 0, y = 0) => { const d = add(o, ball(1), mat, x, y, z); d.scale.set(rr, rr, rr * .32); d.castShadow = false; return d; };
    disque(14.5, 0, plastic('#d9c9c4', {rough: .9})); disque(12, 1.8, plastic('#ff8a1f', {rough: .25})); disque(6.6, 4.6, plastic('#14131a', {rough: .15}));
    disque(2.4, 6.6, new THREE.MeshBasicMaterial({color: '#ffffff'}), 2.6, 3);
    const forme = group(o, 0, 0, .2); forme.scale.set(15.4, 15.4, 8.6);
    paupieres.push(add(forme, once('paupiere', () => shaded(new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), .1)), plastic('#7c889f', {rough: .8})));
  }
  // ailes
  const ailes = [1, -1].map((s) => { const a = creerAile(); a.epaule.position.set(s * 128, 26, 118); const m = group(racine); m.scale.x = s; a.epaule.position.x = 128; m.add(a.epaule); return a; });

  const A = new THREE.Vector3(0, -8, 208), courbe = new THREE.CatmullRomCurve3([A, new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), O = new THREE.Vector3(), V = new THREE.Vector3(), M = new THREE.Matrix4(), W = new THREE.Vector3();
  return {
    racine,
    poser: (q: PosePigeon) => {
      const d = Math.PI / 180;
      tete.position.set(q.tete[0] - CENTRE.x, q.tete[1] - CENTRE.y, q.tete[2] - CENTRE.z);
      tete.rotation.set(q.tangage * d, q.cap * d, (q.roulis ?? 0) * d, 'YXZ');
      haut.rotation.x = -q.bec * 14 * d; bas.rotation.x = q.bec * 26 * d;
      for (const x of paupieres) x.rotation.x = lerp(-50, 90, q.paupiere) * d;
      for (const [i, a] of ailes.entries()) a.poser(q.ailes, q.battement, q.battement * .55 + i * 0);
      // cou en S
      const H = tete.position;
      V.set(0, -1, 0); // sortie du crâne, vers le bas
      courbe.points[1].lerpVectors(A, H, .4).add(W.set(0, -6, 34));
      courbe.points[2].lerpVectors(A, H, .78).add(W.set(0, -8, 10));
      courbe.points[3].copy(H).addScaledVector(V, 12);
      const rayon = (v: number) => lerp(76, 33, smooth(0, 1, v) * .75 + v * .25), pt = (v: number, a: number, k = 1) => {
        courbe.getPoint(v, O); courbe.getTangent(v, T); N.set(1, 0, 0).addScaledVector(T, -T.x).normalize(); B.crossVectors(T, N);
        return O.addScaledVector(N, Math.cos(a) * rayon(v) * k).addScaledVector(B, Math.sin(a) * rayon(v) * k);
      };
      for (let j = 0; j <= NT; j++) for (let i = 0; i <= NA; i++) pt(j / NT, i / NA * Math.PI * 2).toArray(posCou, (j * (NA + 1) + i) * 3);
      cou.attributes.position.needsUpdate = true; cou.computeVertexNormals();
      for (let j = 0; j < RC; j++) for (let i = 0; i < PC; i++) {
        const v = (j + .6) / RC, a = (i + (j % 2) * .5) / PC * Math.PI * 2, w = Math.PI * 2 * rayon(v) / PC * 1.55;
        pt(v, a); V.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)).normalize(); W.copy(T); const X = new THREE.Vector3().crossVectors(V, W);
        M.makeBasis(X, V, W).multiply(new THREE.Matrix4().makeRotationX(.12)); M.scale(new THREE.Vector3(w, 14, w * 1.45)); M.setPosition(O.addScaledVector(V, .8)); plumesCou.setMatrixAt(j * PC + i, M);
      }
      plumesCou.instanceMatrix.needsUpdate = true;
      racine.updateMatrixWorld(true);
    },
  };
};

/** mer de nuages : boules aplaties, regroupées par paquets */
export const creerNuages = (n = 150, graine = 4) => {
  const r = rng(graine), m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 1}), n * 5), M = new THREE.Matrix4();
  m.receiveShadow = false; m.frustumCulled = false;
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = 260 + Math.sqrt(r()) * 2600, x = Math.cos(a) * d, z = Math.sin(a) * d, t = 60 + r() * 110;
    for (let k = 0; k < 5; k++) { const s = t * (.6 + r() * .6); M.compose(new THREE.Vector3(x + (k - 2) * t * .75, (r() - .5) * 24, z + (r() - .5) * t), new THREE.Quaternion(), new THREE.Vector3(s, s * .5, s * .85)); m.setMatrixAt(i * 5 + k, M); }
  }
  return m;
};
