import React, {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {clamp01, smooth} from '../../core/animation';
import {Block, Cyl, Ball} from '../../assets/kit';
import {Person} from '../../assets/Person';
import {CityBase} from '../../assets/city/CityBase';
import {StreetLamp} from '../../assets/city/Street';
import {Armchair, Bed, Bookshelf, CoffeeTable, FloorLamp, InteriorWindow, Nightstand, PictureFrame, PottedPlant, Rug, Sofa, WallClock} from '../../assets/interior';
import {Marc} from '../../shared/characters/Marc';
import {cutsOf, shotAt as shotAtOf, type Shot as ShotOf} from '../../shared/three/shots';

type V3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mix = (a: number, b: number, k: number) => a + (b - a) * clamp01(k);
const mixV = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
/** Yaw that turns a model facing -z toward `to`. */
const faceYaw = (from: V3, to: V3) => Math.atan2(-(to[0] - from[0]), -(to[2] - from[2]));

// ---------- Story clock (s). Mirrored in scripts/audio/marc-noir.py ----------
/** Hook: glowing eyes in the dark, then the same Marc blinded by daylight. */
export const HOOK_DAY = 2.4;
export const NIGHT = 4.8;
export const POWER_OFF = 5.4;
export const BUMP = 7.4;
/** Marc's point of view: grey, but clear. */
export const VIEW_MARC = 8.3;
export const PHONE = 10.8;
export const TORCH = 11.5;
export const SHINE = 12.2;
export const SCREAM = 12.9;
export const EYE = 16.4;
export const EYE_MARC = 19.4;
export const RODS = 23.6;
export const RODS_MARC = 26.9;
export const GRAY = 30.6;
export const GRAY_POV = 33.2;
export const BLUR = 36.6;
export const BLUR_POV = 39.2;
export const DAWN = 42.4;
export const DAZZLE = 49.2;
export const DAZZLE_POV = 51.0;
export const DAZZLE_BACK = 53.4;
export const GLASSES = 56.0;
export const OWL = 61.8;
export const OWL_NIGHT = 64.2;
export const HOOT = 65.1;
export const PUNCH = 67.0;
export const CURTAIN: [number, number] = [67.6, 69.2];
export const END = 70.4;
export const DURATION = 75;

export type World = 'room' | 'street' | 'eye' | 'cells' | 'bedroom';
export const worldAt = (t: number): World =>
  t < HOOK_DAY ? 'room' : t < NIGHT ? 'street' : t < EYE ? 'room' : t < RODS ? 'eye' : t < GRAY ? 'cells' : t < DAWN ? 'room'
    : t < OWL ? 'street' : t < OWL_NIGHT ? 'bedroom' : t < PUNCH ? 'street' : 'room';

/** Fade cuts (real changes of place, time or scale). */
export const DIPS = [NIGHT, EYE, GRAY, DAWN, OWL, OWL_NIGHT, PUNCH];

/** How the room is lit: lamp on, power cut (moonlight only), seen by Marc (clear, made grey on screen), dawn. */
type RoomLight = 'lamp' | 'dark' | 'marc' | 'dawn' | 'torch';
const roomLightAt = (t: number): RoomLight => {
  if (t < HOOK_DAY) return 'dark';
  if (t < POWER_OFF) return 'lamp';
  if (t < VIEW_MARC) return 'dark';
  if (t < PHONE) return 'marc';
  if (t >= GRAY_POV && t < BLUR) return 'marc';
  if (t >= BLUR_POV && t < DAWN) return 'marc';
  if (t >= PUNCH) return 'dawn';
  if (t >= GRAY && t < GRAY_POV) return 'torch';
  return 'dark';
};

/** CSS filter applied to the 3D image (Marc's own eyes: no colours, blur, glare). */
export const visionFilter = (t: number): string | undefined => {
  if (t >= HOOK_DAY && t < NIGHT) return `brightness(${1.25 + 0.15 * Math.sin(t * 5)}) saturate(0.7)`;
  if ((t >= VIEW_MARC && t < PHONE) || (t >= GRAY_POV && t < BLUR)) return 'grayscale(1) contrast(1.15) brightness(1.08)';
  if (t >= BLUR_POV && t < DAWN) return `grayscale(1) contrast(1.1) blur(${(10 * smooth(BLUR_POV, BLUR_POV + 0.6, t)).toFixed(1)}px)`;
  if (t >= DAZZLE_POV && t < DAZZLE_BACK) return `grayscale(1) brightness(${(1 + 2.6 * smooth(DAZZLE_POV, DAZZLE_POV + 1.4, t)).toFixed(2)})`;
  return undefined;
};

/** White glare laid over the image. */
export const glareAt = (t: number) => {
  if (t >= HOOK_DAY && t < NIGHT) return 0.28;
  if (t >= DAZZLE_POV && t < DAZZLE_BACK) return 0.92 * smooth(DAZZLE_POV + 0.4, DAZZLE_POV + 1.6, t);
  if (t >= DAZZLE_BACK && t < GLASSES) return 0.25 * (1 - smooth(DAZZLE_BACK, DAZZLE_BACK + 1.5, t));
  return 0;
};

/** Sunrise progress 0..1 (night → full day). */
export const dawnAt = (t: number) => smooth(DAWN + 0.3, DAWN + 5.8, t);
/** Curtains closed 0..1 in the punch. */
const curtainAt = (t: number) => smooth(CURTAIN[0], CURTAIN[1], t);

const MODEL_H = 2.06;
const S = 1.8 / MODEL_H;
/** Marc's eyes in model units (head of `Marc`, see CharacterHead). */
const EYES: V3[] = [[-0.067, 1.863, -0.168], [0.067, 1.863, -0.168]];

// ---------- Marc's extras ----------
/** Eyeshine: the reflective layer sends the light back out, yellow-green like a cat's. */
const Eyeshine: React.FC<{k: number}> = ({k}) => (k <= 0 ? null : (
  <>
    {EYES.map((p, i) => (
      <group key={i} position={p}>
        <mesh scale={[0.026, 0.02, 0.006]}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshBasicMaterial color={new THREE.Color('#d8ff5a').multiplyScalar(0.4 + 1.6 * k)} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, -0.004]} scale={0.075 * k}>
          <circleGeometry args={[1, 20]} />
          <meshBasicMaterial color="#c8ff4a" transparent opacity={0.28 * k} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
    ))}
  </>
));

