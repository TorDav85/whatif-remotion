/**
 * « Comment une poule fabrique un œuf » — 3D scene, holo style, cut for TikTok:
 * no fade-in (the first frame is already the full image), a cut every 2–3 s, 31 s.
 * Story clock (seconds) in exported constants: also copied at the top of scripts/audio/poule-oeuf.py.
 */
import React from 'react';
import * as THREE from 'three';
import {clamp01, smooth} from '../../core/animation';
import {shotAt, type Shot, type ShotView} from '../../shared/three/shots';
import {ElectronDots, PulseRings, Spark, WireMesh, WireframeScene, withTheme, type V3} from '../../shared/holo';
import {Egg, FEMUR, Hen, OVARY, OVIDUCT, SECTIONS, VENT, ovidPoint, type EggState, type SectionId} from '../../assets/holo/Hen';

export const DURATION = 31;
export const HOOK_PUSH = 1.8;
export const YOLK = 3.9;
export const OVULATE = 4.6;
export const TRACK = 6.2;
export const WHITE = 8.3;
export const WIDE = 10.6;
export const MEMBR = 12.9;
export const SHELL = 16.5;
export const BONES = 19.0;
export const LAID = 22.7;
export const EXIT: [number, number] = [23.0, 23.6];
export const NEST_HIT = 24.1;
export const NEXT = 24.8;
export const END = 27.1;

export const THEME = withTheme({primary: '#00e5ff', secondary: '#7dffb0', warn: '#ffd23f'});
const YOLK_C = '#ffc23d';
const BONE_C = '#f4f1ff';
const NEST: V3 = [0, 0.0, 0.23];
const EGG_COLORS = {yolk: YOLK_C, white: '#bdf6ff', membrane: '#7dffb0', shell: '#fff4e0'};

// ---- Story state ---------------------------------------------------------------------------------
/** Egg position along the oviduct (curve parameter), or null while it is still on the ovary / laid. */
export const eggU = (t: number) => {
  if (t < YOLK) return 0.8; // hook: a finished egg already waits in the uterus
  if (t < WHITE) return 0.1 * smooth(OVULATE + 0.4, WHITE, t);
  if (t < MEMBR) return 0.1 + 0.45 * smooth(WHITE, MEMBR, t);
  if (t < SHELL) return 0.55 + 0.13 * smooth(MEMBR, SHELL, t);
  if (t < LAID) return 0.68 + 0.12 * smooth(SHELL, SHELL + 1.5, t);
  return 0.8 + 0.2 * smooth(LAID + 0.2, EXIT[0], t);
};
export const eggState = (t: number): EggState => {
  if (t < YOLK) return {yolk: 1, white: 1, membranes: 1, shell: 1};
  return {
    yolk: 1,
    white: smooth(WHITE + 0.3, MEMBR - 0.6, t),
    membranes: smooth(MEMBR + 0.3, SHELL - 0.6, t),
    shell: smooth(SHELL + 0.5, BONES + 2.0, t),
    spin: t >= WHITE && t < MEMBR ? (t - WHITE) * 5 : 0,
  };
};
/** World position of the egg (ovary → oviduct → vent → nest). */
export const eggPos = (t: number): V3 => {
  if (t >= YOLK && t < OVULATE + 0.4) {
    const k = smooth(OVULATE, OVULATE + 0.4, t);
    const a = OVARY;
    const b = ovidPoint(0);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }
  if (t >= EXIT[0]) {
    const k = clamp01((t - EXIT[0]) / (NEST_HIT - EXIT[0]));
    const out = smooth(EXIT[0], EXIT[1], t);
    const z = VENT[2] + (NEST[2] - VENT[2]) * out;
    const y = VENT[1] - (VENT[1] - NEST[1] - 0.028) * k * k;
    return [0, Math.max(NEST[1] + 0.028, y), z];
  }
  return ovidPoint(eggU(t));
};
export const eggDir = (t: number): V3 => {
  if (t >= EXIT[0] + 0.3) return [0, 0.2, 1];
  const d = OVIDUCT.getTangentAt(clamp01(eggU(t)));
  return [d.x, d.y, d.z];
};
export const sectionAt = (t: number): SectionId | null => {
  if (t < OVULATE + 0.3 && t >= YOLK) return null;
  if (t >= EXIT[0]) return null;
  const u = eggU(t);
  return SECTIONS.find((s) => u >= s.from && u < s.to)?.id ?? 'vagina';
};
/** Hours since ovulation shown on the HUD (the 25 h clock). */
export const hoursAt = (t: number) => {
  if (t < OVULATE) return 0;
  if (t < WHITE) return 0.4 * smooth(OVULATE, WHITE, t);
  if (t < MEMBR) return 0.4 + 3 * smooth(WHITE, MEMBR, t);
  if (t < SHELL) return 3.4 + 1.2 * smooth(MEMBR, SHELL, t);
  if (t < LAID) return 4.6 + 20 * smooth(SHELL, LAID - 0.2, t);
  return 24.6 + 0.4 * smooth(LAID, EXIT[1], t);
};
const ripeAt = (t: number) => (t < OVULATE ? 1 : t < NEXT - 1.6 ? 0 : t < NEXT ? smooth(NEXT - 1.6, NEXT - 0.2, t) : 1 - smooth(NEXT + 0.2, NEXT + 0.6, t));
/** The next yolk, released at NEXT. */
const nextYolk = (t: number): V3 | null => {
  if (t < NEXT + 0.2) return null;
  const k = smooth(NEXT + 0.2, NEXT + 1.4, t);
  const b = ovidPoint(0.07 * k);
  const a = OVARY;
  const m = smooth(NEXT + 0.2, NEXT + 0.6, t);
  return [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, a[2] + (b[2] - a[2]) * m];
};
export const bonesAt = (t: number) => smooth(BONES - 0.2, BONES + 0.5, t) * (1 - smooth(LAID - 0.6, LAID, t));

