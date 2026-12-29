import React from 'react';
import * as T from 'three';
import {Marc} from '../../shared/characters/Marc';
import {CharacterBlock as Brick, CharacterHead} from '../../shared/characters/CharacterParts';
import {Block, Ball, Cyl, seeded} from '../../assets/kit';
import {smooth} from '../../core/animation';
import {forward, heat, marcYaw, press, spin, burst, onPlate, walkOut, START} from './clock';
import {Shadow} from './Machine';
type V = [number, number, number];

function Keys({t}: {t: number}) {
  const spark = burst(t);
  const rand = seeded(Math.floor(t * 22));
  return (
    <group position={[0.13, 1.14, -0.192]}>
      <mesh>
        <torusGeometry args={[0.054, 0.008, 8, 32]} />
        <meshStandardMaterial color="#dce8fa" metalness={0.24} />
      </mesh>
      {[-1, 1].map((s, i) => {
        const c = i ? '#ffa72f' : '#a0d4ed';
        return (
          <group key={i} position={[s * 0.026, -0.058, -0.014 * i]} rotation={[0, 0, s * 0.44 + 0.19 * Math.sin(t * 7)]}>
            <mesh>
              <torusGeometry args={[0.029, 0.011, 7, 9]} />
              <meshStandardMaterial color={c} />
            </mesh>
            <Block p={[0, -0.085, 0]} s={[0.023, 0.124, 0.014]} c={c} />
            {[0, 1, 2].map((n) => (
              <Block key={n} p={[0.015, -0.09 - n * 0.024, 0]} s={[n === 1 ? 0.025 : 0.043, 0.014, 0.014]} c={c} />
            ))}
          </group>
        );
      })}
      {spark > 0.01 && (
        <>
          {Array.from({length: 10}, (_, i) => {
            const angle = i * 2.4 + t,
              r = (0.13 + rand() * 0.21) * spark;
            const path = Array.from(
              {length: 6},
              (_, j) =>
                new T.Vector3(
                  ((Math.cos(angle) * j) / 5 + (rand() - 0.5) * 0.19) * r,
                  -0.15 + ((Math.sin(angle) * j) / 5 + (rand() - 0.5) * 0.23) * r,
                  -0.03 - j * 0.023,
                ),
            );
            return (
              <mesh key={i}>
                <tubeGeometry args={[new T.CatmullRomCurve3(path), 12, 0.0035, 4, false]} />
                <meshBasicMaterial color={i % 2 ? '#b0faff' : '#ffffff'} toneMapped={false} />
              </mesh>
            );
          })}
          <pointLight position={[0, -0.16, -0.26]} color="#44beff" intensity={0.07 + 0.1 * rand()} distance={0.78} />
        </>
      )}
    </group>
  );
}

export function Actor({t}: {t: number}) {
  const k = walkOut(t),
    push = forward(t);
  const hot = heat(t),
    angle = marcYaw(t);
  const y = onPlate * (1 - smooth(39.1, 39.77, t));
  const x = -0.42 * k,
    z = push * 1.04 + 1.79 * k;
  const wave = Math.sin(t * 12);
  const skin = new T.Color('#efbd96').lerp(new T.Color('#ff5945'), hot * 0.9).getStyle();
  const arm = (s: number): V => {
    if (t < START) return [s * 0.38, 1.14 + 0.15 * Math.sin(t * 2), -0.23];
    if (t < 21.25) return [s * 0.67, 1.45 + 0.19 * Math.cos(t * 3) * s, -0.09];
    if (t < 26) return s === -1 ? [-0.32 + 0.094 * wave, 1.81, -0.31] : [0.42, 1.18, -0.14];
    if (t < 33.7) return s === 1 ? [0.43, 1.49 + 0.15 * wave, -0.14] : [-0.42, 1.86, -0.24];
    if (t < 38.8) return [s * 0.31, 1.42 + 0.18 * push, -0.56 * (1 - smooth(36, 36.69, t)) - 0.06];
    return [s * 0.36, 1.01 + (s === -1 ? 0.33 : 0) * smooth(41.8, 43.2, t), -0.07 - 0.38 * smooth(41.8, 43.2, t)];
  };
  return (
    <>
      <Shadow x={x} y={k > 0.17 ? 0.006 : 0.418} z={z} size={0.53} />
      <group position={[x, y, z]} rotation={[0, angle, 0.036 * Math.sin(spin(t) * 2) * (1 - push)]} scale={0.89}>
        <Marc
          t={t}
          skin={skin}
          smile={t > 42.9 && t < 45.2 ? 1.4 : t > 38.55 ? 0.67 : 0}
          cold={t > 39 ? 0.12 : 0.56 + 0.4 * hot}
          leftHand={arm(-1)}
          rightHand={arm(1)}
          walk={Math.sin(Math.PI * k) + Math.sin(Math.PI * push)}
        />
        <group position={[0, 0, 0.159 * (1 - smooth(26, 27.18, t))]}>
          <Keys t={t} />
        </group>
        {hot > 0.01 &&
          Array.from({length: 10}, (_, i) => {
            const f = (t * 1.29 + i * 0.37) % 1;
            return (
              <Ball
                key={i}
                p={[(i % 2 ? 1 : -1) * (0.114 + 0.084 * f), 1.955 - f * 0.42, -0.179 - 0.042 * f]}
                rad={0.022 * hot * Math.sin(f * Math.PI)}
                s={[0.72, 1.63, 0.8]}
                c="#62e9ff"
                detail={1}
              />
            );
          })}
      </group>
    </>
  );
}