const Sunglasses: React.FC = () => (
  <group>
    {EYES.map((p, i) => <Block key={i} p={[p[0] * 1.08, p[1], p[2] - 0.012]} s={[0.1, 0.065, 0.012]} c="#0c0d10" />)}
    <Block p={[0, EYES[0][1] + 0.012, EYES[0][2] - 0.012]} s={[0.04, 0.012, 0.01]} c="#0c0d10" />
    {[-1, 1].map((s) => <Block key={s} p={[s * 0.15, EYES[0][1] + 0.01, -0.07]} s={[0.012, 0.012, 0.2]} c="#0c0d10" />)}
  </group>
);

const Phone: React.FC<{screen?: number; text?: boolean}> = ({screen = 1, text = false}) => (
  <group>
    <Block p={[0, 0, 0]} s={[0.075, 0.15, 0.01]} c="#15171b" />
    <Block p={[0, 0, -0.006]} s={[0.066, 0.135, 0.002]} c="#cfe6ff" e="#cfe6ff" ei={1.2 * screen} />
    {text && Array.from({length: 7}, (_, i) => (
      <Block key={i} p={[i % 2 ? 0.008 : -0.006, 0.05 - i * 0.015, -0.0075]} s={[i % 2 ? 0.04 : 0.05, 0.006, 0.001]} c="#1d2a3a" />
    ))}
  </group>
);

type MarcPose = {pos: V3; yaw: number; walk?: number; right?: V3; left?: V3; squint?: number; smile?: number; glasses?: boolean; phone?: boolean; shine?: number; lying?: boolean};

// ---------- Living room (metres; back wall z = 2.8 with the window, the camera usually looks toward +z) ----------
const MARC_ROOM: V3 = [0.6, 0, 0.7];
const JULIEN_PHONE: V3 = [-0.9, 0, -0.5];
const HAND_FACE: V3 = [0.06, 1.97, -0.24];
const HAND_NOSE: V3 = [0.03, 1.83, -0.3];
const WINDOW_X = 1.5;

const marcRoomAt = (t: number): MarcPose => {
  if (t < HOOK_DAY) return {pos: MARC_ROOM, yaw: 0, shine: 1};
  if (t >= PUNCH) {
    // At the window, pulling the curtains; turns back to us in the dark, eyes shining.
    const turn = smooth(CURTAIN[1] - 0.1, CURTAIN[1] + 0.6, t);
    return {pos: [WINDOW_X - 0.2, 0, 2.05], yaw: mix(Math.PI, 0.25, turn), right: turn < 0.5 ? [0.22, 1.7, -0.45] : undefined, left: turn < 0.5 ? [-0.22, 1.7, -0.45] : undefined,
      shine: smooth(CURTAIN[1] + 0.2, CURTAIN[1] + 0.8, t), smile: turn};
  }
  if (t >= BLUR) return {pos: [0.1, 0, 0.2], yaw: 0, right: HAND_NOSE, phone: true, shine: 0.55};
  const lit = t >= SHINE && t < EYE ? smooth(SHINE - 0.2, SHINE + 0.2, t) : t >= GRAY && t < GRAY_POV ? 0.9 : 0;
  return {pos: MARC_ROOM, yaw: 0, shine: lit};
};

type JulienPose = {pos: V3; yaw: number; pose: 'debout' | 'marche' | 'assis' | 'bras-leves'; phase: number};
const julienAt = (t: number): JulienPose | null => {
  if (t < NIGHT || t >= BLUR) return null;
  if (t < POWER_OFF) return {pos: [-1.3, 0, 0.1], yaw: faceYaw([-1.3, 0, 0.1], MARC_ROOM), pose: 'debout', phase: 0};
  if (t < PHONE) {
    // Groping in the dark toward the coffee table, bumps it, gropes on.
    const k = smooth(POWER_OFF + 0.4, BUMP, t);
    const back = smooth(BUMP, BUMP + 0.3, t);
    const pos = mixV([-1.3, 0, 0.1], [-0.75, 0, 0.62], k);
    pos[2] -= 0.15 * back;
    return {pos, yaw: faceYaw(pos, [0, 0, 2]), pose: t > BUMP && t < BUMP + 0.8 ? 'bras-leves' : 'marche', phase: t * 3};
  }
  return {pos: JULIEN_PHONE, yaw: faceYaw(JULIEN_PHONE, MARC_ROOM), pose: t >= SCREAM && t < SCREAM + 1.6 ? 'bras-leves' : 'debout', phase: 0};
};