/** Calcium paths: from each leg bone up to the uterus (stable arrays). */
const UTERUS = ovidPoint(0.8);
const CALCIUM: V3[][] = [-1, 1].map((s) => {
  const [hip, knee] = FEMUR(s);
  return [knee, hip, [s * 0.02, 0.27, 0.07] as V3, UTERUS];
});

// ---- Camera --------------------------------------------------------------------------------------
const v = (p: V3) => new THREE.Vector3(...p);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mixV = (a: V3, b: V3, k: number) => v(a).lerp(v(b), k);
const orbitAround = (c: V3, r: number, a: number, h: number): V3 => [c[0] - r * Math.cos(a), c[1] + h, c[2] - r * Math.sin(a)];

export const SHOTS: Shot[] = [
  // Hook: the whole hen in x-ray, a finished egg glowing inside. Full image on frame 0.
  {from: 0, view: (_t, k) => ({pos: mixV([-1.3, 0.52, -0.35], [-1.15, 0.5, -0.3], k), target: v([0, 0.43, 0.0]), fov: 40})},
  // Push onto the egg.
  {from: HOOK_PUSH, view: (_t, k) => ({pos: v(add(UTERUS, [-0.48 + 0.08 * k, 0.07, -0.16])), target: v(UTERUS), fov: 32})},
  // The ovary: a cluster of yolks; the biggest one leaves.
  {from: YOLK, view: (_t, k) => ({pos: v(add(OVARY, [-0.4 + 0.06 * k, 0.08, -0.18])), target: v(add(OVARY, [0, -0.01, 0.01])), fov: 32})},
  // Follow the yolk into the tube.
  {from: TRACK, view: (t) => {
    const e = eggPos(t);
    return {pos: v(add(e, [-0.42, 0.08, -0.14])), target: v(e), fov: 32};
  }},
  // White: tight orbit while the egg spins.
  {from: WHITE, view: (t, k) => {
    const e = eggPos(t);
    return {pos: v(orbitAround(e, 0.34, 0.2 + 0.7 * k, 0.06)), target: v(e), fov: 30};
  }},
  // Wide: the length of the magnum.
  {from: WIDE, view: (_t, k) => ({pos: mixV([-0.62, 0.36, 0.02], [-0.55, 0.34, 0.0], k), target: v([-0.01, 0.285, -0.02]), fov: 34})},
  // Membranes: very close.
  {from: MEMBR, view: (t, k) => {
    const e = eggPos(t);
    return {pos: v(orbitAround(e, 0.3, -0.3 + 0.5 * k, 0.05)), target: v(e), fov: 30};
  }},
  // Shell: the egg in the uterus.
  {from: SHELL, view: (t, k) => {
    const e = eggPos(t);
    return {pos: v(orbitAround(e, 0.4 - 0.05 * k, 0.1 + 0.3 * k, 0.07)), target: v(e), fov: 32};
  }},
  // Bones: calcium leaves the legs for the shell.
  {from: BONES, view: (_t, k) => ({pos: mixV([-0.72, 0.3, 0.12], [-0.64, 0.28, 0.08], k), target: v([0, 0.21, 0.03]), fov: 38})},
  // Laid: rear three-quarter view, the egg drops into the nest.
  {from: LAID, view: (_t, k) => ({pos: mixV([-0.5, 0.28, 0.62], [-0.42, 0.24, 0.56], k), target: v([0, 0.15, 0.16]), fov: 38})},
  // The next yolk is already on its way.
  {from: NEXT, view: (_t, k) => ({pos: v(add(OVARY, [-0.42 + 0.06 * k, 0.08, -0.16])), target: v(add(OVARY, [0, -0.015, 0.02])), fov: 32})},
  // End: slow orbit around the hen and her egg.
  {from: END, view: (_t, k) => ({pos: v(orbitAround([0, 0.22, 0.08], 1.3, 1.2 + 0.5 * k, 0.3)), target: v([0, 0.4, 0.08]), fov: 40})},
];
export const viewAt = (t: number): ShotView => shotAt(SHOTS, t, DURATION);
export {OVARY, FEMUR, NEST};

