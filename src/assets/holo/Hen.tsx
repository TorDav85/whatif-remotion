/**
 * Laying hen drawn as an X-ray hologram, with its reproductive tract: ovary (yolks of several sizes),
 * oviduct split into its five sections, keel and leg bones, and an egg that builds up layer by layer.
 * Metres, head towards −z, origin on the ground between the feet. The tract sits on the hen's left (−x).
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {WireLines, WireMesh} from '../../shared/holo/WireframeScene';
import type {V3} from '../../shared/holo/geometry';
import {useDispose} from '../../shared/holo/materials';

/** Oviduct centreline from the infundibulum (by the ovary) to the vent. */
export const OVIDUCT = new THREE.CatmullRomCurve3([
  [-0.035, 0.375, -0.045], [-0.055, 0.335, -0.075], [-0.062, 0.275, -0.045], [-0.02, 0.252, -0.075], [0.03, 0.262, -0.035],
  [0.022, 0.242, 0.025], [-0.04, 0.252, 0.05], [-0.032, 0.282, 0.09], [0.0, 0.272, 0.13], [0.0, 0.262, 0.165],
].map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.4);

/** Sections along the oviduct (curve parameter u), with the time an egg spends in each. */
export const SECTIONS = [
  {id: 'infundibulum', from: 0, to: 0.1, radius: 0.011, label: 'INFUNDIBULUM', time: '15–30 min'},
  {id: 'magnum', from: 0.1, to: 0.55, radius: 0.013, label: 'MAGNUM · BLANC', time: '≈ 3 h'},
  {id: 'isthmus', from: 0.55, to: 0.68, radius: 0.011, label: 'ISTHME · MEMBRANES', time: '≈ 1 h'},
  {id: 'uterus', from: 0.68, to: 0.9, radius: 0.02, label: 'UTÉRUS · COQUILLE', time: '≈ 20 h'},
  {id: 'vagina', from: 0.9, to: 1, radius: 0.012, label: 'PONTE', time: ''},
] as const;
export type SectionId = (typeof SECTIONS)[number]['id'];

export const OVARY: V3 = [-0.035, 0.385, -0.06];
export const VENT: V3 = [0, 0.262, 0.165];
export const ovidPoint = (u: number): V3 => {
  const p = OVIDUCT.getPointAt(Math.max(0, Math.min(1, u)));
  return [p.x, p.y, p.z];
};

/** Leg bones (femur, tibiotarsus) where medullary calcium is stored, per side. */
export const FEMUR = (side: number): [V3, V3] => [[side * 0.05, 0.27, 0.02], [side * 0.06, 0.18, -0.03]];
const TIBIA = (side: number): [V3, V3] => [[side * 0.06, 0.18, -0.03], [side * 0.055, 0.075, 0.01]];
export const KEEL: [V3, V3] = [[0, 0.255, -0.12], [0, 0.235, 0.04]];

/** Egg profile (lathe), height `h`, max radius `r`, blunt end at the top. */
const eggGeometry = (r: number, h: number) => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI;
    const y = -Math.cos(a) * h / 2;
    const k = 1 + 0.12 * (y / (h / 2));
    pts.push(new THREE.Vector2(Math.max(1e-4, Math.sin(a) * r * k), y));
  }
  return new THREE.LatheGeometry(pts, 18);
};

const ellipsoid = (rx: number, ry: number, rz: number, w = 18, h = 12) => new THREE.SphereGeometry(1, w, h).scale(rx, ry, rz);

/** Egg layers: 0..1 each. The egg's long axis follows `dir` (direction of travel). */
export type EggState = {yolk: number; white: number; membranes: number; shell: number; spin?: number};