const JULIEN_LOOK = {shirt: '#3a6fb0', pants: '#2f343c', skin: '#d9a27c', hair: '#1e1712'};
const FRUIT: [V3, string][] = [[[-0.62, 0.5, 1.12], '#f08a24'], [[-0.5, 0.5, 1.08], '#d8352a'], [[-0.56, 0.5, 1.2], '#7ab83a'], [[-0.44, 0.52, 1.18], '#f2cf3a'], [[-0.56, 0.58, 1.13], '#d8352a']];

const RoomShell: React.FC<{light: RoomLight; t: number; window: number}> = ({light, t, window: win}) => {
  const wall = '#e2d8c6';
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[10, 10]} /><meshStandardMaterial color="#9a7652" roughness={0.85} /></mesh>
      {Array.from({length: 26}, (_, i) => <Block key={i} p={[-5 + i * 0.4, 0.002, 0]} s={[0.012, 0.004, 10]} c="#7e5f40" />)}
      <mesh position={[0, 1.6, 2.8]} rotation={[0, Math.PI, 0]}><planeGeometry args={[10, 3.2]} /><meshStandardMaterial color={wall} roughness={0.95} /></mesh>
      <mesh position={[-3.2, 1.6, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[10, 3.2]} /><meshStandardMaterial color={wall} roughness={0.95} /></mesh>
      <mesh position={[3.2, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[10, 3.2]} /><meshStandardMaterial color={wall} roughness={0.95} /></mesh>
      <mesh position={[0, 1.6, -3.6]}><planeGeometry args={[10, 3.2]} /><meshStandardMaterial color={wall} roughness={0.95} /></mesh>
      <mesh position={[0, 3.2, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[10, 10]} /><meshStandardMaterial color="#f2efe8" roughness={1} /></mesh>
      <group position={[WINDOW_X, 0.85, 2.78]}><InteriorWindow curtain="#5a3a5a" light={win} view={light === 'dawn' ? '#ffd9a0' : '#1c2a4a'} /></group>
      <group position={[-0.7, 0, 2.3]}><Sofa color="#4a6a8a" cushion="#e8c45a" /></group>
      <group position={[2.3, 0, 1.0]} rotation={[0, Math.PI / 2, 0]}><Armchair color="#c0392b" /></group>
      <group position={[-0.55, 0, 1.15]}><CoffeeTable /></group>
      <group position={[-0.6, 0.004, 1.2]}><Rug color="#b8322a" border="#e8c45a" w={2.6} d={1.8} /></group>
      <group position={[-2.6, 0, 2.4]}><FloorLamp lit={light === 'lamp' ? 1 : 0} /></group>
      <group position={[-3.05, 0, 0.6]} rotation={[0, Math.PI / 2, 0]}><Bookshelf width={1.6} seed={9} /></group>
      <group position={[2.8, 0, 2.3]}><PottedPlant size={1.2} /></group>
      <group position={[-0.7, 1.75, 2.77]}><PictureFrame w={1.1} h={0.7} sky="#e8a33a" land="#3f7a4a" /></group>
      <group position={[-1.9, 2.25, 2.77]}><WallClock time={light === 'dawn' ? 6.9 : 0.2 + (t - NIGHT) / 3600} /></group>
      {FRUIT.map(([p, c], i) => <Ball key={i} p={p} rad={0.06} c={c} />)}
      <Cyl p={[-0.55, 0.45, 1.15]} rad={0.16} h={0.05} c="#e8e2d2" />
    </group>
  );
};

/** Curtains that close over the window in the punch. */
const Curtains: React.FC<{k: number}> = ({k}) => (
  <>
    {[-1, 1].map((s) => (
      <Block key={s} p={[WINDOW_X + s * mix(0.95, 0.27, k), 1.75, 2.62]} s={[0.56, 2.1, 0.05]} c="#22283a" />
    ))}
    <Cyl p={[WINDOW_X, 2.82, 2.62]} rad={0.015} h={2.4} r={[0, 0, Math.PI / 2]} c="#23272b" />
  </>
);

/** Phone torch: a spotlight on Marc's face and a faint visible beam. */
const Torch: React.FC<{from: V3; to: V3; k: number}> = ({from, to, k}) => {
  const target = React.useMemo(() => new THREE.Object3D(), []);
  target.position.set(...to);
  const A = new THREE.Vector3(...from);
  const B = new THREE.Vector3(...to);
  const d = B.clone().sub(A);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.clone().normalize());
  return (
    <>
      <primitive object={target} />
      <spotLight position={from} target={target} angle={0.32} penumbra={0.6} intensity={9 * k} distance={9} decay={1.3} color="#f4f6ff" />
      <mesh position={A.clone().add(B).multiplyScalar(0.5)} quaternion={q}>
        <coneGeometry args={[0.38, d.length(), 20, 1, true]} />
        <meshBasicMaterial color="#e8f0ff" transparent opacity={0.07 * k} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <group position={from} rotation={[0, faceYaw(from, to), 0]}><Phone /></group>
    </>
  );
};

