/**
 * Storm cloud drawn as a hologram: a flat cluster of faceted blobs (≈ 140 m wide, 45 m tall at scale 1),
 * with an inner glow for lightning. Metres, origin at the centre of the cluster.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Spark} from '../../shared/holo/CurrentFlow';
import {WireMesh} from '../../shared/holo/WireframeScene';
import type {V3} from '../../shared/holo/geometry';
import {useDispose} from '../../shared/holo/materials';

/** [x, y, z, radius] of each blob. */
const BLOBS: [number, number, number, number][] = [
  [0, 0, 0, 26], [-30, -4, 6, 20], [30, -3, -4, 22], [-52, -8, -2, 14], [54, -7, 4, 15], [-14, 14, -2, 20],
  [16, 16, 2, 19], [0, -10, -18, 16], [4, -9, 20, 16], [-34, 8, -8, 14], [36, 9, 8, 13],
];
const GLOWS: V3[] = [[-6, -6, -8], [-30, -4, 4], [24, -2, -2]];

export const StormCloud: React.FC<{
  color: string; position?: V3; scale?: number; opacity?: number; fill?: number;
  /** Lightning inside the cloud, 0..1. */
  glow?: number; glowColor?: string;
}> = ({color, position, scale = 1, opacity = 0.5, fill = 0.05, glow = 0, glowColor}) => {
  const blob = useDispose(useMemo(() => new THREE.IcosahedronGeometry(1, 1), []));
  return (
    <group position={position} scale={scale}>
      {BLOBS.map(([x, y, z, r], i) => (
        <WireMesh key={i} geometry={blob} color={color} opacity={opacity} fill={fill} threshold={1}
          position={[x, y, z]} scale={[r * 1.3, r * 0.7, r]} />
      ))}
      {glow > 0 && GLOWS.map((p, i) => (
        <Spark key={i} position={p} color={glowColor ?? color} size={70 - 14 * i} intensity={glow * (1 - 0.25 * i)} />
      ))}
    </group>
  );
};
