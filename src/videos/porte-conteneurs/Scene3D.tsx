/**
 * « Pourquoi un porte-conteneurs chargé ne coule pas ? » — 3D scene, holo style.
 * Story clock (seconds) in exported constants: also copied at the top of scripts/audio/porte-conteneurs.py.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {clamp01, smooth} from '../../core/animation';
import {shotAt, type Shot, type ShotView} from '../../shared/three/shots';
import {HOLO_DEFAULT, HoloGrid, PulseRings, Spark, VectorArrow, WireLines, WireMesh, WireframeScene, withTheme, type V3} from '../../shared/holo';
import {useDispose} from '../../shared/holo/materials';
import {BAYS, ContainerShip, FULL_LOAD, SHIP, hullGeometry, hullHalfWidth, plimsollMark, waterlineLoop} from '../../assets/holo/ContainerShip';

export const DURATION = 45;
export const STEEL = 5.0;
export const DROP = 6.6;
export const SPLASH = 7.3;
export const SEABED_HIT = 9.4;
export const PUSH = 10.8;
export const AIR = 16.4;
export const LOAD = 22.8;
export const LOAD_RUN: [number, number] = [23.4, 28.2];
export const LINE = 29.0;
export const TOUCH = 31.4;
export const OVER = 32.4;
export const BACK = 33.6;
export const LEAK = 34.8;
export const BREACH = 35.9;
export const FLOOD: [number, number] = [36.2, 39.2];
export const SINK: [number, number] = [37.6, 41.6];
export const END = 41.0;

export const THEME = withTheme({secondary: '#00ffa6'});
const WATER = '#1e90ff';
const SEABED = -60;
const LIGHT_DRAFT = 7;
const LOADED_DRAFT = 15;

// ---- Story state ---------------------------------------------------------------------------------
/** Bays loaded so far during the loading scene (0..1 of the full load), bow to stern. */
const loadK = (t: number) => (t < LOAD ? 1 : smooth(LOAD_RUN[0], LOAD_RUN[1], t));
export const tiersAt = (t: number): number[] => {
  const k = loadK(t);
  return FULL_LOAD.map((n, i) => {
    const local = clamp01(k * BAYS.length * 1.15 - i * 1.0);
    return Math.round(n * local);
  });
};
export const containersAt = (t: number) => {
  const tiers = tiersAt(t);
  const full = FULL_LOAD.reduce((s, n) => s + n, 0);
  return Math.round((24346 * tiers.reduce((s, n) => s + n, 0)) / full);
};

/** Draught (m): loaded, then light → loaded, the load line overshoot, then flooding and sinking. */
export const draftAt = (t: number) => {
  if (t < LOAD) return SHIP.loadLine;
  if (t < LINE) return LIGHT_DRAFT + (LOADED_DRAFT - LIGHT_DRAFT) * loadK(t);
  if (t < LEAK) {
    const toLine = smooth(LINE + 0.4, TOUCH, t);
    const over = smooth(TOUCH + 0.2, OVER, t) * (1 - smooth(OVER + 0.5, BACK, t));
    return LOADED_DRAFT + (SHIP.loadLine - LOADED_DRAFT) * toLine + 0.9 * over;
  }
  const flood = smooth(FLOOD[0], FLOOD[1], t);
  const sink = smooth(SINK[0], SINK[1], t);
  // Flooding first sinks it 6 m deeper, then it goes down until the keel rests on the seabed.
  return SHIP.loadLine + 6 * flood + (-SEABED - SHIP.loadLine - 6) * sink;
};
/** Bow-down trim while flooding (rad). */
const trimAt = (t: number) => (t < LEAK ? 0 : 0.035 * smooth(FLOOD[0], SINK[0] + 1, t));
export const shipY = (t: number) => -draftAt(t);

/** Inside water level (m above keel) while the hull floods. */
const floodLevel = (t: number) => (t < BREACH ? 0 : 2 + (SHIP.depth - 4) * smooth(FLOOD[0], SINK[1] - 0.4, t));