const RoomScene: React.FC<{t: number}> = ({t}) => {
  const light = roomLightAt(t);
  const m = marcRoomAt(t);
  const j = julienAt(t);
  const torchOn = (t >= TORCH && t < EYE) || (t >= GRAY && t < GRAY_POV) ? smooth(TORCH, TORCH + 0.15, t >= GRAY ? TORCH + 1 : t) : 0;
  const close = curtainAt(t);
  const dawn = light === 'dawn' ? 1 - close : 0;
  const head: V3 = [m.pos[0], 1.62, m.pos[2]];
  const julienHand: V3 = j ? [j.pos[0] + 0.32 * Math.sin(j.yaw + Math.PI) , 1.3, j.pos[2] - 0.32 * Math.cos(j.yaw + Math.PI) ] : [0, 0, 0];
  return (
    <>
      {light === 'lamp' && <>
        <hemisphereLight color="#fff1d8" groundColor="#6a5a48" intensity={0.55} />
        <pointLight position={[-2.6, 1.7, 2.3]} intensity={2.2} distance={9} decay={1.2} color="#ffd9a0" />
      </>}
      {light === 'dark' && <>
        <ambientLight intensity={0.09} color="#5a6a9a" />
        <directionalLight position={[WINDOW_X, 2.2, 5]} intensity={0.55} color="#7f96d8" />
      </>}
      {light === 'torch' && <>
        <ambientLight intensity={0.08} color="#5a6a9a" />
        <spotLight position={[0.9, 1.6, -0.9]} target-position={[-0.5, 0.4, 1.2]} angle={0.55} penumbra={0.5} intensity={14} distance={9} decay={1.2} color="#f4f6ff" />
        <pointLight position={[0.9, 1.5, -0.8]} intensity={0.8} distance={5} decay={1.4} color="#e8f0ff" />
      </>}
      {light === 'marc' && <>
        <hemisphereLight color="#ffffff" groundColor="#8a8a8a" intensity={1.0} />
        <directionalLight position={[2, 4, -3]} intensity={1.1} />
      </>}
      {light === 'dawn' && <>
        <ambientLight intensity={0.03 + 0.25 * dawn} />
        <directionalLight position={[WINDOW_X, 2.0, 6]} intensity={2.6 * dawn} color="#ffc27a" />
        <pointLight position={[WINDOW_X, 1.6, 2.4]} intensity={2.5 * dawn} distance={6} decay={1.4} color="#ffcf8a" />
        <directionalLight position={[WINDOW_X, 2.2, 5]} intensity={0.2 * (1 - dawn)} color="#7f96d8" />
      </>}
      <RoomShell light={light} t={t} window={light === 'lamp' ? 0.15 : light === 'dawn' ? 0.2 + 1.6 * dawn : light === 'marc' ? 0.5 : 0.08} />
      {t >= PUNCH && <Curtains k={close} />}
      <group position={m.pos} rotation={[0, m.yaw, 0]}>
        <group scale={S}>
          {!(t >= BLUR_POV && t < DAWN) && <Marc t={t} rightHand={m.right} leftHand={m.left} smile={m.smile} />}
          <Eyeshine k={m.shine ?? 0} />
          {m.phone && <group position={[HAND_NOSE[0], HAND_NOSE[1] + 0.02, HAND_NOSE[2] - 0.06]} rotation={[0, Math.PI, 0]}><Phone text /></group>}
        </group>
      </group>
      {m.phone && <pointLight position={[m.pos[0], 1.62, m.pos[2] - 0.35]} intensity={0.8} distance={2.2} decay={1.5} color="#cfe6ff" />}
      {j && (
        <group position={j.pos} rotation={[0, j.yaw, 0]}>
          <Person {...JULIEN_LOOK} pose={j.pose} phase={j.phase} />
        </group>
      )}
      {j && torchOn > 0 && <Torch from={julienHand} to={head} k={torchOn} />}
    </>
  );
};