export const Egg: React.FC<{position: V3; dir?: V3; state: EggState; colors: {yolk: string; white: string; membrane: string; shell: string}; opacity?: number}> = ({
  position, dir = [0, 0, 1], state, colors, opacity = 1,
}) => {
  const geos = useDispose(useMemo(() => {
    const yolk = new THREE.IcosahedronGeometry(1, 2);
    const white = eggGeometry(1, 2.6);
    const shell = eggGeometry(1, 2.6);
    return {yolk, white, shell, dispose: () => { yolk.dispose(); white.dispose(); shell.dispose(); }};
  }, []));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  const r = 0.0215 * Math.max(state.white, state.membranes, state.shell);
  return (
    <group position={position} rotation={[e.x, e.y, e.z]}>
      <group rotation={[0, state.spin ?? 0, 0]}>
        {state.yolk > 0 && <WireMesh geometry={geos.yolk} color={colors.yolk} fill={0.55} opacity={opacity * state.yolk} scale={0.0155 * state.yolk} />}
        {state.white > 0 && <WireMesh geometry={geos.white} color={colors.white} fill={0.07} opacity={opacity * 0.5 * state.white} scale={[r, r, r]} />}
        {state.membranes > 0 && <WireMesh geometry={geos.shell} color={colors.membrane} fill={0.05} opacity={opacity * state.membranes * (1 - 0.6 * state.shell)} scale={[r * 1.04, r * 1.04, r * 1.04]} />}
        {state.shell > 0 && <WireMesh geometry={geos.shell} color={colors.shell} fill={0.22 * state.shell} opacity={opacity * state.shell} scale={[r * 1.08, r * 1.08, r * 1.08]} />}
      </group>
    </group>
  );
};

/** Follicles on the ovary (offset, radius): a cluster of yolks of every size. */
const FOLLICLES: [V3, number][] = [
  [[0, 0, 0], 0.012], [[0.014, 0.01, 0.006], 0.009], [[-0.01, 0.012, 0.01], 0.007], [[0.006, -0.012, 0.012], 0.006],
  [[-0.012, -0.006, -0.008], 0.005], [[0.016, -0.004, -0.01], 0.004], [[-0.004, 0.018, -0.006], 0.004], [[0.01, 0.016, -0.012], 0.003],
];

