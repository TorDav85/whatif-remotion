import React from 'react';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {marcStudio} from '../figurine/studio';
import {paint} from '../figurine/kit';
import {programs} from '../moteur/Engine';
import {FilmBlocs} from './FilmBlocs';

export const TOUR = 180;
const programme = 'studio.marc';
const precharger = async () => {};

programs.add(programme, ({scene, renderer, camera}, options) => {
  const nom = String(options.modele);
  const {root} = marcStudio(nom);
  const plateau = new THREE.Group();
  plateau.add(root);
  if (nom === 'Marc-basket') root.position.x = .25;
  scene.add(plateau);
  scene.background = new THREE.Color('#ffffff');
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  scene.environment = pmrem.fromScene(studio, .05).texture;
  studio.dispose();
  pmrem.dispose();
  scene.environmentIntensity = .48;
  const cle = new THREE.DirectionalLight('#ffffff', 2.15);
  cle.position.set(-5, 9, 6);
  cle.target.position.set(0, 2.7, 0);
  cle.castShadow = true;
  cle.shadow.mapSize.set(2048, 2048);
  Object.assign(cle.shadow.camera, {left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 20});
  cle.shadow.camera.updateProjectionMatrix();
  cle.shadow.normalBias = .008;
  cle.shadow.bias = -.00025;
  cle.shadow.radius = 5;
  const contour = new THREE.DirectionalLight('#ffffff', 2.2);
  contour.position.set(4, 5, -4);
  scene.add(cle, cle.target, contour, new THREE.HemisphereLight('#ffffff', '#e4e6ed', .89));
  const contact = paint(256, 256, (g) => {
    const d = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    d.addColorStop(0, 'rgba(24,22,32,.38)');
    d.addColorStop(.51, 'rgba(24,22,32,.14)');
    d.addColorStop(1, 'rgba(24,22,32,0)');
    g.fillStyle = d;
    g.fillRect(0, 0, 256, 256);
  });
  const mat = new THREE.MeshBasicMaterial({map: contact, transparent: true, depthWrite: false, toneMapped: false});
  for (const x of [-.54, .54]) {
    const ombre = new THREE.Mesh(new THREE.PlaneGeometry(2.56, 2.15), mat);
    ombre.rotation.x = -Math.PI / 2;
    ombre.position.set(x, -.003, .13);
    root.add(ombre);
  }
  camera.fov = 16.3;
  camera.position.set(0, 5.46, 22);
  camera.lookAt(0, 2.72, 0);
  camera.updateProjectionMatrix();
  return (frame) => {plateau.rotation.y = -2 * Math.PI * frame / TOUR;};
});

export const MarcVinyle: React.FC<{modele: string}> = ({modele}) => (
  <FilmBlocs key={modele} programme={programme} options={{modele}} precharger={precharger} />
);