// ---------- Bedroom (afternoon, shutters closed): Marc asleep ----------
const BedroomScene: React.FC<{t: number}> = ({t}) => (
  <>
    <hemisphereLight color="#b8a8d8" groundColor="#4a3a3a" intensity={0.45} />
    <pointLight position={[1.6, 1.6, 2.3]} intensity={2.4} distance={7} decay={1.3} color="#ffcf8a" />
    <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[10, 10]} /><meshStandardMaterial color="#8a6a4a" roughness={0.85} /></mesh>
    <mesh position={[0, 1.6, 2.8]} rotation={[0, Math.PI, 0]}><planeGeometry args={[10, 3.2]} /><meshStandardMaterial color="#c9bfd6" roughness={0.95} /></mesh>
    <mesh position={[-3.2, 1.6, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[10, 3.2]} /><meshStandardMaterial color="#c9bfd6" roughness={0.95} /></mesh>
    <mesh position={[3.2, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[10, 3.2]} /><meshStandardMaterial color="#c9bfd6" roughness={0.95} /></mesh>
    {/* Closed shutters: daylight leaking through the slats */}
    <Block p={[1.6, 1.55, 2.76]} s={[1.1, 1.5, 0.04]} c="#3a3044" />
    {Array.from({length: 9}, (_, i) => <Block key={i} p={[1.6, 0.9 + i * 0.16, 2.73]} s={[1.0, 0.025, 0.01]} c="#ffd28a" e="#ffd28a" ei={1.4} />)}
    <group position={[0.2, 0, 1.7]}><Bed duvet="#3a4a7a" /></group>
    <group position={[-1.15, 0, 2.4]}><Nightstand /></group>
    {/* Marc asleep on his back, head on the pillow */}
    <group position={[0.2, 0.6, 0.72]} rotation={[Math.PI / 2, 0, 0]}>
      <group scale={S}><Marc t={t * 0.2} /></group>
    </group>
    <Block p={[0.2, 0.74, 1.3]} s={[1.5, 0.16, 1.25]} c="#3a4a7a" />
  </>
);

// ---------- The eye in cross-section (light comes from -x) ----------
const RAY_YS = [-0.36, -0.18, 0, 0.18, 0.36];
const LENS_X = -0.72;
const FOCUS: V3 = [0.93, 0, 0];
const RAY_START = -7;
const RAY_SPEED = 4.5;

const Segment: React.FC<{a: V3; b: V3; w?: number; color?: string}> = ({a, b, w = 0.025, color = '#ffe45c'}) => {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const len = d.length();
  if (len < 1e-4) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return (
    <mesh position={A.clone().add(B).multiplyScalar(0.5)} quaternion={q} scale={[w, len, w]}>
      <cylinderGeometry args={[1, 1, 1, 6]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
};

/** A ray drawn along a polyline up to length `head`; segments from `bounce` on are the reflected light. */
const Ray: React.FC<{pts: V3[]; head: number; bounce?: number}> = ({pts, head, bounce = 99}) => {
  let left = head;
  const segs: React.ReactNode[] = [];
  for (let i = 0; i < pts.length - 1 && left > 0; i++) {
    const a = new THREE.Vector3(...pts[i]);
    const b = new THREE.Vector3(...pts[i + 1]);
    const len = a.distanceTo(b);
    const end = a.clone().lerp(b, Math.min(1, left / len));
    segs.push(<Segment key={i} a={pts[i]} b={[end.x, end.y, end.z]} color={i >= bounce ? '#b8ff5a' : '#ffe45c'} w={i >= bounce ? 0.02 : 0.025} />);
    left -= len;
  }
  return <>{segs}</>;
};

const rayLength = (pts: V3[]) => pts.slice(1).reduce((s, p, i) => s + new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...pts[i])), 0);

const EyeScene: React.FC<{t: number}> = ({t}) => {
  const marc = t >= EYE_MARC;
  const start = marc ? EYE_MARC + 0.5 : EYE + 0.6;
  const head = Math.max(0, (t - start) * RAY_SPEED);
  const toRetina = FOCUS[0] - RAY_START + 0.3;
  const hit = smooth(start + toRetina / RAY_SPEED, start + toRetina / RAY_SPEED + 0.3, t);
  const second = marc ? smooth(start + (toRetina + 1.8) / RAY_SPEED, start + (toRetina + 1.8) / RAY_SPEED + 0.3, t) : 0;
  const mirror = smooth(EYE_MARC - 0.3, EYE_MARC + 0.5, t);
  return (
    <>
      <color attach="background" args={['#0b1020']} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[2, 3, 6]} intensity={1.6} />
      <mesh>
        <sphereGeometry args={[1, 40, 24]} />
        <meshStandardMaterial color="#f4f1ea" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* Retina: the cap at the back, glowing where the light is absorbed */}
      <mesh rotation={[0, 0, -Math.PI / 2]}>
        <sphereGeometry args={[0.95, 40, 16, 0, Math.PI * 2, 0, 1.1]} />
        <meshStandardMaterial color="#c43b52" emissive="#ff6070" emissiveIntensity={0.15 + 0.7 * hit + 0.9 * second} transparent opacity={0.92} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* Tapetum lucidum: the mirror layer just behind it (Marc's eye only) */}
      {mirror > 0 && (
        <mesh rotation={[0, 0, -Math.PI / 2]}>
          <sphereGeometry args={[1.0, 40, 16, 0, Math.PI * 2, 0, 1.15]} />
          <meshStandardMaterial color="#cfe8a0" metalness={0.9} roughness={0.15} emissive="#a8d860" emissiveIntensity={0.5 * mirror} transparent opacity={0.85 * mirror} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}
      <mesh position={[LENS_X, 0, 0]} scale={[0.14, 0.36, 0.36]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color="#bfe3ff" transparent opacity={0.6} depthWrite={false} />
      </mesh>
      <mesh position={[-0.86, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.36, 0.06, 8, 32]} />
        <meshStandardMaterial color="#5a7a3a" />
      </mesh>
      <mesh position={[1.25, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.13, 0.16, 0.6, 12]} />
        <meshStandardMaterial color="#e8b8a0" />
      </mesh>
      {RAY_YS.map((y, i) => {
        const pts: V3[] = marc
          ? [[RAY_START, y, 0], [LENS_X, y, 0], [FOCUS[0] + 0.06, -y * 0.06, 0], [LENS_X, -y * 0.9, 0], [RAY_START + 2, -y * 3.2, 0]]
          : [[RAY_START, y, 0], [LENS_X, y, 0], FOCUS];
        return <Ray key={`${i}-${marc}`} pts={pts} head={Math.min(head, rayLength(pts))} bounce={2} />;
      })}
      {hit > 0 && <Ball p={FOCUS} rad={0.06 + 0.03 * Math.sin(t * 12) * hit + 0.04 * second} c="#fff2a0" e="#ffe45c" ei={3 * hit} />}
    </>
  );
};

// ---------- Photoreceptors: cones (colours) and rods (night) ----------
const GRID = (() => {
  const out: {x: number; z: number; cone: boolean; hue: string}[] = [];
  const hues = ['#e0453a', '#4cbf5a', '#3f6fe0'];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 9; c++) {
      const cone = (c * 3 + r * 7) % 5 === 0;
      out.push({x: (c - 4) * 0.5 + (r % 2) * 0.25, z: (r - 1.5) * 0.5, cone, hue: hues[(c + r) % 3]});
    }
  }
  return out;
})();