// ---- Scene ---------------------------------------------------------------------------------------
export const Scene3D: React.FC<{t: number; frame: number; cover?: boolean}> = ({t, frame}) => {
  const th = THEME;
  const view = viewAt(t);
  const end = 1 - smooth(DURATION - 0.8, DURATION, t);
  const bones = bonesAt(t);
  const next = nextYolk(t);
  const e = eggPos(t);
  const laidGlow = t >= NEST_HIT ? Math.exp(-(t - NEST_HIT) * 2) : 0;
  return (
    <WireframeScene view={view} theme={th} grid={{center: [0, 0], step: 0.05, size: 3, near: 0.6, far: 2.4, opacity: 0.9 * end}}>
      <Hen color={th.primary} tractColor={th.secondary} boneColor={BONE_C} yolkColor={YOLK_C} opacity={end}
        active={sectionAt(t)} bones={bones} ripe={ripeAt(t)} peck={0.12 * Math.max(0, Math.sin(t * 2.3)) ** 6} />
      <Egg position={e} dir={eggDir(t)} state={eggState(t)} colors={EGG_COLORS} opacity={end} />
      <Spark position={e} color={t < WHITE && t >= YOLK ? YOLK_C : '#fff4e0'} size={0.04} intensity={0.3 * end} />
      {next && <Egg position={next} dir={[0, -1, 0]} state={{yolk: 1, white: 0, membranes: 0, shell: 0}} colors={EGG_COLORS} opacity={end} />}
      {/* Ovulation flash. */}
      <Spark position={OVARY} color={YOLK_C} size={0.12} intensity={Math.max(0, 1 - Math.abs(t - OVULATE) / 0.35) + Math.max(0, 1 - Math.abs(t - NEXT - 0.2) / 0.35)} />
      {/* Calcium: from the bones to the shell gland. */}
      {CALCIUM.map((path, i) => (
        <ElectronDots key={i} points={path} t={t} color={BONE_C} count={36} speed={0.45} seed={7 + i} size={0.012} spread={0.004} opacity={bones} />
      ))}
      {[-1, 1].map((s) => (
        <Spark key={s} position={FEMUR(s)[1]} color={BONE_C} size={0.09 + 0.02 * Math.sin(frame * 0.5 + s)} intensity={bones * 0.8} />
      ))}
      {/* Nest ring and the landing pulse. */}
      <WireMesh geometry={NEST_GEO} color={YOLK_C} fill={0.05} opacity={0.6 * end} position={NEST} rotation={[-Math.PI / 2, 0, 0]} />
      <PulseRings t={t} start={NEST_HIT} origin={NEST} color={YOLK_C} speed={0.4} spacing={0.1} count={3} life={1.4} radius={0.5} intensity={0.45} />
      <Spark position={add(NEST, [0, 0.03, 0])} color="#fff4e0" size={0.1} intensity={0.7 * laidGlow} />
    </WireframeScene>
  );
};

const NEST_GEO = new THREE.TorusGeometry(0.075, 0.018, 6, 24);
