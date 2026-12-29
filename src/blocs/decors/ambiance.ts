// Lumière, ciel et brume communs à tous les décors blocs. Une seule scène : l'ambiance change à chaque plan.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {rng} from '../figurine/kit';
import {buildSky} from '../moteur/looks/sky';

export type Ambiance = {
  haut: string; horizon: string; brume: string; hauteur: number; nuages: number; nuageClair: string; nuageSombre: string;
  densite: number; ciel: string; sol: string; remplissage: number; soleil: string; force: number; de: [number, number, number];
  reflet: number; etoiles: number; nuit: number;
};
export const AMBIANCES = {
  jour: {haut: '#4aa3ee', horizon: '#bfe4ff', brume: '#d6eefc', hauteur: .5, nuages: .42, nuageClair: '#ffffff', nuageSombre: '#dbeaf6', densite: .00011, ciel: '#eaf5ff', sol: '#c9b79a', remplissage: 1.0, soleil: '#fff0d8', force: 2.0, de: [-.55, .8, .5], reflet: .35, etoiles: 0, nuit: 0},
  matin: {haut: '#5fb0f0', horizon: '#ffd9ae', brume: '#ffd3a4', hauteur: .3, nuages: .36, nuageClair: '#fff6ea', nuageSombre: '#f3cdb6', densite: .00014, ciel: '#fff0e2', sol: '#cfae92', remplissage: .95, soleil: '#ffd9a4', force: 2.1, de: [-.7, .5, .55], reflet: .34, etoiles: 0, nuit: 0},
  soir: {haut: '#5d5aa8', horizon: '#ffa36b', brume: '#ffb27a', hauteur: .4, nuages: .45, nuageClair: '#ffd0a0', nuageSombre: '#b0688f', densite: .0002, ciel: '#ffd2b8', sol: '#8c6a72', remplissage: 1.05, soleil: '#ffb06a', force: 2.6, de: [-.75, .38, .5], reflet: .3, etoiles: 0, nuit: .75},
  nuit: {haut: '#0a1236', horizon: '#33437f', brume: '#33437f', hauteur: .55, nuages: .34, nuageClair: '#5a6bab', nuageSombre: '#232f63', densite: .00012, ciel: '#8fa4ee', sol: '#3a3658', remplissage: 1.0, soleil: '#bcd0ff', force: 1.55, de: [-.5, .7, .55], reflet: .2, etoiles: 1, nuit: 1},
  interieur: {haut: '#0a1236', horizon: '#33437f', brume: '#33437f', hauteur: .55, nuages: .3, nuageClair: '#5a6bab', nuageSombre: '#232f63', densite: 0, ciel: '#ffe9cf', sol: '#8a6a55', remplissage: .95, soleil: '#ffd9a8', force: .9, de: [-.45, .8, .6], reflet: .3, etoiles: 1, nuit: 1},
} satisfies Record<string, Ambiance>;
export type NomAmbiance = keyof typeof AMBIANCES;

export const creerAmbiance = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, lampes = 3) => {
  const ciel = buildSky({top: '#ffffff', horizon: '#ffffff', gradientHeight: .5, haze: '#ffffff', hazeHeight: .04, cloudLight: '#ffffff', cloudDark: '#cccccc', cloudCover: .4, cloudScale: 1, cloudSeed: 3});
  const u = (ciel.material as THREE.ShaderMaterial).uniforms;
  scene.add(ciel);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .05).texture;
  const hemi = new THREE.HemisphereLight();
  const soleil = new THREE.DirectionalLight();
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048);
  soleil.shadow.radius = 4;
  scene.add(hemi, soleil, soleil.target);
  const brume = new THREE.FogExp2('#ffffff', 0);
  scene.fog = brume;
  // les lampes sont toujours présentes (éteintes) : le nombre de lumières ne change jamais, donc aucun shader n'est recompilé
  const points = Array.from({length: lampes}, () => { const p = new THREE.PointLight('#ffc27a', 0, 60, 1.6); scene.add(p); return p; });
  // étoiles et lune : elles suivent la caméra
  const voute = new THREE.Group();
  const pos: number[] = [], alea = rng(12);
  for (let i = 0; i < 700; i++) {
    const a = alea() * 6.283, y = .04 + .96 * alea(), r = Math.sqrt(1 - y * y);
    pos.push(Math.cos(a) * r * 8000, y * 8000, Math.sin(a) * r * 8000);
  }
  const etoiles = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), new THREE.PointsMaterial({color: '#dfe7ff', size: 3.2, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false}));
  const lune = new THREE.Mesh(new THREE.CircleGeometry(430, 48), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff3d2').multiplyScalar(1.15), fog: false, depthWrite: false}));
  voute.add(etoiles, lune);
  voute.traverse((o) => { o.frustumCulled = false; o.renderOrder = -900; });
  scene.add(voute);

  return {
    points, soleil, hemi, lune,
    /** `centre` et `etendue` : zone couverte par les ombres portées */
    regler: (a: Ambiance, camera: THREE.Camera, centre: THREE.Vector3, etendue: number, luneVers: [number, number, number] = [-.3, .32, 1]) => {
      (u.uTop.value as THREE.Color).set(a.haut); (u.uHorizon.value as THREE.Color).set(a.horizon); (u.uHaze.value as THREE.Color).set(a.brume);
      (u.uCloudLight.value as THREE.Color).set(a.nuageClair); (u.uCloudDark.value as THREE.Color).set(a.nuageSombre);
      u.uGradientHeight.value = a.hauteur; u.uCover.value = a.nuages;
      brume.color.set(a.brume); brume.density = a.densite;
      hemi.color.set(a.ciel); hemi.groundColor.set(a.sol); hemi.intensity = a.remplissage;
      soleil.color.set(a.soleil); soleil.intensity = a.force;
      soleil.position.set(...a.de).normalize().multiplyScalar(etendue * 3).add(centre);
      soleil.target.position.copy(centre); soleil.target.updateMatrixWorld();
      const c = soleil.shadow.camera;
      if (c.right !== etendue) { Object.assign(c, {left: -etendue, right: etendue, top: etendue, bottom: -etendue, near: etendue * .05, far: etendue * 7}); c.updateProjectionMatrix(); }
      soleil.shadow.bias = -.0004; soleil.shadow.normalBias = etendue * .0022;
      scene.environmentIntensity = a.reflet;
      voute.visible = a.etoiles > 0; voute.position.copy(camera.position);
      lune.position.set(...luneVers).normalize().multiplyScalar(7000); lune.lookAt(camera.position);
    },
  };
};
