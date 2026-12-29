import React from 'react';
import * as THREE from 'three';
import {Ball, Block, Cyl} from './kit';

type V3 = [number, number, number];

/** Expressions shown on the robot's screen face. */
export type RobotMood = 'neutre' | 'content' | 'coeur' | 'erreur' | 'dollar' | 'rouge';

export type RobotProps = {
  /** seconds: hover bob and blinking. */
  t: number;
  mood?: RobotMood;
  /** 0..1 talking: the mouth bar pulses. */
  talk?: number;
  /** Hand targets in the robot's frame (origin on the floor, facing −z); default: arms down. */
  leftHand?: V3;
  rightHand?: V3;
  /** Head tilt (radians, around z) and turn (around y). */
  tilt?: number;
  turn?: number;
  /** Shell colour and screen glow colour. */
  shell?: string;
  glow?: string;
  /** 0..1 how high it floats above its base ring. */
  hover?: number;
};

const SCREEN = '#0b1118';
const HIP_Y = 0.62;
const SHOULDER_Y = 1.12;
/** Height of the eyes (metres above the floor), for cameras and bubbles. */
export const ROBOT_EYES_Y = 1.42;

const Limb: React.FC<{a: V3; b: V3; c: string; w: number}> = ({a, b, c, w}) => {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const d = to.clone().sub(from);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={from.clone().add(to).multiplyScalar(0.5)} quaternion={q} scale={[w, d.length(), w]}>
      <cylinderGeometry args={[0.5, 0.5, 1, 10]} />
      <meshStandardMaterial color={c} roughness={0.5} metalness={0.2} flatShading />
    </mesh>
  );
};

/** Eyes and mouth drawn as small emissive blocks on the screen (z just in front of it). */
const Face: React.FC<{t: number; mood: RobotMood; talk: number; glow: string}> = ({t, mood, talk, glow}) => {
  const blink = (t % 3.7) > 3.58 ? 0.15 : 1;
  const z = -0.181;
  const c = mood === 'erreur' || mood === 'rouge' ? '#ff3b3b' : mood === 'dollar' ? '#ffd23f' : mood === 'coeur' ? '#ff5c9a' : glow;
  const eye = (x: number) => {
    if (mood === 'coeur') {
      return (
        <group key={x} position={[x, 0.04, z]}>
          <Block p={[-0.022, 0.012, 0]} s={[0.04, 0.04, 0.01]} r={[0, 0, Math.PI / 4]} c={c} e={c} ei={2} />
          <Block p={[0.022, 0.012, 0]} s={[0.04, 0.04, 0.01]} r={[0, 0, Math.PI / 4]} c={c} e={c} ei={2} />
          <Block p={[0, -0.014, 0]} s={[0.045, 0.045, 0.01]} r={[0, 0, Math.PI / 4]} c={c} e={c} ei={2} />
        </group>
      );
    }
    if (mood === 'erreur') {
      return (
        <group key={x} position={[x, 0.04, z]}>
          <Block p={[0, 0, 0]} s={[0.075, 0.016, 0.01]} r={[0, 0, Math.PI / 4]} c={c} e={c} ei={2} />
          <Block p={[0, 0, 0]} s={[0.075, 0.016, 0.01]} r={[0, 0, -Math.PI / 4]} c={c} e={c} ei={2} />
        </group>
      );
    }
    if (mood === 'dollar') {
      return (
        <group key={x} position={[x, 0.04, z]}>
          <Block p={[0, 0, 0]} s={[0.012, 0.085, 0.01]} c={c} e={c} ei={2} />
          {[0.022, 0, -0.022].map((y, i) => <Block key={y} p={[i === 1 ? 0 : (i ? 0.012 : -0.012), y, 0]} s={[0.045, 0.012, 0.01]} c={c} e={c} ei={2} />)}
        </group>
      );
    }
    // neutre / content / rouge: rounded eyes, squeezed into arcs when happy.
    const h = mood === 'content' ? 0.022 : 0.06 * blink;
    return <Block key={x} p={[x, 0.04 + (mood === 'content' ? 0.012 : 0), z]} s={[0.055, h, 0.01]} c={c} e={c} ei={2} />;
  };
  const open = talk > 0 ? 0.012 + 0.03 * Math.abs(Math.sin(t * 17)) * talk : 0.01;
  const mouthW = mood === 'content' || mood === 'coeur' ? 0.12 : 0.08;
  return (
    <>
      {eye(-0.075)}
      {eye(0.075)}
      <Block p={[0, -0.075, z]} s={[mouthW, open, 0.01]} c={c} e={c} ei={1.6} />
      <pointLight position={[0, 0, -0.35]} intensity={0.35} distance={1.4} decay={1.5} color={c} />
    </>
  );
};