const CellsScene: React.FC<{t: number}> = ({t}) => {
  const swap = smooth(RODS_MARC, RODS_MARC + 1.2, t);
  return (
    <>
      <color attach="background" args={['#100a1c']} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 6, 4]} intensity={1.4} />
      <pointLight position={[0, 3, 0]} intensity={1.2} distance={8} color="#c8b0ff" />
      <Block p={[0, -0.05, 0]} s={[5.4, 0.1, 2.6]} c="#5a2a3a" />
      {GRID.map((g, i) => {
        const pulse = 0.25 + 0.25 * Math.sin(t * 3 + i * 1.7);
        const rodScale = g.cone ? swap : 1;
        const coneScale = g.cone ? 1 - swap : 0;
        return (
          <group key={i} position={[g.x, 0, g.z]}>
            {rodScale > 0.01 && (
              <group scale={[1, rodScale, 1]}>
                <Cyl p={[0, 0.45, 0]} rad={0.07} h={0.9} c="#d9c8b0" />
                <Cyl p={[0, 1.25, 0]} rad={0.09} h={0.7} c="#b49ad8" e="#b49ad8" ei={pulse} />
              </group>
            )}
            {coneScale > 0.01 && (
              <group scale={coneScale}>
                <Cyl p={[0, 0.3, 0]} rad={0.08} h={0.6} c="#d9c8b0" />
                <mesh position={[0, 0.85, 0]}>
                  <coneGeometry args={[0.17, 0.55, 16]} />
                  <meshStandardMaterial color={g.hue} emissive={g.hue} emissiveIntensity={0.25} flatShading />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
    </>
  );
};

// ---------- Owl on a lamp post ----------
const Owl: React.FC<{t: number}> = ({t}) => {
  const turn = Math.sin(Math.max(0, t - HOOT + 0.6) * 2.2) * 0.9 * smooth(HOOT - 0.6, HOOT, t);
  return (
    <group>
      <mesh position={[0, 0.2, 0]} scale={[0.17, 0.24, 0.15]}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#7a5a3a" flatShading /></mesh>
      <group position={[0, 0.48, 0]} rotation={[0, turn, 0]}>
        <mesh scale={[0.15, 0.13, 0.13]}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#8a6a48" flatShading /></mesh>
        <mesh position={[0, 0, -0.1]} scale={[0.12, 0.1, 0.03]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#e8d8b8" flatShading /></mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <Ball p={[s * 0.05, 0.01, -0.125]} rad={0.035} c="#f2c230" e="#f2c230" ei={0.8} />
            <Ball p={[s * 0.05, 0.01, -0.152]} rad={0.016} c="#111111" />
            <Block p={[s * 0.08, 0.13, 0]} s={[0.03, 0.08, 0.03]} r={[0, 0, -s * 0.4]} c="#5a4028" />
          </group>
        ))}
        <Block p={[0, -0.03, -0.14]} s={[0.025, 0.04, 0.03]} c="#d8a030" />
      </group>
    </group>
  );
};

// ---------- Street (CityBase; road along z, sidewalks at |x| 5–9, facades at x = ±9) ----------
const SIDE = 6.4;
const PEDS = [
  {x: 7.4, z0: -26, v: 1.2, dir: 1, look: {shirt: '#b8322a', pants: '#2f343c', skin: '#e8b894', hair: '#3a2a1e'}},
  {x: 7.9, z0: 4, v: 1.1, dir: -1, look: {shirt: '#e8c45a', pants: '#3a3f47', skin: '#9a6a4a', hair: '#1a1410', hairStyle: 'long' as const}},
  {x: -6.9, z0: -18, v: 1.3, dir: 1, look: {shirt: '#3f6b4a', pants: '#40515b', skin: '#f0c8a8', hair: '#8a6a3a'}},
];

const marcStreetAt = (t: number): MarcPose => {
  if (t < NIGHT) return {pos: [SIDE, 0.15, -6], yaw: 0, right: HAND_FACE, squint: 1};
  if (t < DAZZLE) return {pos: [8.4, 0.15, -12], yaw: Math.PI / 2};
  if (t < GLASSES) {
    const out = smooth(DAZZLE + 0.2, DAZZLE + 1.4, t);
    const blind = smooth(DAZZLE_POV - 0.4, DAZZLE_POV, t);
    return {pos: [mix(8.6, 7.4, out), 0.15, -12], yaw: Math.PI / 2, walk: out < 1 ? 0.6 : 0, right: blind > 0 ? mixV([0.3, 0.94, 0], HAND_FACE, blind) : undefined,
      left: t > DAZZLE_BACK ? [-0.06, 1.97, -0.24] : undefined, squint: blind};
  }
  if (t < OWL) return {pos: [SIDE, 0.15, mix(4, -3.5, (t - GLASSES) / (OWL - GLASSES))], yaw: 0, walk: 0.8, glasses: true};
  return {pos: [6.7, 0.15, mix(-15.5, -20.5, (t - OWL_NIGHT) / (PUNCH - OWL_NIGHT))], yaw: 0, walk: 0.8, smile: 1, shine: 0.6};
};

/** Sun placed around the camera (cam + dir × 400) so it never hides behind a facade. */
const Sun: React.FC<{view: View; up: number; k: number}> = ({view, up, k}) => {
  const dir = new THREE.Vector3(0.12, up, -1).normalize();
  const p = view.pos.clone().add(dir.multiplyScalar(400));
  return (
    <group position={p}>
      <mesh><sphereGeometry args={[14, 24, 16]} /><meshBasicMaterial color="#fff4d0" toneMapped={false} fog={false} /></mesh>
      <mesh scale={2.4}><sphereGeometry args={[14, 24, 16]} /><meshBasicMaterial color="#ffd27a" transparent opacity={0.25 * k} fog={false} depthWrite={false} /></mesh>
    </group>
  );
};

const StreetScene: React.FC<{t: number; view: View}> = ({t, view}) => {
  const m = marcStreetAt(t);
  const night = t >= OWL_NIGHT;
  const dawning = t >= DAWN && t < DAZZLE;
  const d = dawning ? dawnAt(t) : 1;
  const lit = night ? 1 : dawning ? 1 - smooth(DAWN + 0.5, DAWN + 3.5, t) : 0;
  const skyTop = night ? '#0b1030' : dawning ? `#${new THREE.Color('#1c2550').lerp(new THREE.Color('#6a9ad6'), d).getHexString()}` : '#6a9ad6';
  const skyBottom = night ? '#2a2a50' : dawning ? `#${new THREE.Color('#ff9a5a').lerp(new THREE.Color('#f3e6cf'), d * d).getHexString()}` : '#f3e6cf';
  const showSun = dawning || (t >= HOOK_DAY && t < NIGHT);
  return (
    <CityBase time={t} seed={11} lit={lit} traffic={!night} crowd={false} fogFar={night ? 260 : 460} focus={view.pos.z - 10} skyTop={skyTop} skyBottom={skyBottom}>
      {dawning && <directionalLight position={[10, 2 + 30 * d, -60]} intensity={0.6 + 1.2 * d} color="#ffc890" />}
      {showSun && <Sun view={view} up={dawning ? mix(-0.02, 0.2, d) : 0.32} k={1} />}
      <group position={m.pos} rotation={[0, m.yaw, 0]}>
        <group scale={S}>
          <Marc t={t} walk={m.walk ?? 0} cold={m.squint ? 0.6 * m.squint : 0} smile={m.smile} rightHand={m.right} leftHand={m.left} />
          {m.glasses && <Sunglasses />}
          {night && <Eyeshine k={m.shine ?? 0} />}
        </group>
      </group>
      {!night && t >= DAZZLE && PEDS.map((p, i) => (
        <group key={i} position={[p.x, 0.15, p.z0 + p.dir * p.v * (t - DAZZLE)]} rotation={[0, p.dir > 0 ? Math.PI : 0, 0]}>
          <Person {...p.look} pose="marche" phase={t * 7 + i} />
        </group>
      ))}
      {night && (
        <>
          <group position={[5.3, 0.15, -22]}><StreetLamp lit={1} /></group>
          <group position={[5.3, 4.32, -22]} rotation={[0, -0.5, 0]}><Owl t={t} /></group>
        </>
      )}
    </CityBase>
  );
};

// ---------- Camera ----------
const Rig: React.FC<{pos: THREE.Vector3; target: THREE.Vector3; fov: number; near: number}> = ({pos, target, fov, near}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.copy(pos);
    camera.up.set(0, 1, 0);
    camera.fov = fov;
    camera.near = near;
    camera.far = 3000;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  });
  return null;
};

