import React, {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import * as T from 'three';
import {smooth} from '../../core/animation';
import {shotAt, type Shot} from '../../shared/three/shots';
import {Actor, Julien} from './Cast';
import {Machine} from './Machine';
import {marcYaw} from './clock';
import {seeded} from '../../assets/kit';
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const view = (pos: T.Vector3, target: T.Vector3, fov: number) => ({pos, target, fov});
const orbit = (t: number, d: number, h: number, y: number, fov: number, x = 0) => {
  const rotate = (p: T.Vector3) => p.applyAxisAngle(v(0, 1, 0), marcYaw(t));
  return view(rotate(v(x + 0.09 * Math.sin(t * 1.7), h, -d)), rotate(v(x, y, 0)), fov);
};
const shots: Shot[] = [
  {from: 0, view: (t, k) => view(v(-0.58 + k * 1.24, 2.15 - 0.45 * k, 10.65 - 1.46 * k), v(0.28 + 0.11 * k, 1.49, 0.57), 54)},
  {from: 2.27, view: (t, k) => view(v(-0.24 + k * 0.44, 2.14, 3.54 - 0.37 * k), v(0, 1.95, 0), 31)},
  {from: 3.88, view: (t, k) => view(v(1.22 + k * 0.27, 2.38, 3.37 - 0.27 * k), v(1.96, 2.29, 1.43), 34)},
  {from: 5.76, view: (t, k) => view(v(1.32 + 0.25 * k, 1.26, 2.65 - 0.15 * k), v(1.96, 1.1, 1.53), 47)},
  {from: 7.7, view: (t, k) => view(v(-0.75 + 1.6 * k, 2.675, 1.24), v(0, 1.1, 0), 75)},
  {from: 10.08, view: (t, k) => orbit(t, 1.17 - 0.09 * k, 1.83, 1.83, 66)},
  {from: 11.87, view: (t, k) => view(v(-1.22 + 2.42 * k, 1.77 + 0.76 * k, 1.29), v(0, 1.49, -0.13), 78)},
  {from: 15.12, view: (t, k) => orbit(t, 1.11 - 0.72 * k, 2.06, 2.048, 54)},
  {from: 16.45, view: (t, k) => view(v(15 + 0.55 * Math.sin(t), 1.48 + 0.2 * k, 3.58 - 0.88 * k), v(15, 1.5, 0), 50)},
  {from: 21.24, view: (t, k) => orbit(t, 1.26 - 0.2 * k, 2.13, 1.873, 60)},
  {from: 26, view: (t, k) => orbit(t, 1.22 - 0.38 * k, 2.12 - 0.51 * k, 1.88 - 0.53 * k, 64, 0.1 * k)},
  {from: 28.46, view: (t, k) => orbit(t, 0.686 - 0.041 * k, 1.43, 1.35, 57, 0.117)},
  {from: 31.96, view: (t, k) => orbit(t, 1.21, 1.55 + 0.24 * k, 1.69, 68)},
  {from: 33.64, view: (t, k) => view(v(0.74 - 0.55 * k, 1.96, 4.27 + k), v(0, 1.67, 0.76), 45)},
  {from: 36.42, view: (t, k) => view(v(0.64 + 0.82 * k, 1.94, 8.6 - 0.81 * k), v(0.26, 1.46, 1.51), 56)},
  {from: 40.67, view: (t, k) => view(v(0.12 + 0.18 * k, 1.63, 6.74 - 0.23 * k), v(0.29, 1.4, 2.66), 54)},
  {from: 43, view: (t, k) => view(v(0.692, 1.75, 4.31 - 0.16 * k), v(-0.43, 1.59, 2.84), 42)},
  {
    from: 44.56,
    view: (t, k) => view(v(0.57 - 0.35 * k, 1.92 - 0.24 * k, 5.08 - 1.25 * k), v(0.817 - 0.138 * k, 1.52 - 0.238 * k, 2.94), 41 - 3 * k),
  },
];
function Camera({t}: {t: number}) {
  const cam = useThree((s) => s.camera) as T.PerspectiveCamera;
  useLayoutEffect(() => {
    const {pos, target, fov} = shotAt(shots, t, 48);
    cam.position.copy(pos);
    cam.near = 0.018;
    cam.far = 56;
    cam.fov = fov;
    cam.up.set(0, 1, 0);
    cam.lookAt(target);
    if (t > 7.7 && t < 15.1) cam.rotateZ(0.055 * Math.sin(t * 2.52));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }, [cam, t]);
  return null;
}

function Waves({t}: {t: number}) {
  const fade = smooth(11.9, 12.42, t) * (1 - smooth(15, 15.46, t));
  if (fade < 0.005) return null;
  return (
    <group>
      {[-1, 0, 1].map((s, i) => {
        const points = Array.from({length: 115}, (_, n) => {
          const p = n / 114;
          return v(1.35 - 2.7 * p, 1.53 + s * 0.52 + 0.145 * Math.sin(21 * p - t * 8 + i), Math.sin(4 * p + i + t) * 0.62);
        });
        const line = new T.CatmullRomCurve3(points);
        return (
          <group key={i}>
            {[0.014, 0.042].map((r, index) => (
              <mesh key={r}>
                <tubeGeometry args={[line, 112, r, 5, false]} />
                <meshBasicMaterial
                  color={index ? '#0cdeff' : '#bcffff'}
                  transparent
                  opacity={fade * (index ? 0.27 : 0.94)}
                  depthWrite={false}
                  blending={T.AdditiveBlending}
                />
              </mesh>
            ))}
            <mesh position={line.getPoint((1 - Math.cos(t * 4 + i)) * 0.5)}>
              <sphereGeometry args={[0.054, 10, 8]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

const rng = seeded(2450);
const drops = Array.from({length: 36}, (_, i) => ({
  x: i === 0 ? 0 : (rng() - 0.5) * 4.7,
  y: i === 0 ? 0 : (rng() - 0.5) * 5.8,
  z: i === 0 ? 0 : -0.7 - 2 * rng(),
  size: i === 0 ? 1.27 : 0.42 + 0.38 * rng(),
}));
function Water({t}: {t: number}) {
  const hot = smooth(18.45, 20.86, t);
  return (
    <group position={[15, 1.5, 0]}>
      <pointLight position={[-1, 1, 1.45]} color="#43ccff" intensity={3.55} />
      <pointLight position={[0.8, -1.2, 1.1]} color="#ff6d28" intensity={hot * 4.15} />
      <pointLight position={[0, 0, -1.28]} color="#ff8748" intensity={1.4 + hot * 3.4} />
      {drops.map(({x, y, z, size}, i) => {
        const amp = (i ? 0.033 : 0.009) + hot * 0.048;
        return (
          <group
            key={i}
            position={[x + amp * Math.sin(i + 23 * t), y + amp * Math.cos(21 * t + i), z]}
            scale={size}
            rotation={[0.35 * Math.cos(t * 4 + i), 0.29 * Math.sin(t + i), Math.sin((t - 16.4) * 6 + i) * 0.93]}
          >
            <mesh>
              <icosahedronGeometry args={[0.238, 3]} />
              <meshStandardMaterial color="#ff3925" roughness={0.24} emissive="#cf210b" emissiveIntensity={0.29 + hot * 0.5} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.24, 0.186, 0]}>
                <icosahedronGeometry args={[0.158, 3]} />
                <meshStandardMaterial color="#f4fcff" roughness={0.21} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

export function Scene3D({t}: {t: number}) {
  const water = t >= 16.45 && t < 21.24;
  return (
    <>
      <Camera t={t} />
      <color attach="background" args={[water ? '#031d37' : '#ffcf92']} />
      <hemisphereLight args={['#fff6ee', '#d6c6d9', 1.53]} />
      <directionalLight color="#ffebce" intensity={2.25} position={[-3, 5, 4]} />
      <directionalLight color="#89d6ff" intensity={1.41} position={[3, 2, -4]} />
      <group visible={!water}>
        <Machine t={t} />
        <Actor t={t} />
        <Julien t={t} />
        <Waves t={t} />
      </group>
      {water && <Water t={t} />}
    </>
  );
}
