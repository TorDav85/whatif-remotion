import React from 'react';
import * as THREE from 'three';
import {Block} from '../../assets/kit';

/**
 * Plain interior box for indoor episodes: floor with boards or tiles, back wall (+z), two side walls,
 * ceiling, and an optional dark window on the back wall. Metres, origin on the floor at the room centre;
 * the open side faces −z (where the camera stands). Lights are left to the scene.
 */
export const Room: React.FC<{
  width?: number; depth?: number; height?: number;
  wall?: string; floor?: string; ceiling?: string;
  /** 'planches' (wood boards along x) or 'carrelage' (square tiles). */
  pattern?: 'planches' | 'carrelage';
  /** Window centred on the back wall at x, or none. `night`: dark blue glass with a few lit windows outside. */
  window?: {x: number; width?: number; night?: boolean};
  /** 0..1 how dark the room is (darkens wall and floor colours). */
  dim?: number;
}> = ({width = 7, depth = 6, height = 2.8, wall = '#e3ddd0', floor = '#a77b52', ceiling = '#f1eee8', pattern = 'planches', window, dim = 0}) => {
  const shade = (c: string) => new THREE.Color(c).lerp(new THREE.Color('#0d1018'), 0.75 * dim).getStyle();
  const w = shade(wall);
  const f = shade(floor);
  const line = new THREE.Color(f).multiplyScalar(0.8).getStyle();
  const back = depth / 2;
  const step = pattern === 'planches' ? 0.22 : 0.5;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color={f} roughness={0.85} />
      </mesh>
      {Array.from({length: Math.floor(depth / step)}, (_, i) => (
        <Block key={`z${i}`} p={[0, 0.002, -back + (i + 1) * step]} s={[width, 0.003, 0.012]} c={line} />
      ))}
      {pattern === 'carrelage' && Array.from({length: Math.floor(width / step)}, (_, i) => (
        <Block key={`x${i}`} p={[-width / 2 + (i + 1) * step, 0.002, 0]} s={[0.012, 0.003, depth]} c={line} />
      ))}
      <mesh position={[0, height / 2, back]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial color={w} roughness={0.95} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * width / 2, height / 2, 0]} rotation={[0, -s * Math.PI / 2, 0]}>
          <planeGeometry args={[depth, height]} />
          <meshStandardMaterial color={w} roughness={0.95} />
        </mesh>
      ))}
      <mesh position={[0, height, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color={shade(ceiling)} roughness={1} />
      </mesh>
      <Block p={[0, 0.05, back - 0.01]} s={[width, 0.1, 0.02]} c={shade('#f4f1ea')} />
      {window && (
        <group position={[window.x, 1.55, back - 0.02]}>
          <Block p={[0, 0, 0]} s={[(window.width ?? 1.4) + 0.12, 1.32, 0.04]} c={shade('#f4f1ea')} />
          <Block p={[0, 0, -0.01]} s={[window.width ?? 1.4, 1.2, 0.04]} c={window.night ? '#13213d' : '#bcd8ee'} e={window.night ? '#1d3463' : '#9cc6e8'} ei={0.6} />
          {window.night && [[-0.4, -0.3], [-0.15, 0.2], [0.3, -0.1], [0.45, 0.32], [0.05, -0.42]].map(([x, y]) => (
            <Block key={`${x}${y}`} p={[x * ((window.width ?? 1.4) / 1.4), y, -0.035]} s={[0.07, 0.09, 0.005]} c="#ffcf80" e="#ffcf80" ei={1.2} />
          ))}
          <Block p={[0, 0, -0.04]} s={[0.04, 1.2, 0.03]} c={shade('#f4f1ea')} />
        </group>
      )}
    </group>
  );
};
