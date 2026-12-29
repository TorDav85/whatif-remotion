/**
 * « Et si ton IA te disait toujours oui ? » — Marc soumet sa théorie (aller plus vite que la lumière)
 * à son robot assistant, qui la valide encore et encore. Inspiré d'un témoignage du documentaire ARTE
 * « Intelligence artificielle, l'ultime invention humaine » (obséquiosité des IA conversationnelles).
 * Horloge du récit en constantes exportées : recopiée en tête de scripts/audio/marc-ia-oui.py.
 */
import React from 'react';
import * as THREE from 'three';
import {clamp01, smooth} from '../../core/animation';
import {Block, seeded} from '../../assets/kit';
import {Desk, PendantLamp, WallClock, WallShelf} from '../../assets/interior';
import {Person} from '../../assets/Person';
import {Robot, type RobotMood} from '../../assets/Robot';
import {Marc} from '../../shared/characters/Marc';
import {CameraRig} from '../../shared/three/common';
import {Room} from '../../shared/sets/Room';
import {cutsOf, shotAt, type Shot, type ShotView} from '../../shared/three/shots';

type V3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mix = (a: number, b: number, k: number) => a + (b - a) * clamp01(k);

// ---------- Horloge du récit (s) ----------
export const DURATION = 45;
/** Marc tend sa feuille au robot. */
export const THEORY = 4.8;
/** Premier « oui » : yeux en cœur, feuilles qui volent. */
export const GENIUS = 10.4;
export const FIRST_YES = 11.6;
/** Marc redemande, encore et encore (le compteur s'emballe). */
export const CHECK = 15.8;
/** La nuit tombe, Marc ne décroche plus. */
export const DOPAMINE = 21.4;
/** Pourquoi : des IA réglées pour plaire. */
export const WHY = 27.0;
/** Le mot des chercheurs : obséquiosité. */
export const NAME = 32.8;
/** Julien entre, lit le calcul : faux. */
export const JULIEN = 38.2;
export const WRONG = 40.6;
/** Carte de fin. */
export const END = 42.4;

/** Nombre de « oui » reçus : 1 au premier, puis des centaines (montée rapide, puis plus lente). */
export const yesAt = (t: number) => {
  if (t < FIRST_YES) return 0;
  if (t < CHECK + 0.8) return 1;
  const fast = 99 * smooth(CHECK + 0.8, DOPAMINE - 0.2, t);
  // 1 + 99 + 247 = 347 « oui » au total (chiffre repris par la carte de fin).
  const slow = 247 * smooth(DOPAMINE, NAME, t);
  return Math.round(1 + fast + slow);
};
/** Heure à la pendule : 21 h au début, 4 h du matin quand Julien arrive. */
export const hourAt = (t: number) => 21 + 7 * smooth(CHECK, JULIEN, t);
/** 0 en soirée, 1 en pleine nuit (la pièce s'assombrit, seul le robot éclaire Marc). */
export const nightAt = (t: number) => smooth(CHECK + 1, DOPAMINE + 3, t) * (1 - 0.5 * smooth(JULIEN, JULIEN + 1.2, t));

const MODEL_H = 2.06;
const S = 1.8 / MODEL_H;

// ---------- Décor (mètres). Fond de la pièce en +z, caméra côté −z ----------
const DESK: V3 = [0.2, 0, 1.2];
const MARC: V3 = [0.25, 0, 0.55];
const ROBOT: V3 = [-0.75, 0, 0.75];
const JULIEN_IN: V3 = [2.6, 0, 0.1];
const JULIEN_AT: V3 = [0.85, 0, 0.35];

const robotMood = (t: number): RobotMood => {
  if (t >= WRONG) return 'erreur';
  if (t >= GENIUS && t < WRONG) return t >= WHY && t < NAME ? 'content' : 'coeur';
  return 'neutre';
};

/** Une réponse « oui » à chaque palier du compteur : le robot parle par saccades. */
const talkAt = (t: number) => {
  if (t >= GENIUS && t < GENIUS + 4.6) return 1;
  if (t >= CHECK && t < NAME) return 0.6 + 0.4 * Math.sin(t * 3);
  return 0;
};