function Mug() {
  return (
    <group>
      <Cyl p={[0, 0, 0]} rad={0.119} h={0.234} c="#ee5027" seg={40} />
      <Cyl p={[0, 0.118, 0]} rad={0.119} h={0.014} c="#fff4cc" seg={40} />
      <Cyl p={[0, 0.126, 0]} rad={0.103} h={0.003} c="#442019" seg={40} />
      <mesh position={[0.129, 0.018, 0]}>
        <torusGeometry args={[0.071, 0.018, 8, 24]} />
        <meshStandardMaterial color="#f35d29" />
      </mesh>
      {[-1, 1].map((s) => (
        <Brick key={s} p={[0.016 * s, 0, -0.12]} s={[0.043, 0.076, 0.01]} r={[0, 0, -s * 0.69]} c="#fff4cf" />
      ))}
    </group>
  );
}

function Arm({a, b, c}: {a: V; b: V; c: string}) {
  const d = new T.Vector3(...b).sub(new T.Vector3(...a));
  return (
    <mesh
      position={new T.Vector3(...a).addScaledVector(d, 0.5)}
      quaternion={new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())}
    >
      <boxGeometry args={[0.133, d.length() + 0.03, 0.133]} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}

export function Julien({t}: {t: number}) {
  const reveal = smooth(38.5, 41.4, t),
    p = press(t);
  const cloth = '#2964ae',
    skin = '#c98763';
  const intro = 1 - smooth(2, 3.8, t);
  const x = 2.36 - 1.42 * reveal - 0.63 * intro,
    z = 2.13 + 0.56 * reveal;
  const hold: V = [0.283, 1.03 + 0.25 * reveal, -0.31];
  const finger: V = [-0.39, 0.965, (-0.24 - 0.244 * p) * (1 - reveal)];
  return (
    <>
      <Shadow x={x} y={0.008} z={z} size={0.48} />
      <group position={[x, 0, z]} rotation={[0, 2.64 * reveal + 1.48 * intro, 0]}>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.128, 0.47, 0]} rotation={[s * 0.34 * Math.sin(16 * reveal) * Math.sin(Math.PI * reveal), 0, 0]}>
            <Brick p={[0, 0, 0]} s={[0.199, 0.89, 0.23]} c="#1c2a42" />
            <Brick p={[0, -0.395, -0.045]} s={[0.205, 0.14, 0.322]} c="#82432e" />
          </group>
        ))}
        <Brick p={[0, 1.231, 0]} s={[0.516, 0.651, 0.3]} c={cloth} />
        <Brick p={[0, 1.559, 0]} s={[0.165, 0.2, 0.17]} c={skin} />
        <group position={[0, 1.772, 0]} rotation={[-0.41 * smooth(44.6, 45.55, t), -0.39 * reveal, 0]}>
          <CharacterHead skin={skin} hair="#2c1f23" worried={reveal} smile={1 - reveal} blink={Math.pow(Math.cos(t * 1.4), 100)} />
        </group>
        {[finger, hold].map((hand, i) => {
          const s = i ? 1 : -1;
          const elbow: V = [0.36 * s, 1.195, hand[2] * 0.49];
          return (
            <group key={i}>
              <Arm a={[s * 0.26, 1.47, 0]} b={elbow} c={cloth} />
              <Arm a={elbow} b={hand} c={skin} />
              <Ball p={hand} rad={0.078} c={skin} detail={1} />
            </group>
          );
        })}
        <group position={[hold[0] - 0.173, hold[1], hold[2] - 0.033]}>
          <Mug />
        </group>
      </group>
    </>
  );
}
