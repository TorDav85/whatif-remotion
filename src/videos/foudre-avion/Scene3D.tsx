/**
 * « Et si la foudre frappait un avion ? » — 3D scene, holo style.
 * Story clock (seconds) in exported constants: also copied at the top of scripts/audio/foudre-avion.py.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {smooth} from '../../core/animation';
import {shotAt, type Shot, type ShotView} from '../../shared/three/shots';
import {
  ElectricArc, ElectronDots, HOLO_DEFAULT, PulseRings, PulseTube, Spark, WireMesh, WireframeScene, type V3,
} from '../../shared/holo';
import {useDispose} from '../../shared/holo/materials';
import {AIRLINER, Airliner, wingChord, wingLeadingEdge} from '../../assets/holo/Airliner';
import {StormCloud} from '../../assets/holo/StormCloud';

export const DURATION = 49;
export const FPS = 30;
/** Hook: the strike, at full speed. */
export const STRIKE = 0.6;
export const FREQ = 5.2;
/** The lightning channel on its own (current, temperature). */
export const POWER = 10.8;
/** The same strike again, slowed down: the channel attaches to the nose… */
export const SKIN = 17.4;
export const ATTACH = 18.0;
/** …the current runs along the skin… */
export const PATH = 23.0;
/** …and leaves by the tail. */
export const EXIT = 26.4;
export const CAGE = 28.4;
/** 1963: the fuel tank of the left wing. */
export const FUEL = 34.4;
export const BOOM = 39.6;
export const FIX = 41.4;
export const END = 44.4;

export const THEME = HOLO_DEFAULT;
/** Colour of the lightning channel (white core, blue halo). */
export const BOLT = '#9db8ff';
/** Typical lightning current, in amperes (National Weather Service). */
export const CURRENT_A = 30000;

// ---- Flight (illustrative: level, low over the grid so the ground stays in frame) ---------------
const A = AIRLINER;
export const ALTITUDE = 60;
const CRUISE = 50;
export const planePos = (t: number): V3 => [0, ALTITUDE, -CRUISE * t];
/** World point of a point given in the plane's own frame. */
export const worldOf = (t: number, local: V3): V3 => {
  const p = planePos(t);
  return [p[0] + local[0], p[1] + local[1], p[2] + local[2]];
};

// ---- Anchors, local to the plane (origin under the main gear, nose towards −z) ------------------
export const NOSE: V3 = [0, A.axisY, A.nose - 0.2];
export const TAIL: V3 = [0, A.axisY, A.tail + 0.2];
export const CENTER: V3 = [0, A.axisY, -4];
const TIP_X = A.span / 2;
export const LEFT_TIP: V3 = [-TIP_X, A.wingY + TIP_X * 0.087, wingLeadingEdge(TIP_X) + 2];
export const LEFT_TANK: V3 = [-18, A.wingY + 2, 6];
const CLOUD: V3 = [-8, 125, -55];
const CLOUD_TO_NOSE: V3 = [-8, 104, -73];
const CLOUD_TO_WING: V3 = [-38, 107, -49];
const GROUND_EXIT: V3 = [12, -ALTITUDE, 90];
/** Fuselage section shown in the Faraday-cage shots. */
export const RING_Z = -12;
export const SKIN_POINT: V3 = [-A.radius, A.axisY, RING_Z];
export const CABIN_POINT: V3 = [0, A.axisY - 0.4, RING_Z];

// ---- Lightning timing ---------------------------------------------------------------------------
const burst = (t: number, at: number, hold: number, decay: number) => (t < at ? 0 : t < at + hold ? 1 : Math.exp(-(t - at - hold) / decay));
/** Hook: three quick return strokes. */
export const hookStrike = (t: number) =>
  t > 3.4 ? 0 : Math.max(burst(t, STRIKE, 0.35, 0.12), burst(t, 1.25, 0.25, 0.12), burst(t, 1.85, 0.4, 0.25));