type View = {pos: THREE.Vector3; target: THREE.Vector3; fov: number; shake?: number};
type Shot = ShotOf<View>;

const FACE = V(MARC_ROOM[0], 1.62, MARC_ROOM[2]);

export const SHOTS: Shot[] = [
  // Hook: two eyes shining in the dark.
  {from: 0, view: (t, k) => ({pos: V(MARC_ROOM[0] + 0.05, 1.6, mix(-0.55, -0.35, k)), target: FACE, fov: 42})},
  // Hook: the same Marc blinded by daylight.
  {from: HOOK_DAY, view: (t, k) => ({pos: V(SIDE - 0.4, 1.5, mix(-8.6, -8.2, k)), target: V(SIDE, 1.6, -6), fov: 44})},
  // Midnight: the lamp is on, then the power goes.
  {from: NIGHT, view: (t, k) => ({pos: V(mix(1.9, 1.7, k), 1.55, mix(-2.4, -2.2, k)), target: V(-0.3, 1.0, 0.8), fov: 52})},
  // Marc's eyes: the room in grey, but clear; Julien groping.
  {from: VIEW_MARC, view: (t, k) => ({pos: V(MARC_ROOM[0] + 0.3, 1.63, MARC_ROOM[2] - 0.6), target: V(mix(-0.7, -0.8, k), 1.1, mix(0.5, 0.6, k)), fov: 66})},
  // Julien turns his phone torch on toward Marc.
  {from: PHONE, view: (t, k) => ({pos: V(mix(-1.5, -1.4, k), 1.55, mix(-1.4, -1.25, k)), target: V(0.4, 1.4, 0.7), fov: 48})},
  // Close on the eyes: they shine like a cat's.
  {from: SHINE - 0.1, view: (t, k) => ({pos: V(MARC_ROOM[0] - 0.12, 1.62, mix(-0.3, -0.18, k)), target: FACE, fov: 40,
    shake: Math.max(0, 1 - Math.abs(t - SCREAM - 0.2) / 0.6) * 0.6})},
  // The eye in cross-section: one pass on the retina.
  {from: EYE, view: (t, k) => ({pos: V(mix(0.3, 0.2, k), 0.4, mix(8.6, 7.6, k)), target: V(0.1, 0.25, 0), fov: 45})},
  // Marc's eye: the mirror sends the light back through.
  {from: EYE_MARC, view: (t, k) => ({pos: V(mix(-0.3, -0.1, k), 0.3, mix(8.0, 7.2, k)), target: V(0.1, 0.25, 0), fov: 45})},
  // Photoreceptors: cones and rods.
  {from: RODS, view: (t, k) => {
    const a = mix(-0.5, 0.1, k);
    return {pos: V(Math.sin(a) * 6.8, 3.4, -Math.cos(a) * 6.8), target: V(0, 0.55, 0), fov: 40};
  }},
  // Marc's retina: only rods left.
  {from: RODS_MARC, view: (t, k) => {
    const a = mix(0.15, 0.6, k);
    return {pos: V(Math.sin(a) * 6.4, 3.2, -Math.cos(a) * 6.4), target: V(0, 0.55, 0), fov: 40};
  }},
  // In the torchlight, our eyes see the colours…
  {from: GRAY, view: (t, k) => ({pos: V(mix(-0.3, -0.25, k), 1.55, mix(-1.3, -1.1, k)), target: V(-0.35, 0.55, 1.15), fov: 50})},
  // …Marc sees the same room in grey.
  {from: GRAY_POV, view: (t, k) => ({pos: V(0.0, 1.55, mix(0.25, 0.4, k)), target: V(-0.5, 0.55, 1.15), fov: 52})},
  // Marc, phone against his nose.
  {from: BLUR, view: (t, k) => ({pos: V(mix(0.9, 0.75, k), 1.65, mix(-0.9, -0.75, k)), target: V(0.1, 1.68, 0.2), fov: 44})},
  // What he sees: a blurred screen.
  {from: BLUR_POV, view: (t, k) => ({pos: V(0.13, 1.62, mix(0.1, 0.08, k)), target: V(0.126, 1.6, -1.0), fov: 50})},
  // Sunrise over the street, from above.
  {from: DAWN, view: (t, k) => ({pos: V(mix(-2.5, -2.0, k), mix(14, 22, k), mix(30, 26, k)), target: V(0, 8, -60), fov: 50})},
  // Marc steps out of his building.
  {from: DAZZLE, view: (t, k) => ({pos: V(mix(5.5, 5.7, k), 1.5, mix(-14.8, -14.5, k)), target: V(7.8, 1.5, -12), fov: 48})},
  // His eyes: the image burns to white.
  {from: DAZZLE_POV, view: (t, k) => ({pos: V(7.3, 1.63, -12), target: V(0, mix(2.0, 3.0, k), mix(-14, -16, k)), fov: 55})},
  // Blinded, hands over his eyes.
  {from: DAZZLE_BACK, view: (t, k) => ({pos: V(mix(5.5, 5.6, k), 1.45, mix(-9.6, -9.9, k)), target: V(7.4, 1.6, -12), fov: 46})},
  // With very dark glasses, walking on.
  {from: GLASSES, view: (t, k) => ({pos: V(SIDE - 0.3, 1.6, mix(-6.5, -7.0, k)), target: V(SIDE, 1.5, mix(2, -1, k)), fov: 36})},
  // Afternoon: asleep, shutters closed.
  {from: OWL, view: (t, k) => ({pos: V(mix(1.2, 1.1, k), 1.75, mix(1.3, 1.45, k)), target: V(0.2, 0.7, 2.3), fov: 44})},
  // Night: out and happy; an owl on the lamp post.
  {from: OWL_NIGHT, view: (t, k) => {
    const up = smooth(HOOT - 0.9, HOOT - 0.1, t);
    return {pos: V(mix(2.8, 3.4, up), mix(2.4, 4.6, up), mix(-27.5, -25.6, up)), target: V(mix(6.4, 5.3, up), mix(1.2, 4.6, up), mix(-17.5, -22, up)), fov: mix(40, 22, up)};
  }},
  // Dawn: he closes the curtains on the day.
  {from: PUNCH, view: (t, k) => ({pos: V(mix(0.0, 0.2, k), 1.6, mix(-0.2, 0.2, k)), target: V(WINDOW_X - 0.1, 1.55, 2.4), fov: 50})},
];
export const CUTS = cutsOf(SHOTS);

const shotAt = (t: number): View => shotAtOf(SHOTS, t, DURATION);

export const Scene3D: React.FC<{t: number}> = ({t}) => {
  const base = shotAt(t);
  const s = base.shake ?? 0;
  const view = s > 0 ? {...base, pos: base.pos.clone().add(V(Math.sin(t * 61) * 0.03 * s, Math.sin(t * 47) * 0.025 * s, 0))} : base;
  const world = worldAt(t);
  return (
    <>
      <Rig pos={view.pos} target={view.target} fov={view.fov} near={0.02} />
      {world === 'room' && <><color attach="background" args={['#05060a']} /><RoomScene t={t} /></>}
      {world === 'bedroom' && <><color attach="background" args={['#05060a']} /><BedroomScene t={t} /></>}
      {world === 'eye' && <EyeScene t={t} />}
      {world === 'cells' && <CellsScene t={t} />}
      {world === 'street' && <StreetScene t={t} view={view} />}
    </>
  );
};
