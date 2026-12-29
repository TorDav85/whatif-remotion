// La lune : une boule de rayon 1 dont le visage regarde vers +z. Aucun élément n'est touché par la brume.
import * as THREE from 'three';
import {clamp, lerp, once, paint, rng} from '../../blocs/figurine/kit';

export type Humeur = {
  /** −1 triste … 1 grand sourire */ sourire: number; /** 0 fermée … 1 béante */ ouvert: number; /** demi-largeur de la bouche, .1 … .42 */ large: number;
  /** épaisseur des lèvres */ levres: number; /** rouge à lèvres, 0 … 1 */ rouge: number;
  paupiere: number; /** paupière droite (celle à l'écran à droite), par défaut comme l'autre */ clin?: number; regard: [number, number];
  /** −1 inquiets … 1 fâchés */ sourcils: number; joues: number; /** la boule entière rougit */ rougit: number;
  /** larme au bord de l'œil, 0 … 1 */ larme: number; /** crêpes sur la tête */ crepes: number;
};
export const HUMEUR: Humeur = {sourire: .25, ouvert: 0, large: .2, levres: .028, rouge: 0, paupiere: .12, regard: [0, 0], sourcils: 0, joues: .35, rougit: 0, larme: 0, crepes: 0};

const mat = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({color, roughness: .75, metalness: 0, fog: false, ...o});
/** point de la boule vu de face en (x, y) */
const face = (x: number, y: number, k = 1, v = new THREE.Vector3()) => v.set(x, y, Math.sqrt(Math.max(.02, 1 - x * x - y * y))).multiplyScalar(k);

const peau = () => paint(2048, 1024, (g, l, h) => {
  g.fillStyle = '#fff0c9'; g.fillRect(0, 0, l, h);
  const r = rng(31);
  for (let i = 0; i < 26; i++) { const x = r() * l, y = h * (.15 + .7 * r()), t = 60 + r() * 150; for (const dx of [-l, 0, l]) { const d = g.createRadialGradient(x + dx, y, 0, x + dx, y, t); d.addColorStop(0, 'rgba(232,205,150,.5)'); d.addColorStop(1, 'rgba(232,205,150,0)'); g.fillStyle = d; g.fillRect(x + dx - t, y - t, 2 * t, 2 * t); } }
});
const crepeMap = () => paint(512, 512, (g, l) => {
  g.fillStyle = '#e9b45e'; g.fillRect(0, 0, l, l);
  const r = rng(8);
  for (let i = 0; i < 150; i++) { g.fillStyle = r() > .45 ? 'rgba(176,101,34,.5)' : 'rgba(255,224,150,.5)'; g.beginPath(); g.ellipse(r() * l, r() * l, 6 + r() * 24, 5 + r() * 18, r() * 3, 0, 7); g.fill(); }
});
/** crêpe souple de rayon 1, bords ondulés ; `tombe` : affaissement des bords */
export const crepe = (tombe = .08, brume = true) => {
  const g = new THREE.SphereGeometry(1, 72, 12, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), a = Math.atan2(z, x); p.setXYZ(i, x * (1 + .05 * Math.sin(a * 5)), -tombe * d ** 2.4 + .05 * d ** 6 * Math.sin(a * 6 + 1), z * (1 + .05 * Math.sin(a * 5))); }
  const uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) * .45, .5 + p.getZ(i) * .45);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({map: once('crepeMap', crepeMap), roughness: .7, side: THREE.DoubleSide, fog: brume, emissive: '#ffffff', emissiveMap: once('crepeMap', crepeMap), emissiveIntensity: .38}));
  m.castShadow = m.receiveShadow = true;
  return m;
};
/** crêpe drapée sur la boule : calotte de rayon `r`, demi-ouverture `a` */
const beret = (r: number, a: number, graine: number) => {
  const g = new THREE.SphereGeometry(1, 64, 14, 0, Math.PI * 2, 0, 1), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const v = Math.acos(clamp(p.getY(i), -1, 1)), u = Math.atan2(p.getZ(i), p.getX(i)), t = v * a * (1 + .07 * Math.sin(u * 5 + graine) + .04 * Math.sin(u * 8)), k = r + .012 * v ** 4 * (1 + Math.sin(u * 7 + graine * 2));
    p.setXYZ(i, Math.cos(u) * Math.sin(t) * k, Math.cos(t) * k, Math.sin(u) * Math.sin(t) * k); uv.setXY(i, .5 + Math.cos(u) * v * .45, .5 + Math.sin(u) * v * .45);
  }
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({map: once('crepeMap', crepeMap), roughness: .7, side: THREE.DoubleSide, fog: false, emissive: '#e9b45e', emissiveIntensity: .14}));
};
export const goutte = () => {
  const pts = Array.from({length: 25}, (_, i) => { const v = i / 24; return new THREE.Vector2(Math.max(0, Math.sin(Math.PI * v ** .62) * (1 - v * .55)) * .62, v * 2.1 - .75); });
  return new THREE.Mesh(new THREE.LatheGeometry(pts, 28), new THREE.MeshStandardMaterial({color: '#7fd0ff', roughness: .08, emissive: '#2f8fe0', emissiveIntensity: .45, fog: false}));
};