// ---- Fixed props ---------------------------------------------------------------------------------
const CUBE = 20;
const CUBE_GEO = new THREE.BoxGeometry(CUBE, CUBE, CUBE);
const CUBE_X = 75;
const CUBE_Z = -90;
export const cubeY = (t: number) => {
  if (t < DROP) return 70;
  if (t < SPLASH) return 70 - (70 - CUBE / 2) * ((t - DROP) / (SPLASH - DROP)) ** 2;
  return CUBE / 2 - (CUBE / 2 - SEABED - CUBE / 2) * smooth(SPLASH, SEABED_HIT, t);
};
export const CUBE_POS = (t: number): V3 => [CUBE_X, cubeY(t), CUBE_Z];

/** Air pockets inside the hull (local, metres): twinkling dots for the "hollow hull" scene. */
const AIR_DOTS: V3[] = Array.from({length: 46}, (_, i) => {
  const r = (k: number) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;
  const z = -150 + 300 * r(1);
  const y = 3 + 27 * r(2);
  return [(2 * r(3) - 1) * (hullHalfWidth(z, y) - 4), y, z];
});
const HOLE: V3 = [hullHalfWidth(-110, 6), 6, -110];
export const PLIMSOLL_Z = 0;
const PLIMSOLL = plimsollMark(SHIP.loadLine, PLIMSOLL_Z);
/** Pressure arrows under the keel (local x, z). */
const PRESSURE: [number, number][] = [-90, -40, 10, 60, 110].flatMap((z) => [[-18, z], [0, z], [18, z]] as [number, number][]);

/** Geometry cache by rounded height (immersed hull, flood water). */
const useHullUpTo = (top: number) => {
  const h = Math.max(0.5, Math.round(top * 2) / 2);
  return useDispose(useMemo(() => hullGeometry(h), [h]));
};

/** Translucent water surface. */
const WaterSurface: React.FC<{opacity: number}> = ({opacity}) => {
  const geo = useDispose(useMemo(() => new THREE.PlaneGeometry(2400, 2400), []));
  const mat = useMemo(() => new THREE.MeshBasicMaterial({color: WATER, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide}), []);
  mat.opacity = 0.09 * opacity;
  return <mesh geometry={geo} material={mat} rotation={[-Math.PI / 2, 0, 0]} />;
};

// ---- Camera --------------------------------------------------------------------------------------
const v = (p: V3) => new THREE.Vector3(...p);
const mixV = (a: V3, b: V3, k: number) => v(a).lerp(v(b), k);
const orbit = (target: V3, r: number, a: number, h: number): V3 => [target[0] + r * Math.sin(a), target[1] + h, target[2] + r * Math.cos(a)];

export const SHOTS: Shot[] = [
  // Hook: slow orbit of the loaded giant, bow towards us.
  {from: 0, view: (_t, k) => ({pos: v(orbit([0, 0, 0], 700 - 60 * k, Math.PI - 0.6 + 0.22 * k, 230 - 30 * k)), target: v([0, -20, 0]), fov: 44})},
  // Steel: a solid block of the same steel drops next to the ship and sinks.
  {from: STEEL, view: (t, k) => {
    const follow = smooth(SPLASH, SEABED_HIT, t);
    return {pos: mixV([330, 90, -360], [310, 50, -330], k), target: v([45, -15 - 30 * follow, -90]), fov: 46};
  }},
  // Push: front view at the waterline, immersed part and forces.
  {from: PUSH, view: (_t, k) => ({pos: mixV([70, 14, -520], [55, 8, -480], k), target: v([0, -8, -100]), fov: 38})},
  // Air: x-ray of the hollow hull.
  {from: AIR, view: (_t, k) => ({pos: v(orbit([0, 8, -20], 560, Math.PI - 0.9 + 0.3 * k, 230)), target: v([0, -5, -20]), fov: 44})},
  // Load: wide side view, the stacks rise bay after bay.
  {from: LOAD, view: (_t, k) => ({pos: mixV([560, 250, -420], [500, 220, -360], k), target: v([0, -15, 0]), fov: 44})},
  // Load line: close on the mark at the waterline.
  {from: LINE, view: (_t, k) => ({pos: mixV([150, 14, -110], [125, 10, -90], k), target: v([30, 1, PLIMSOLL_Z]), fov: 34})},
  // Leak: under the bow, then the camera goes down with the ship.
  {from: LEAK, view: (t, k) => {
    const y = Math.min(0, shipY(t) + SHIP.loadLine);
    return {pos: mixV([260, 10, -420], [300, -20 + y * 0.6, -420], k), target: v([10, -15 + y * 0.85, -60]), fov: 46};
  }},
  // End: the wreck on the seabed, seen from above the surface.
  {from: END + 0.6, view: (_t, k) => ({pos: mixV([420, 90, -420], [480, 160, -480], k), target: v([0, SEABED + 75, 0]), fov: 46})},
];
export const viewAt = (t: number): ShotView => shotAt(SHOTS, t, DURATION);