/** Slow-motion replay: the channel stays attached while the current is explained. */
export const slowStrike = (t: number) => smooth(ATTACH, ATTACH + 0.25, t) * (1 - smooth(FUEL - 0.8, FUEL - 0.2, t));
const slowExit = (t: number) => smooth(EXIT, EXIT + 0.2, t) * (1 - smooth(FUEL - 0.8, FUEL - 0.2, t));
/** 1963: strike on the left wing. */
export const wingStrike = (t: number) => (t >= FIX ? 0 : burst(t, BOOM - 0.35, 0.6, 0.2));
export const blast = (t: number) => (t < BOOM || t >= FIX ? 0 : Math.exp(-(t - BOOM) * 2.2));
/** How far the current has run along the skin, 0 (nose) .. 1 (tail). */
export const currentHead = (t: number) => {
  if (hookStrike(t) > 0.02) return 1;
  if (t < ATTACH) return 0;
  if (t < PATH) return 0.12 * smooth(ATTACH, ATTACH + 0.6, t);
  return 0.12 + 0.88 * Math.min(1, Math.max(0, t - PATH - 0.2) / (EXIT - PATH - 0.2));
};
/** White flash laid over the picture (0..1). */
export const flashAt = (t: number) =>
  Math.max(0.5 * (t >= STRIKE ? Math.exp(-(t - STRIKE) * 7) : 0), 0.3 * (t >= 1.85 ? Math.exp(-(t - 1.85) * 7) : 0),
    0.45 * (t >= BOOM ? Math.exp(-(t - BOOM) * 6) : 0));

// ---- Current paths on the skin --------------------------------------------------------------------
const LENGTH = A.tail - A.nose;
/** Fuselage radius at distance s from the nose (same profile as the Airliner asset). */
const radiusAt = (s: number) => {
  if (s < 9) return A.radius * Math.sqrt(1 - ((9 - s) / 9) ** 2);
  if (s < LENGTH - 20) return A.radius;
  return A.radius * (1 - 0.82 * ((s - (LENGTH - 20)) / 20) ** 1.3);
};
const SKIN_LINES: V3[][] = Array.from({length: 8}, (_, i) => {
  const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
  return Array.from({length: 25}, (_, j) => {
    const s = (LENGTH * j) / 24;
    const r = Math.max(0.05, radiusAt(s)) * 1.04;
    return [r * Math.cos(a), A.axisY + r * Math.sin(a), A.nose + s] as V3;
  });
});
const RING: V3[] = Array.from({length: 33}, (_, i) => {
  const a = (i / 32) * Math.PI * 2;
  return [A.radius * 1.06 * Math.cos(a), A.axisY + A.radius * 1.06 * Math.sin(a), RING_Z] as V3;
});

