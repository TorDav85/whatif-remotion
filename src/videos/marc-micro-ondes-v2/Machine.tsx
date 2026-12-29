import React, {useMemo, useLayoutEffect} from 'react';
import {staticFile} from 'remotion';
import {useLoader} from '@react-three/fiber';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as T from 'three';
import {Cyl} from '../../assets/kit';
import {door, press, power, seconds, spin, heat, STOP} from './clock';

function Panel({t}: {t: number}) {
  const display = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    return texture;
  }, []);
  const push = press(t);
  useLayoutEffect(() => {
    const ctx = display.image.getContext('2d')!;
    ctx.fillStyle = '#061525';
    ctx.fillRect(0, 0, 512, 256);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = t >= STOP ? '#ff7850' : '#70ffcc';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 22;
    ctx.font = 'bold 146px Consolas';
    ctx.fillText(t >= STOP ? 'STOP' : '00:' + String(seconds(t)).padStart(2, '0'), 256, 136);
    display.needsUpdate = true;
  }, [display, t]);
  return (
    <group position={[1.96, 0, 1.46]}>
      <mesh position={[0, 2.36, 0]}>
        <planeGeometry args={[0.637, 0.33]} />
        <meshBasicMaterial map={display} toneMapped={false} />
      </mesh>
      <group position={[0, 0.965, 0.102 - push * 0.043]}>
        <Cyl p={[0, 0, 0]} rad={0.196} h={0.107} seg={44} r={[Math.PI / 2, 0, 0]} c="#ec3825" e="#ff3715" ei={0.14 + 0.7 * push} />
        <mesh position={[-0.012, 0, 0.056]} rotation={[Math.PI / 2, 0, Math.PI / 6]}>
          <cylinderGeometry args={[0.097, 0.097, 0.005, 3]} />
          <meshBasicMaterial color="#fff4d1" />
        </mesh>
      </group>
    </group>
  );
}

export function Shadow({x = 0, y, z, size}: {x?: number; y: number; z: number; size: number}) {
  return (
    <group position={[x, y, z]} scale={[size, 1, size * 0.64]}>
      {[1, 0.8, 0.6, 0.44, 0.28].map((r) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[r, 40]} />
          <meshBasicMaterial transparent opacity={0.103} color="#18172d" depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

export function Machine({t}: {t: number}) {
  const gltf = useLoader(GLTFLoader, staticFile('marc-micro-ondes-v2/micro-ondes.glb'));
  const model = useMemo(() => gltf.scene.clone(true), [gltf]);
  const open = door(t),
    on = power(t);
  const hinge = model.getObjectByName('Charniere')!;
  useLayoutEffect(() => {
    hinge.rotation.y = -1.87 * open;
  }, [hinge, open]);
  return (
    <>
      <primitive object={model} />
      <Panel t={t} />
      <group position={[-1.53, 0, 1.444]} rotation={[0, -1.87 * open, 0]}>
        <mesh position={[1.53, 1.56, 0.075]}>
          <planeGeometry args={[2.575, 2.27]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            side={T.DoubleSide}
            vertexShader="varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
            fragmentShader={`varying vec2 v;void main(){
          float r=length(fract(v*vec2(80.,70.))-.5);
          float lines=smoothstep(.35,.47,r);
          float streak=smoothstep(.38,.41,v.x-.64*v.y)*(1.-smoothstep(.53,.56,v.x-.64*v.y));
          gl_FragColor=vec4(mix(vec3(.065,.14,.21),vec3(.86,.95,1.),streak),.054+.11*lines+.072*streak);
        }`}
          />
        </mesh>
      </group>
      <group position={[0, 0.37, 0]} rotation={[0, spin(t), 0]}>
        <Cyl p={[0, 0, 0]} rad={1.135} h={0.071} seg={72} c="#86afb5" />
        <Cyl p={[0, 0.038, 0]} rad={1.075} h={0.009} seg={72} c="#bbdedb" />
        {[0.76, 0.97, 1.08].map((r) => (
          <mesh key={r} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.041, 0]}>
            <torusGeometry args={[r, 0.009, 6, 80]} />
            <meshStandardMaterial color="#e3fbf9" />
          </mesh>
        ))}
        {[0, 1, 2].map((n) => (
          <group key={n} rotation={[0, n * 2.094, 0]}>
            <Cyl p={[0.852, 0.046, 0]} rad={0.065} h={0.008} c="#e87639" />
          </group>
        ))}
      </group>
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} position={[x, 2.735, 0]}>
          <boxGeometry args={[0.112, 0.022, 1.87]} />
          <meshBasicMaterial color={on ? '#fff5b0' : '#bdfaff'} />
        </mesh>
      ))}
      <pointLight
        position={[-0.45, 2.55, 0.59]}
        intensity={on ? 2.45 : 1.55}
        distance={3.8}
        decay={1.35}
        color={on ? '#ffb054' : '#b5eaff'}
      />
      <pointLight position={[0.75, 1.28, -0.85]} color={heat(t) > 0.15 ? '#ff5e20' : '#42ddff'} intensity={1.35 + heat(t)} distance={3.6} />
      <Shadow y={0.005} x={0.35} z={1.06} size={2.56} />
    </>
  );
}
