// Efface un décor derrière une ligne qui avance : la matière se découpe en cubes et brille au bord, puis il n'y a plus rien.
// Tout se calcule à partir de la position dans la scène : la même image donne toujours le même découpage.
import * as THREE from 'three';
import {rng} from '../figurine/kit';

export type Effacement = {/** sens du bord qui avance, en x et z */ vers: [number, number]; /** le décor en deçà de ce seuil a disparu */ seuil: number; /** épaisseur du bord en cubes */ bande?: number; /** côté d'un cube */ cube?: number};
type Uniformes = {uSens: {value: THREE.Vector2}; uSeuil: {value: number}; uBande: {value: number}; uCube: {value: number}};

const branche = (m: THREE.Material, u: Uniformes, lueur: boolean) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvMonde = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vMonde; uniform vec2 uSens; uniform float uSeuil, uBande, uCube;
float aleaCube(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float resteCube() { vec3 c = floor((vMonde + .013) / uCube); return dot((c.xz + .5) * uCube, uSens) - uSeuil - aleaCube(c + 57.) * uBande; }`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat reste = resteCube(); if (reste < 0.) discard;');
    if (lueur) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat bordCube = 1. - smoothstep(0., uBande * .55, reste); totalEmissiveRadiance += vec3(.05, .62, 1.25) * bordCube * bordCube; diffuseColor.rgb *= 1. - .6 * bordCube;');
  };
  m.customProgramCacheKey = () => 'effacer' + lueur;
};

/** rend `racine` effaçable. Les matières plastiques sont partagées avec les figurines : elles sont copiées avant d'être modifiées. */
export const rendreEffacable = (...racines: THREE.Object3D[]) => {
  const u: Uniformes = {uSens: {value: new THREE.Vector2(1, 0)}, uSeuil: {value: -1e7}, uBande: {value: 1}, uCube: {value: 1}};
  const copies = new Map<THREE.Material, THREE.Material>();
  const traite = (m: THREE.Material) => {
    if (!copies.has(m)) { const c = (m as THREE.MeshStandardMaterial).vertexColors ? m.clone() : m; branche(c, u, 'emissive' in c); copies.set(m, c); }
    return copies.get(m)!;
  };
  const ombre = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking}); branche(ombre, u, false);
  for (const r of racines) r.traverse((o) => { const x = o as THREE.Mesh; if (!x.isMesh) return; x.material = Array.isArray(x.material) ? x.material.map(traite) : traite(x.material); x.customDepthMaterial = ombre; });
  return (e: Effacement | null) => {
    u.uSeuil.value = e?.seuil ?? -1e7;
    if (e) { u.uSens.value.set(...e.vers); u.uBande.value = e.bande ?? 4; u.uCube.value = e.cube ?? .7; }
  };
};

/** cubes qui s'envolent du bord ; `bord(t)` donne le centre du bord à l'instant t */
export const creerDebris = (n = 220) => {
  const teintes = ['#efd9b4', '#f3c9b0', '#e9675a', '#ffffff', '#c4bcae', '#5fc7ff', '#7cc65e', '#ffc928'];
  const o = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({roughness: .6}), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < n; i++) o.setColorAt(i, c.set(teintes[i % teintes.length]));
  o.frustumCulled = false; o.castShadow = true; o.visible = false;
  return {objet: o, jouer: (t: number, bord: (t: number) => [number, number, number], etale: [number, number, number], {taille = .7, vie = 1.1, elan = 7, recul = [0, 0] as [number, number]} = {}) => {
    o.visible = true;
    for (let i = 0; i < n; i++) {
      const phase = i / n * vie, cycle = Math.floor((t - phase) / vie), ne = cycle * vie + phase, age = t - ne, r = rng(i * 131 + (cycle + 9) * 7919 + 1), [x, y, z] = bord(ne), k = age / vie;
      p.set(x + (r() - .5) * etale[0] + recul[0] * age, y + r() * etale[1] + elan * age * (.5 + r()), z + (r() - .5) * etale[2] + recul[1] * age);
      q.setFromEuler(e.set(r() * 6 + age * 4, r() * 6 + age * 3, 0)); s.setScalar(taille * (.5 + r()) * Math.max(.001, 1 - k * k));
      o.setMatrixAt(i, m.compose(p, q, s));
    }
    o.instanceMatrix.needsUpdate = true;
  }};
};

/** le vide : plaque claire quadrillée, à l'infini */
export const creerVide = (pas: number, y: number) => {
  const t = document.createElement('canvas'); t.width = t.height = 256; const g = t.getContext('2d')!;
  g.fillStyle = '#eef5fd'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#a9c9ec'; g.lineWidth = 5; g.strokeRect(0, 0, 256, 256); g.strokeStyle = '#d3e3f5'; g.lineWidth = 2; g.strokeRect(128, -4, 200, 264); g.strokeRect(-4, 128, 264, 200);
  const map = new THREE.CanvasTexture(t), L = 24000; map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(L / pas, L / pas); map.anisotropy = 16;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(L, L).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map, roughness: .95})); o.position.y = y; o.receiveShadow = true;
  return o;
};