// ---- Cabin and fuel tanks -------------------------------------------------------------------------
/** One geometry made of boxes ([x, y, z, w, h, d]), so a whole cabin is two draw calls. */
const boxes = (list: number[][]) => {
  const pos: number[] = [];
  for (const [x, y, z, w, h, d] of list) {
    const b = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed();
    pos.push(...(b.getAttribute('position').array as Float32Array));
    b.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
};
const SEATS: number[][] = [];
for (let z = -30; z <= 16; z += 2.3) for (const x of [-2.4, -1.6, -0.8, 0.8, 1.6, 2.4]) SEATS.push([x, A.axisY - 0.65, z, 0.55, 1.1, 0.55]);
const FLOOR: number[][] = [[0, A.axisY - 1.3, -7, 5.8, 0.12, 48]];

const Cabin: React.FC<{color: string; opacity: number}> = ({color, opacity}) => {
  const g = useDispose(useMemo(() => {
    const seats = boxes(SEATS);
    const floor = boxes(FLOOR);
    return {seats, floor, dispose: () => { seats.dispose(); floor.dispose(); }};
  }, []));
  if (opacity <= 0) return null;
  return (
    <>
      <WireMesh geometry={g.seats} color={color} opacity={opacity} fill={0.25 * opacity} />
      <WireMesh geometry={g.floor} color={color} opacity={0.5 * opacity} fill={0} />
    </>
  );
};

/** Right-wing tank; the left one is its mirror. */
const useTank = () => useDispose(useMemo(() => {
  const le = wingLeadingEdge;
  const shape = new THREE.Shape([
    [6, le(6) + 3.5], [30, le(30) + 1.5], [30, le(30) + wingChord(30) - 1.5], [6, le(6) + wingChord(6) - 4.5],
  ].map(([x, z]) => new THREE.Vector2(x, z)));
  return new THREE.ExtrudeGeometry(shape, {depth: 1, bevelEnabled: false})
    .rotateX(Math.PI / 2).rotateZ(5 * (Math.PI / 180)).translate(0, A.wingY + 0.3, 0);
}, []));

// ---- The lightning channel on its own, far from the flight ---------------------------------------
export const LAB: V3 = [3000, 0, 0];
const LAB_TOP: V3 = [LAB[0] - 2, 168, -6];
const LAB_GROUND: V3 = [LAB[0] + 6, 0, 8];
export const LAB_MID: V3 = [LAB[0] + 2, 84, 1];

// ---- Camera -----------------------------------------------------------------------------------------
const v = (p: V3) => new THREE.Vector3(...p);
const shake = (t: number, amp: number) => new THREE.Vector3(
  amp * (Math.sin(t * 31.7) + 0.5 * Math.sin(t * 57.3 + 1)),
  amp * (Math.sin(t * 27.1 + 2) + 0.5 * Math.sin(t * 61.9)),
  amp * 0.6 * Math.sin(t * 43.3 + 3),
);
/** View relative to the middle of the fuselage at time t. */
const rel = (t: number, offset: V3, look: V3 = [0, 0, 0], fov = 45): ShotView => {
  const c = v(worldOf(t, CENTER));
  return {pos: c.clone().add(v(offset)), target: c.clone().add(v(look)), fov};
};
const lab = (offset: V3, look: V3, fov: number): ShotView => ({pos: v(LAB).add(v(offset)), target: v(LAB).add(v(look)), fov});
const orbit = (r: number, a: number, h: number): V3 => [r * Math.sin(a), h, r * Math.cos(a)];
const lerpV = (a: ShotView, b: ShotView, k: number): ShotView =>
  ({pos: a.pos.clone().lerp(b.pos, k), target: a.target.clone().lerp(b.target, k), fov: a.fov + (b.fov - a.fov) * k});

export const SHOTS: Shot[] = [
  // Hook: cloud, plane and ground in one tall frame.
  {from: 0, view: (t, k) => {
    const r = rel(t, orbit(255 - 15 * k, -2.25 + 0.25 * k, -5), [0, 40, 10], 50);
    r.pos.add(shake(t, 1.2 * hookStrike(t)));
    return r;
  }},
  {from: 3.0, view: (t, k) => rel(t, orbit(205 - 15 * k, -1.35 + 0.3 * k, 18), [0, -4, -3], 44)},
  {from: FREQ, view: (t, k) => rel(t, orbit(190, -1.95 + 0.45 * k, 26), [0, 2, -3], 45)},
  {from: 8.0, view: (t, k) => rel(t, [-175 + 10 * k, -22, -95], [0, -3, -3], 46)},
  // The channel alone.
  {from: POWER, view: (_t, k) => lab([60 - 12 * k, 30, 250 - 15 * k], [0, 95, 0], 54)},
  {from: 14.0, view: (_t, k) => lab([80 - 10 * k, 50 + 8 * k, 150], [0, 92, 0], 46)},
  // Slow motion: attach, run along the skin, leave.
  {from: SKIN, view: (t, k) => rel(t, [-165 + 12 * k, 30, -120 + 10 * k], [-4, 40, -30], 48)},
  {from: 20.4, view: (t, k) => rel(t, [-70 + 6 * k, 14, -95 + 8 * k], [0, -4, -34], 42)},
  {from: PATH, view: (t, k) => rel(t, [-195 + 8 * k, 6, -3], [0, 3, -3], 45)},
  {from: EXIT - 0.2, view: (t, k) => rel(t, [-120 + 10 * k, -6, 150 - 10 * k], [4, -22, 50], 50)},
  // Faraday cage: through the skin, then from above.
  {from: CAGE, view: (t, k) => rel(t, [-44 + 4 * k, 13, -50 + 3 * k], [0, -0.5, -8], 40)},
  {from: 31.2, view: (t, k) => rel(t, [-34 + 3 * k, 40 - 4 * k, 14], [0, -0.5, -6], 42)},
  // Fuel tanks, then the 1963 strike on the left wing.
  {from: FUEL, view: (t, k) => rel(t, [-8 + 10 * k, 150, 170], [0, -2, 26], 46)},
  {from: BOOM - 1.2, view: (t, k) => {
    const r = rel(t, [-110 + 6 * k, 36, 62], [-22, 6, 0], 46);
    r.pos.add(shake(t, 1.6 * blast(t)));
    return r;
  }},
  {from: FIX, view: (t, k) => rel(t, [22 - 10 * k, 140 - 8 * k, 168], [0, -2, 26], 46)},
  {from: END, view: (t, k) => lerpV(rel(t, [-70, 18, 100], [0, 2, 0], 46), rel(t, [-130, 150, 230], [0, 0, -40], 50), k)},
];

export const viewAt = (t: number): ShotView => shotAt(SHOTS, t, DURATION);

// ---- Scene ---------------------------------------------------------------------------------------------
export const Scene3D: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  const th = THEME;
  const view = viewAt(t);
  const inLab = t >= POWER && t < SKIN;
  const alpha = smooth(0, 0.4, t) * (1 - smooth(DURATION - 1.4, DURATION - 0.2, t));
  const pos = planePos(t);
  const tank = useTank();

  const hook = hookStrike(t);
  const entry = Math.max(hook, slowStrike(t));
  const exit = Math.max(hook, slowExit(t));
  const wing = wingStrike(t);
  const boom = blast(t);
  const head = currentHead(t);
  const flow = Math.max(hook, slowStrike(t));
  const cage = smooth(CAGE - 0.2, CAGE + 0.4, t) * (1 - smooth(FUEL - 0.5, FUEL, t));
  const tanks = smooth(FUEL, FUEL + 0.6, t) * (1 - smooth(END + 2.5, DURATION - 0.5, t));
  const safe = smooth(FIX + 1.0, FIX + 1.6, t);
  const hit = t >= BOOM && t < FIX;
  const flicker = hit ? 0.75 + 0.25 * Math.sin(frame * 2.3) : 1;
  const tankColor = safe > 0.5 ? th.secondary : th.warn;
  // Slow motion: the channel changes shape less often.
  const hold = t >= SKIN && t < FUEL ? 4 : 2;
  const center: [number, number] = inLab ? [LAB[0], LAB[2]] : [pos[0], pos[2]];
  return (
    <WireframeScene view={view} theme={th} grid={{center, step: 10, size: 600, near: 150, far: 520,
      opacity: alpha * (t >= END ? 1 - smooth(END + 1.5, DURATION, t) : 1)}}>
      {!inLab && (
        <group position={pos}>
          <Airliner color={hit ? th.danger : th.primary} accent={hit ? th.warn : th.secondary} gear={0}
            fill={(cage > 0 ? 0.05 : 0.1) * flicker} opacity={alpha * flicker} />
          <StormCloud position={CLOUD} color={th.primary} opacity={0.4 * alpha} glow={Math.max(entry, wing) * alpha} glowColor={BOLT} />

          {/* The channel: cloud → nose, then tail → ground. */}
          <ElectricArc from={CLOUD_TO_NOSE} to={NOSE} frame={frame} color={BOLT} seed={3} hold={hold} radius={0.5} intensity={entry * alpha} branches={3} roughness={0.2} />
          <ElectricArc from={TAIL} to={GROUND_EXIT} frame={frame} color={BOLT} seed={11} hold={hold} radius={0.5} intensity={exit * alpha} branches={2} roughness={0.2} />
          <Spark position={NOSE} color={BOLT} size={14 + 3 * Math.sin(frame * 1.9)} intensity={entry * alpha} />
          <Spark position={TAIL} color={BOLT} size={12 + 3 * Math.sin(frame * 2.3 + 1)} intensity={exit * alpha} />
          <PulseRings t={t} start={STRIKE} origin={GROUND_EXIT} color={BOLT} speed={45} spacing={16} count={3} life={2.6} radius={200} intensity={alpha} />
          <PulseRings t={t} start={EXIT} origin={GROUND_EXIT} color={BOLT} speed={30} spacing={14} count={3} life={3} radius={160} intensity={alpha} />

          {/* The current stays in the skin. */}
          {SKIN_LINES.map((pts, i) => (
            <PulseTube key={i} points={pts} t={t} color={th.warn} radius={0.14} count={5} speed={0.55} width={0.3} base={0.3}
              head={head} intensity={flow * alpha} halo={3} />
          ))}
          <ElectronDots points={RING} t={t} color={th.warn} count={36} speed={0.3} seed={7} size={0.7} spread={0.1} opacity={cage * alpha} />
          <Cabin color={th.secondary} opacity={Math.max(0.18 * flow, cage) * alpha} />

          {/* Fuel tanks in the wings. */}
          {tanks > 0 && (
            <>
              <WireMesh geometry={tank} color={tankColor} opacity={tanks * alpha} fill={0.45 * tanks} />
              <group scale={[-1, 1, 1]}>
                <WireMesh geometry={tank} color={hit ? th.danger : tankColor} opacity={tanks * alpha * flicker} fill={(hit ? 0.8 : 0.45) * tanks} />
              </group>
            </>
          )}
          <ElectricArc from={CLOUD_TO_WING} to={LEFT_TIP} frame={frame} color={BOLT} seed={23} radius={0.5} intensity={wing * alpha} branches={3} roughness={0.22} />
          <Spark position={LEFT_TIP} color={BOLT} size={12} intensity={wing * alpha} />
          <Spark position={LEFT_TANK} color={th.danger} size={30 + 70 * boom} intensity={boom * alpha} />
          <Spark position={LEFT_TANK} color={th.warn} size={14 + 30 * boom} intensity={boom * alpha} />
        </group>
      )}
      {inLab && (
        <>
          <StormCloud position={[LAB[0], 190, 0]} scale={1.15} color={th.primary} opacity={0.45} glow={0.7 + 0.3 * Math.sin(frame * 1.3)} glowColor={BOLT} />
          <ElectricArc from={LAB_TOP} to={LAB_GROUND} frame={frame} color={BOLT} seed={5} hold={3} radius={0.9} intensity={smooth(POWER, POWER + 0.3, t)} branches={4} roughness={0.16} />
          <Spark position={LAB_GROUND} color={BOLT} size={26 + 5 * Math.sin(frame * 1.7)} intensity={0.9} />
          {[POWER + 0.1, POWER + 2.4, POWER + 4.7].map((start) => (
            <PulseRings key={start} t={t} start={start} origin={LAB_GROUND} color={BOLT} speed={40} spacing={15} count={3} life={3} radius={200} intensity={0.9} />
          ))}
        </>
      )}
    </WireframeScene>
  );
};