/**
 * Friendly assistant robot: hovering body (no legs), screen face with expressions, two arms whose hands
 * follow targets. Metres, origin on the floor under its base, facing −z. About 1,55 m tall.
 */
export const Robot: React.FC<RobotProps> = ({
  t, mood = 'neutre', talk = 0, leftHand, rightHand, tilt = 0, turn = 0, shell = '#eef1f4', glow = '#4fd8ff', hover = 1,
}) => {
  const bob = 0.03 * Math.sin(t * 2.2) * hover;
  const lift = 0.08 * hover + bob;
  const joint = '#5b6672';
  const arm = (side: number, target?: V3) => {
    const shoulder: V3 = [side * 0.26, SHOULDER_Y + lift, 0];
    const hand: V3 = target ?? [side * 0.33, 0.68 + lift + 0.02 * Math.sin(t * 2 + side), -0.04];
    const elbow: V3 = [(shoulder[0] + hand[0]) / 2 + side * 0.06, (shoulder[1] + hand[1]) / 2 - 0.02, (shoulder[2] + hand[2]) / 2 + 0.05];
    return (
      <group key={side}>
        <Ball p={shoulder} rad={0.07} c={joint} />
        <Limb a={shoulder} b={elbow} c={shell} w={0.08} />
        <Ball p={elbow} rad={0.05} c={joint} />
        <Limb a={elbow} b={hand} c={shell} w={0.07} />
        <Ball p={hand} rad={0.065} c={joint} />
      </group>
    );
  };
  return (
    <group>
      {/* Hover base: a glowing ring on the floor. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.16, 0.24, 28]} />
        <meshBasicMaterial color={glow} transparent opacity={0.35 + 0.25 * hover} depthWrite={false} />
      </mesh>
      <group position={[0, lift, 0]}>
        {/* Thruster cone and body */}
        <mesh position={[0, 0.3, 0]}>
          <coneGeometry args={[0.2, 0.36, 16]} />
          <meshStandardMaterial color={shell} roughness={0.5} metalness={0.15} flatShading />
        </mesh>
        <Cyl p={[0, 0.13, 0]} rad={0.07} h={0.05} c={joint} e={glow} ei={0.6 * hover} />
        <Ball p={[0, HIP_Y + 0.2, 0]} rad={0.29} s={[1, 1.15, 0.85]} c={shell} detail={2} />
        {/* Voyant rond sur le ventre. */}
        <mesh position={[0, HIP_Y + 0.24, -0.245]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.02, 20]} />
          <meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={1.4} />
        </mesh>
        {/* Neck and head */}
        <Cyl p={[0, 1.2, 0]} rad={0.05} h={0.12} c={joint} />
      </group>
      {arm(-1, leftHand)}
      {arm(1, rightHand)}
      <group position={[0, ROBOT_EYES_Y - 0.03 + lift, 0]} rotation={[0, turn, tilt]}>
        <Block p={[0, 0, 0]} s={[0.46, 0.32, 0.34]} c={shell} />
        <Block p={[0, 0, -0.172]} s={[0.4, 0.26, 0.01]} c={SCREEN} />
        {[-1, 1].map((s) => <Cyl key={s} p={[s * 0.245, 0, 0]} rad={0.06} h={0.04} r={[0, 0, Math.PI / 2]} c={joint} />)}
        <Cyl p={[0, 0.22, 0]} rad={0.01} h={0.12} c={joint} />
        <Ball p={[0, 0.29, 0]} rad={0.03} c={glow} e={glow} ei={1.5} />
        <Face t={t} mood={mood} talk={talk} glow={glow} />
      </group>
    </group>
  );
};