export const creerLune = () => {
  const racine = new THREE.Group(), tete = new THREE.Group(); racine.add(tete);
  const map = peau(), mPeau = mat('#ffffff', {map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .28, roughness: .95});
  const mets = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material) => { const x = new THREE.Mesh(g, m); p.add(x); return x; };
  mets(tete, new THREE.SphereGeometry(1, 96, 64), mPeau);
  // cratères : bourrelet et fond, hors du visage
  const mFond = mat('#e2c68d', {emissive: '#e2c68d', emissiveIntensity: .28}), mBord = mat('#fff3d2', {emissive: '#fff0c9', emissiveIntensity: .3});
  for (const [x, y, r, dos] of [[-.62, .56, .15, 0], [.72, .42, .1, 0], [.06, .8, .11, 0], [-.84, -.2, .09, 0], [.74, -.44, .13, 0], [-.52, -.72, .1, 0], [.24, -.86, .08, 0], [-.3, .74, .055, 0], [.88, .06, .06, 0], [.3, .3, .24, 1], [-.4, -.1, .17, 1], [.2, -.5, .2, 1], [-.3, .6, .13, 1]] as [number, number, number, number][]) {
    const g = new THREE.Group(), p = face(x, y); if (dos) p.z *= -1;
    g.position.copy(p).multiplyScalar(1 - r * r * .42); g.lookAt(p.clone().multiplyScalar(3)); tete.add(g);
    mets(g, new THREE.TorusGeometry(r, r * .2, 12, 40), mBord).scale.z = .55;
    mets(g, new THREE.SphereGeometry(r, 30, 12), mFond).scale.z = .16;
  }
  // yeux
  const mBlanc = mat('#ffffff', {emissive: '#ffffff', emissiveIntensity: .3, roughness: .3}), mIris = mat('#2f7be0', {emissive: '#2f7be0', emissiveIntensity: .3, roughness: .2}), mPup = mat('#15131c', {roughness: .12}), mRef = new THREE.MeshBasicMaterial({color: '#ffffff', fog: false}), mPaup = mat('#c9a7e8', {emissive: '#b48fe0', emissiveIntensity: .25}), mCil = new THREE.MeshBasicMaterial({color: '#33233a', fog: false});
  const boule = new THREE.SphereGeometry(1, 36, 24), dome = new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const yeux = [-1, 1].map((s) => {
    const o = new THREE.Group(), p = face(s * .33, .16); o.position.copy(p).multiplyScalar(.985); o.lookAt(p.clone().multiplyScalar(3)); tete.add(o);
    mets(o, boule, mBlanc).scale.set(.17, .215, .06);
    const iris = new THREE.Group(); o.add(iris);
    const i = mets(iris, boule, mIris); i.scale.set(.112, .125, .03); i.position.z = .045;
    const q = mets(iris, boule, mPup); q.scale.set(.068, .078, .022); q.position.z = .06;
    for (const [x, y, r] of [[.035, .045, .03], [-.03, -.04, .014]]) { const f = mets(iris, boule, mRef); f.scale.set(r, r, .01); f.position.set(x, y, .078); }
    const forme = new THREE.Group(); forme.scale.set(.186, .232, .1); o.add(forme);
    const lid = new THREE.Group(); forme.add(lid); mets(lid, dome, mPaup);
    for (const a of [-52, -30, -8, 14, 36, 56]) { const c = a * Math.PI / 180, d = new THREE.Vector3(Math.sin(c), 0, Math.cos(c)); mets(lid, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(d.clone().multiplyScalar(.97), d.clone().multiplyScalar(1.3), d.clone().multiplyScalar(1.5).add(new THREE.Vector3(Math.sin(c) * .12, .3, 0))), 8, .035, 6), mCil); }
    const sourcil = new THREE.Group(); const b = face(s * .33, .47); sourcil.position.copy(b).multiplyScalar(1.012); sourcil.lookAt(b.clone().multiplyScalar(3)); tete.add(sourcil);
    mets(sourcil, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.13, -.015, -.01), new THREE.Vector3(0, .05, .015), new THREE.Vector3(.13, -.015, -.01)), 16, .021, 8), mCil);
    return {s, iris, lid, sourcil};
  });
  // joues, nez, bouche
  const mJoue = mat('#ff7f9b', {transparent: true, opacity: .5, emissive: '#ff7f9b', emissiveIntensity: .3, depthWrite: false});
  for (const s of [-1, 1]) { const j = mets(tete, boule, mJoue), p = face(s * .56, -.16); j.position.copy(p).multiplyScalar(.985); j.lookAt(p.clone().multiplyScalar(3)); j.scale.set(.15, .1, .03); }
  const nez = mets(tete, boule, mBord); nez.position.copy(face(0, -.05)); nez.scale.set(.055, .045, .05);
  const mLev = mat('#c98a72'), mBouche = mat('#6d1426', {side: THREE.DoubleSide, roughness: .9}), mLangue = mat('#e0616f');
  const haut = mets(tete, new THREE.BufferGeometry(), mLev), bas = mets(tete, new THREE.BufferGeometry(), mLev), creux = mets(tete, new THREE.BufferGeometry(), mBouche), langue = mets(tete, boule, mLangue);
  const coins = [-1, 1].map(() => mets(tete, boule, mLev));
  const larmes = [-1, 1].map((s) => { const g = goutte(); const p = face(s * .37, -.1); g.position.copy(p).multiplyScalar(1.03); g.lookAt(p.clone().multiplyScalar(3)); tete.add(g); return g; });
  const crepes = Array.from({length: 7}, (_, i) => { const c = beret(1.025 + i * .034, .64 + (i % 3) * .03, i); const g = new THREE.Group(); g.add(c); c.rotation.y = i * 1.3; g.rotation.set(.27 + .03 * (i % 2), 0, .34 - .04 * (i % 3)); tete.add(g); return g; });
  // halo
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: paint(256, 256, (g) => { g.clearRect(0, 0, 256, 256); const d = g.createRadialGradient(128, 128, 40, 128, 128, 128); d.addColorStop(0, 'rgba(255,236,190,.85)'); d.addColorStop(.35, 'rgba(255,226,170,.28)'); d.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = d; g.fillRect(0, 0, 256, 256); }), transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending}));
  halo.scale.setScalar(3.6); halo.position.z = -.4; halo.renderOrder = -500; racine.add(halo);
  racine.traverse((o) => { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; });

  const levre = (m: THREE.Mesh, f: (u: number) => [number, number], e: number, bombe: number) => {
    m.geometry.dispose();
    const pts = Array.from({length: 17}, (_, i) => face(...f(i / 8 - 1), 1.005)), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 1, 12), p = g.attributes.position, c = new THREE.Vector3(), o = new THREE.Vector3(), courbe = new THREE.CatmullRomCurve3(pts);
    for (let i = 0; i <= 40; i++) { courbe.getPointAt(i / 40, o); const r = e * (.32 + .68 * Math.sin(Math.PI * i / 40) ** .7) * bombe; for (let j = 0; j <= 12; j++) { const k = i * 13 + j; c.fromBufferAttribute(p, k).sub(o).multiplyScalar(r).add(o); p.setXYZ(k, c.x, c.y, c.z); } }
    g.computeVertexNormals(); m.geometry = g;
  };
  const blanc = new THREE.Color('#ffffff'), rose = new THREE.Color('#ff6f7c'), c1 = new THREE.Color();
  return {
    racine,
    humeur: (q: Partial<Humeur> = {}) => {
      const h = {...HUMEUR, ...q};
      for (const y of yeux) {
        const p = y.s > 0 ? h.clin ?? h.paupiere : h.paupiere;
        y.lid.rotation.x = lerp(-52, 88, clamp(p)) * Math.PI / 180;
        y.iris.position.set(h.regard[0] * .055, h.regard[1] * .075, 0);
        y.sourcil.rotation.z = 0; y.sourcil.children[0].rotation.z = -y.s * h.sourcils * .42 * -1; y.sourcil.children[0].position.y = -Math.abs(h.sourcils) * .01;
      }
      const y0 = -.36, L = h.large, e = h.levres * (1 + h.rouge * .5), coinY = (u: number) => y0 + h.sourire * .17 * (u * u - .42);
      const arc = (u: number) => Math.exp(-((Math.abs(u) - .26) ** 2) / .035) * .5 - Math.exp(-(u * u) / .02) * .35; // arc de Cupidon
      const fh = (u: number): [number, number] => [u * L, coinY(u) + (1 - u * u) * (h.ouvert * .07) + e * .8 * arc(u) * (.4 + h.rouge * .6) * (1 - .6 * Math.abs(h.sourire)) * clamp((L - .1) / .14)];
      const fb = (u: number): [number, number] => [u * L, coinY(u) - Math.sqrt(1 - Math.min(1, u * u)) * (h.ouvert * .3 + e * 1.1)];
      levre(haut, fh, e, 1); levre(bas, fb, e, 1.25);
      coins.forEach((x, i) => { face(...fh(i ? 1 : -1), 1.005, x.position); x.scale.setScalar(e * .5); });
      mLev.color.set('#c98a72').lerp(c1.set('#e3122f'), h.rouge); mLev.emissive.set('#e3122f'); mLev.emissiveIntensity = .22 * h.rouge; mLev.roughness = lerp(.8, .16, h.rouge);
      creux.visible = langue.visible = h.ouvert > .03;
      if (creux.visible) {
        const pos: number[] = [], idx: number[] = [], v = new THREE.Vector3();
        for (let i = 0; i <= 24; i++) { const u = i / 12 - 1; for (let j = 0; j <= 4; j++) { const a = fh(u), b = fb(u); face(a[0], lerp(a[1], b[1], j / 4), 1.003, v); pos.push(v.x, v.y, v.z); if (i < 24 && j < 4) { const k = i * 5 + j; idx.push(k, k + 1, k + 5, k + 1, k + 6, k + 5); } } }
        creux.geometry.dispose(); creux.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setIndex(idx); creux.geometry.computeVertexNormals();
        const [, yb] = fb(0); face(0, yb + h.ouvert * .06, .985, langue.position); langue.scale.set(L * .5, h.ouvert * .09, .035);
      }
      mJoue.opacity = clamp(h.joues);
      mPeau.color.copy(blanc).lerp(rose, h.rougit); mPeau.emissive.copy(blanc).lerp(rose, h.rougit); mBord.color.set('#fff3d2').lerp(rose, h.rougit * .85); mBord.emissive.copy(mBord.color); mFond.color.set('#e2c68d').lerp(c1.set('#d64a5c'), h.rougit * .8); mFond.emissive.copy(mFond.color);
      halo.material.color.copy(blanc).lerp(c1.set('#ff8a92'), h.rougit);
      larmes.forEach((x, i) => { x.visible = h.larme > .02 && i === 1; x.scale.setScalar(.115 * h.larme); });
      crepes.forEach((x, i) => { x.visible = i < h.crepes; });
    },
  };
};