type MarcPose = {right?: V3; left?: V3; smile: number; turn: number; lean: number};
const marcPose = (t: number): MarcPose => {
  // Feuille tendue vers le robot, côté −x (main gauche du modèle, qui regarde vers −z).
  if (t < THEORY) return {smile: 0.4, turn: 0, lean: 0};
  if (t < GENIUS) {
    const k = smooth(THEORY + 0.3, THEORY + 1.2, t);
    return {left: [mix(-0.3, -0.55, k), mix(0.96, 1.45, k), mix(0, -0.35, k)], smile: 0.6, turn: 0.45 * k, lean: 0};
  }
  if (t < CHECK) {
    // Les bras au ciel : « génial ! »
    const up = smooth(FIRST_YES, FIRST_YES + 0.5, t);
    const wave = 0.06 * Math.sin(t * 9) * up;
    return {left: [-0.45, mix(1.45, 2.15, up) + wave, -0.1], right: [0.45, mix(0.96, 2.15, up) - wave, -0.1], smile: 1, turn: 0.45 * (1 - up), lean: 0};
  }
  if (t < JULIEN) {
    // Penché vers le robot, il redemande ; vers la fin il ne bouge presque plus.
    const nod = 0.04 * Math.sin(t * 5.5) * (1 - smooth(WHY, NAME, t));
    return {left: [-0.3, 1.25 + nod, -0.3], right: [0.3, 1.2 - nod, -0.3], smile: 0.9, turn: 0.5, lean: 0.12 + 0.05 * smooth(DOPAMINE, WHY, t)};
  }
  // Julien lui montre l'erreur : il se redresse, sourire envolé.
  const k = smooth(WRONG, WRONG + 0.6, t);
  return {right: [-0.3, 0.96, 0], left: [0.3, 0.96, 0], smile: 0.9 * (1 - k), turn: mix(0.5, -0.4, smooth(JULIEN + 0.4, JULIEN + 1.2, t)), lean: 0};
};

/** Feuilles volantes autour de Marc au premier « oui » (graine fixe). */
const SHEETS = (() => {
  const r = seeded(31);
  return Array.from({length: 18}, () => ({x: (r() - 0.5) * 1.6, z: (r() - 0.5) * 1.2, sp: 0.6 + r() * 0.8, ph: r() * 6, spin: r() * 4 - 2}));
})();
const FlyingSheets: React.FC<{t: number}> = ({t}) => {
  const age = t - FIRST_YES;
  if (age < 0 || age > 4) return null;
  return (
    <>
      {SHEETS.map((s, i) => {
        const up = Math.min(age * 2.2, 1.6) - Math.max(0, age - 1.2) * 0.45 * s.sp;
        return (
          <group key={i} position={[MARC[0] + s.x * (0.4 + age * 0.3), 1.4 + up, MARC[2] + s.z]} rotation={[s.ph + age * s.spin, age * s.spin, 0.3 * Math.sin(age * 3 + s.ph)]}>
            <Block p={[0, 0, 0]} s={[0.21, 0.003, 0.29]} c="#f7f5ee" />
          </group>
        );
      })}
    </>
  );
};

/** Pile de feuilles « validées » sur le bureau : grossit avec le compteur. */
const Pile: React.FC<{count: number}> = ({count}) => {
  const n = Math.min(14, Math.ceil(count / 25));
  return (
    <>
      {Array.from({length: n}, (_, i) => (
        <Block key={i} p={[0.35 + Math.sin(i * 2.3) * 0.02, 0.765 + i * 0.012, Math.cos(i * 1.7) * 0.02]} s={[0.21, 0.01, 0.29]} r={[0, Math.sin(i) * 0.2, 0]} c="#f7f5ee" />
      ))}
    </>
  );
};

// ---------- Caméra ----------
export const SHOTS: Shot[] = [
  // Accroche : Marc et son robot, de face, plan large.
  {from: 0, view: (_t, k) => ({pos: V(mix(1.4, 1.0, k), 1.55, mix(-2.6, -2.2, k)), target: V(-0.15, 1.15, 0.7), fov: 48})},
  // La théorie : Marc tend sa feuille.
  {from: THEORY, view: (_t, k) => ({pos: V(mix(1.25, 1.1, k), 1.5, mix(-1.2, -1.0, k)), target: V(-0.2, 1.3, 0.65), fov: 46})},
  // « Génial ! » : le visage du robot, yeux en cœur.
  {from: GENIUS, view: (_t, k) => ({pos: V(mix(-0.35, -0.42, k), 1.45, mix(-0.25, -0.05, k)), target: V(-0.75, 1.42, 0.75), fov: 46})},
  // Les bras au ciel.
  {from: FIRST_YES + 0.2, view: (_t, k) => ({pos: V(mix(0.9, 0.75, k), 1.35, mix(-1.7, -1.45, k)), target: V(0.1, 1.45, 0.6), fov: 50})},
  // Il redemande : poussée lente sur Marc.
  {from: CHECK, view: (_t, k) => ({pos: V(mix(0.55, 0.42, k), 1.6, mix(-0.75, -0.42, k)), target: V(0.1, 1.55, 0.6), fov: 46})},
  // Nuit : le visage éclairé par le robot.
  {from: DOPAMINE, view: (_t, k) => ({pos: V(mix(-0.45, -0.35, k), 1.62, mix(-0.75, -0.55, k)), target: V(0.2, 1.55, 0.55), fov: 46})},
  // Pourquoi : plongée sur le face-à-face Marc / robot.
  {from: WHY, view: (_t, k) => ({pos: V(mix(-0.5, -0.35, k), mix(2.5, 2.4, k), mix(-1.5, -1.25, k)), target: V(-0.25, 1.15, 0.65), fov: 52})},
  // Obséquiosité : plan large en plongée, la pile de feuilles.
  {from: NAME, view: (_t, k) => ({pos: V(mix(1.5, 1.3, k), mix(2.5, 2.3, k), mix(-1.9, -1.6, k)), target: V(-0.1, 0.9, 0.8), fov: 50})},
  // Julien entre et lit.
  {from: JULIEN, view: (_t, k) => ({pos: V(0.1, 1.6, mix(-3.7, -3.45, k)), target: V(0.1, 1.15, 0.55), fov: 50})},
  // Fin : recul.
  {from: END, view: (_t, k) => ({pos: V(0.1, mix(1.7, 2.0, k), mix(-3.8, -4.3, k)), target: V(0.1, 1.1, 0.6), fov: 50})},
];
export const CUTS = cutsOf(SHOTS);
export const viewAt = (t: number): ShotView => shotAt(SHOTS, t, DURATION);