/** World position of a point given in ship coordinates (keel origin), for HUD labels. */
export const shipPoint = (t: number, p: V3): V3 => {
  const trim = trimAt(t);
  const y = p[1] * Math.cos(trim) + p[2] * Math.sin(trim);
  const z = p[2] * Math.cos(trim) - p[1] * Math.sin(trim);
  return [p[0], y + shipY(t), z];
};
export const HOLE_POINT = HOLE;

// ---- Scene ---------------------------------------------------------------------------------------
export const Scene3D: React.FC<{t: number; frame: number; cover?: boolean}> = ({t, frame}) => {
  const th = THEME;
  const view = viewAt(t);
  const draft = draftAt(t);
  const fadeIn = smooth(0, 0.8, t) * (1 - smooth(DURATION - 1.2, DURATION - 0.1, t));
  const xray = t >= PUSH && t < LOAD ? smooth(PUSH, PUSH + 0.6, t) : 0;
  const airK = t >= AIR && t < LOAD ? smooth(AIR + 0.3, AIR + 1, t) : 0;
  const leak = t >= BREACH;
  const over = t >= TOUCH + 0.2 && t < BACK + 0.2 ? smooth(TOUCH + 0.2, OVER, t) * (1 - smooth(OVER + 0.5, BACK, t)) : 0;
  const hullColor = leak ? th.danger : over > 0.3 ? th.warn : th.primary;
  const immersed = useHullUpTo(Math.min(draft, SHIP.depth));
  const flood = useHullUpTo(floodLevel(t));
  const waterline = useMemo(() => waterlineLoop(Math.min(SHIP.depth, Math.round(draft * 4) / 4)), [Math.round(draft * 4)]); // eslint-disable-line react-hooks/exhaustive-deps
  const steel = t >= STEEL && t < PUSH ? smooth(STEEL + 0.2, STEEL + 0.8, t) * (1 - smooth(PUSH - 0.5, PUSH - 0.1, t)) : 0;
  const forces = t >= PUSH + 1.2 && t < AIR ? smooth(PUSH + 1.2, PUSH + 2, t) : 0;
  const lift = t >= PUSH ? smooth(PUSH + 3.4, PUSH + 4.4, t) : 0;
  const trim = trimAt(t);
  return (
    <WireframeScene view={view} theme={th} grid={false}>
      <HoloGrid theme={th} y={0.05} step={20} size={1200} center={[0, 0]} near={260} far={1100} opacity={0.55 * fadeIn} color={WATER} />
      <HoloGrid theme={th} y={SEABED} step={25} size={900} center={[0, 0]} near={200} far={900} opacity={0.8 * fadeIn} />
      <WaterSurface opacity={fadeIn} />
      {/* Sonar waves on the water surface. */}
      {[0.4, 2.6].map((s) => (
        <PulseRings key={s} t={t} start={s} origin={[0, 0.1, -30]} color={th.primary} speed={120} spacing={60} count={3} life={2.4} radius={700} intensity={0.6 * fadeIn} />
      ))}

      <group position={[0, -draft, 0]} rotation={[trim, 0, 0]}>
        <ContainerShip color={hullColor} containerColor={th.warn} tiers={tiersAt(t)} opacity={fadeIn * (1 - 0.55 * xray)}
          fill={0.035 * (1 - xray)} containerOpacity={1 - 0.6 * xray} />
        {/* Immersed volume = the water the hull pushes aside. */}
        {(xray > 0 || t >= LOAD) && (
          <WireMesh geometry={immersed} color={th.secondary} fill={0.12 * Math.max(xray, t >= LOAD && t < LEAK ? 0.25 : 0)}
            opacity={fadeIn * Math.max(xray, t >= LOAD && t < LEAK ? 0.3 : 0)} threshold={40} />
        )}
        <WireLines segments={waterline} color={leak ? th.danger : over > 0.3 ? th.warn : th.secondary} opacity={fadeIn * (t < LEAK || t < BREACH + 1 ? 0.9 : 0)} />
        {/* Air inside the hollow hull. */}
        {AIR_DOTS.map((p, i) => {
          const twinkle = 0.55 + 0.45 * Math.sin(t * 3 + i * 1.7);
          const drowned = leak && p[1] < floodLevel(t);
          return <Spark key={i} position={p} color={th.primary} size={7 + 2 * Math.sin(i)} intensity={(airK + (leak && !drowned ? 0.7 : 0)) * twinkle * (drowned ? 0 : 1)} />;
        })}
        {/* Flood water inside the hull. */}
        {leak && floodLevel(t) > 1 && <WireMesh geometry={flood} color={WATER} fill={0.35} opacity={0.9} scale={[0.96, 1, 0.98]} threshold={40} />}
        {/* Load line mark. */}
        <WireLines segments={PLIMSOLL} color={over > 0.3 ? th.danger : th.warn} opacity={fadeIn * (t >= LINE && t < LEAK ? 1 : 0.35)} />
        {leak && <Spark position={HOLE} color={th.danger} size={26 + 6 * Math.sin(frame * 1.3)} intensity={1 - smooth(SINK[0] + 1.5, SINK[1], t) * 0.6} />}
        {leak && (
          <VectorArrow from={[HOLE[0] + 26, HOLE[1], HOLE[2]]} dir={[-1, 0, 0]} length={22} color={WATER} radius={1.4} head={8}
            opacity={1 - smooth(FLOOD[1], FLOOD[1] + 1, t)} />
        )}
        {/* Forces: weight down from the centre of mass, buoyancy up from the immersed volume. */}
        <VectorArrow from={[0, 24, -100]} dir={[0, -1, 0]} length={48 * forces} color={th.danger} radius={1.6} head={9} opacity={forces * fadeIn} />
        <VectorArrow from={[0, draft / 2, -100]} dir={[0, 1, 0]} length={48 * forces * lift} color={th.secondary} radius={1.6} head={9} opacity={forces * lift * fadeIn} />
        {PRESSURE.map(([x, z], i) => (
          <VectorArrow key={i} from={[x, -14, z]} dir={[0, 1, 0]} length={12 * forces * smooth(PUSH + 1.6 + i * 0.04, PUSH + 2.2 + i * 0.04, t)}
            color={th.secondary} radius={0.7} head={4} opacity={0.8 * forces} />
        ))}
      </group>

      {/* Solid steel block: sinks straight to the seabed. */}
      {steel > 0 && (
        <>
          <WireMesh geometry={CUBE_GEO} color={th.danger} fill={0.25} opacity={steel} position={CUBE_POS(t)} rotation={[0, 0.4, 0]} />
          <PulseRings t={t} start={SPLASH} origin={[CUBE_X, 0.2, CUBE_Z]} color={WATER} speed={50} spacing={14} count={3} life={1.8} radius={160} intensity={steel} />
          <PulseRings t={t} start={SEABED_HIT} origin={[CUBE_X, SEABED + 0.2, CUBE_Z]} color={th.danger} speed={40} spacing={12} count={3} life={1.5} radius={140} intensity={steel} />
        </>
      )}
      {/* Wreck impact on the seabed. */}
      <PulseRings t={t} start={SINK[1] - 0.2} origin={[0, SEABED + 0.3, 0]} color={th.danger} speed={80} spacing={30} count={3} life={2} radius={500} intensity={0.8} />
      <PulseRings t={t} start={BREACH} origin={[HOLE[0], 0.2, HOLE[2]]} color={th.danger} speed={60} spacing={20} count={4} life={2.4} radius={260} intensity={1} />
    </WireframeScene>
  );
};

export {HOLO_DEFAULT};