export const Hen: React.FC<{
  color: string; tractColor: string; boneColor: string; yolkColor: string; opacity?: number; fill?: number;
  /** Section lit up (the egg is in it). */
  active?: SectionId | null;
  /** 0..1 glow of the bones (calcium leaving them). */
  bones?: number;
  /** Largest follicle shown (0 when it has just been released). */
  ripe?: number;
  /** Head bob, radians. */
  peck?: number;
}> = ({color, tractColor, boneColor, yolkColor, opacity = 1, fill = 0.06, active = null, bones = 0, ripe = 1, peck = 0}) => {
  const g = useDispose(useMemo(() => {
    const body = ellipsoid(0.105, 0.115, 0.15).translate(0, 0.33, 0.005);
    const breast = ellipsoid(0.09, 0.09, 0.08).translate(0, 0.31, -0.1);
    const neck = new THREE.CylinderGeometry(0.03, 0.045, 0.13, 10).rotateX(0.35).translate(0, 0.45, -0.14);
    const head = ellipsoid(0.038, 0.04, 0.045).translate(0, 0.53, -0.17);
    const beak = new THREE.ConeGeometry(0.012, 0.035, 6).rotateX(-Math.PI / 2 - 0.25).translate(0, 0.525, -0.225);
    const comb = [0, 1, 2, 3].map((i) => ellipsoid(0.008, 0.016, 0.009, 8, 6).translate(0, 0.575 + 0.004 * Math.sin(i * 1.3), -0.195 + i * 0.016));
    const wattle = ellipsoid(0.008, 0.016, 0.008, 8, 6).translate(0, 0.49, -0.2);
    const wings = [-1, 1].map((s) => ellipsoid(0.03, 0.075, 0.12).rotateX(0.15).translate(s * 0.1, 0.34, 0.02));
    const tail = [-0.5, 0, 0.5].map((a) => new THREE.PlaneGeometry(0.06, 0.16).rotateX(-0.7).rotateZ(a * 0.4).translate(a * 0.03, 0.45, 0.16));
    const legs = [-1, 1].map((s) => new THREE.CylinderGeometry(0.009, 0.008, 0.23, 6).translate(s * 0.055, 0.115, 0.0));
    const all = [body, breast, neck, head, beak, ...comb, wattle, ...wings, ...tail, ...legs];
    return {body, breast, neck, head, beak, comb, wattle, wings, tail, legs, dispose: () => all.forEach((x) => x.dispose())};
  }, []));
  const tract = useDispose(useMemo(() => {
    const tubes = SECTIONS.map((s) => {
      const pts = Array.from({length: 24}, (_, i) => OVIDUCT.getPointAt(s.from + ((s.to - s.from) * i) / 23));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, s.radius, 8, false);
    });
    const yolk = new THREE.IcosahedronGeometry(1, 1);
    return {tubes, yolk, dispose: () => { tubes.forEach((x) => x.dispose()); yolk.dispose(); }};
  }, []));
  const feet = useMemo<V3[]>(() => [-1, 1].flatMap((s) => [0, -0.6, 0.6].flatMap((a) => [
    [s * 0.055, 0.004, 0.0] as V3, [s * 0.055 + Math.sin(a) * 0.04, 0.004, -Math.cos(a) * 0.045] as V3,
  ]).concat([[s * 0.055, 0.004, 0.0], [s * 0.055, 0.004, 0.025]] as V3[])), []);
  const bonesSeg = useMemo<V3[]>(() => [-1, 1].flatMap((s) => [...FEMUR(s), ...TIBIA(s)]).concat(KEEL), []);
  const o = opacity;
  return (
    <group>
      {/* Body shell (x-ray) */}
      <WireMesh geometry={g.body} color={color} fill={fill} opacity={0.55 * o} mode="wire" />
      <WireMesh geometry={g.breast} color={color} fill={fill * 0.5} opacity={0.35 * o} mode="wire" />
      <WireMesh geometry={g.neck} color={color} fill={fill} opacity={0.6 * o} mode="wire" />
      {/* Head bob: pivot at the base of the neck. */}
      <group position={[0, 0.45, -0.13]} rotation={[peck, 0, 0]}><group position={[0, -0.45, 0.13]}>
        <WireMesh geometry={g.head} color={color} fill={fill} opacity={0.7 * o} mode="wire" />
        <WireMesh geometry={g.beak} color={yolkColor} fill={0.3} opacity={o} />
        {g.comb.map((c, i) => <WireMesh key={i} geometry={c} color="#ff3b5c" fill={0.35} opacity={o} />)}
        <WireMesh geometry={g.wattle} color="#ff3b5c" fill={0.35} opacity={o} />
      </group></group>
      {g.wings.map((w, i) => <WireMesh key={i} geometry={w} color={color} fill={fill * 0.5} opacity={0.4 * o} />)}
      {g.tail.map((w, i) => <WireMesh key={i} geometry={w} color={color} fill={fill} opacity={0.6 * o} mode="wire" />)}
      {g.legs.map((w, i) => <WireMesh key={i} geometry={w} color={yolkColor} fill={0.2} opacity={0.8 * o} />)}
      <WireLines segments={feet} color={yolkColor} opacity={0.8 * o} />
      {/* Skeleton: keel and leg bones */}
      <WireLines segments={bonesSeg} color={boneColor} opacity={(0.35 + 0.65 * bones) * o} />
      {/* Ovary */}
      {FOLLICLES.map(([p, r], i) => (
        (i > 0 || ripe > 0.01) && <WireMesh key={i} geometry={tract.yolk} color={yolkColor} fill={0.4} opacity={0.9 * o}
          position={[OVARY[0] + p[0], OVARY[1] + p[1], OVARY[2] + p[2]]} scale={r * (i === 0 ? ripe : 1)} />
      ))}
      {/* Oviduct, the active section brighter */}
      {SECTIONS.map((s, i) => (
        <WireMesh key={s.id} geometry={tract.tubes[i]} color={active === s.id ? tractColor : color}
          fill={active === s.id ? 0.08 : 0.025} opacity={(active === s.id ? 0.9 : 0.35) * o} />
      ))}
    </group>
  );
};