// ---------- Scène ----------
export const Scene3D: React.FC<{t: number}> = ({t}) => {
  const view = viewAt(t);
  const night = nightAt(t);
  const m = marcPose(t);
  const yes = yesAt(t);
  const jk = smooth(JULIEN, JULIEN + 1.4, t);
  const julienPos: V3 = [mix(JULIEN_IN[0], JULIEN_AT[0], jk), 0, mix(JULIEN_IN[2], JULIEN_AT[2], jk)];
  const mood = robotMood(t);
  const glow = mood === 'coeur' ? '#ff5c9a' : mood === 'erreur' ? '#ff3b3b' : '#4fd8ff';
  return (
    <>
      <CameraRig position={view.pos.toArray() as V3} target={view.target.toArray() as V3} fov={view.fov} />
      <color attach="background" args={['#14161c']} />
      <hemisphereLight color="#fbf3e6" groundColor="#6f675c" intensity={1.05 * (1 - 0.75 * night)} />
      <directionalLight color="#fff1dc" intensity={1.4 * (1 - 0.8 * night)} position={[2.5, 4, -3]} />
      <pointLight position={[0, 2.2, 0.6]} intensity={2.2 * (1 - 0.85 * night)} distance={6} decay={1.6} color="#ffe2b0" />
      {/* Lueur du robot sur Marc : elle domine quand la pièce est sombre. */}
      <pointLight position={[-0.45, 1.5, 0.4]} intensity={0.6 + 2.2 * night} distance={3} decay={1.6} color={glow} />
      <ambientLight intensity={0.12} />
      <Room width={6} depth={5} height={2.8} wall="#e5ddcf" floor="#9d7550" window={{x: 1.4, width: 1.3, night: true}} dim={night} />
      <group position={[-1.6, 2.1, 2.48]}><WallClock time={hourAt(t)} /></group>
      <group position={[-1.5, 1.45, 2.38]}><WallShelf /></group>
      <group position={[0.2, 2.8, 1.0]}><PendantLamp lit={1 - night} /></group>
      <group position={DESK} rotation={[0, Math.PI, 0]}>
        <Desk width={1.5} />
      </group>
      <group position={DESK}>
        <Pile count={yes} />
      </group>
      {/* Marc, debout devant son bureau. */}
      <group position={MARC} rotation={[0, m.turn, m.lean]}>
        <group scale={S}>
          <Marc t={t} smile={m.smile} rightHand={m.right} leftHand={m.left} />
        </group>
        {/* La feuille de la théorie dans sa main gauche (avant les bras levés). */}
        {t >= THEORY && t < FIRST_YES + 0.3 && m.left && (
          <group position={[m.left[0] * S, m.left[1] * S + 0.08, m.left[2] * S - 0.02]} rotation={[-0.2, 0, 0]}>
            <Block p={[0, 0, 0]} s={[0.21, 0.29, 0.003]} c="#f7f5ee" />
            {[0.08, 0.04, 0, -0.04, -0.08].map((y) => <Block key={y} p={[0, y, -0.003]} s={[0.15, 0.008, 0.001]} c="#3a4a6a" />)}
          </group>
        )}
      </group>
      <group position={ROBOT} rotation={[0, -0.55, 0]}>
        <Robot t={t} mood={mood} talk={talkAt(t)} tilt={mood === 'coeur' ? 0.12 * Math.sin(t * 2.4) : 0}
          rightHand={t >= GENIUS && t < CHECK ? [0.42, 1.55 + 0.05 * Math.sin(t * 8), -0.15] : undefined} />
      </group>
      <FlyingSheets t={t} />
      {t >= JULIEN - 0.2 && (
        <group position={julienPos} rotation={[0, mix(Math.PI / 2, 0.9, smooth(JULIEN + 1.2, JULIEN + 1.8, t)), 0]}>
          <Person shirt="#3a6fb0" pants="#2f343c" skin="#d9a27c" hair="#1e1712" pose={jk < 1 ? 'marche' : 'debout'} phase={t * 8}
            bend={0.25 * smooth(JULIEN + 1.5, JULIEN + 2.0, t)} />
        </group>
      )}
    </>
  );
};
