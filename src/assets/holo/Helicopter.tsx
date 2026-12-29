/**
 * Hélicoptère léger biplace (classe H125 : rotor Ø 10,69 m, fuselage ≈ 9 m), dessiné en hologramme.
 * Mètres, avant vers −z, origine au contact des patins. Le rotor principal tourne autour de +y ;
 * les pales battent (flap) en cosinus de leur azimut, ce qui est le battement réel d'une pale en vol
 * translaté : c'est ce que montre la séquence « dissymétrie ».
 *
 * Silhouette : cabine arrondie (capsule), poutre de queue fine et distincte, dérive + plan fixe,
 * rotor de queue sur le côté gauche, patins et jambes.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {WireMesh} from '../../shared/holo/WireframeScene';
import type {V3} from '../../shared/holo/geometry';
import {useDispose} from '../../shared/holo/materials';

export const HELI = {
  /** Hauteur du moyeu principal au-dessus des patins. */
  hubY: 2.95,
  hubZ: -0.9,
  /** Rayon du rotor principal (Ø 10,69 m). */
  rotorRadius: 5.345,
  bladeChord: 0.34,
  /** Moyeu du rotor de queue (côté gauche) et son rayon. */
  tailHub: [-0.4, 1.95, 5.35] as V3,
  tailRotorRadius: 0.95,
  /** Contact des patins, écartement et longueur. */
  skidX: 0.95,
  skidZ: [-2.5, 1.3] as [number, number],
} as const;

/** Azimut de la pale `i` (0, 1, 2) à l'angle de rotor donné, sens anti-horaire vu de dessus. */
export const bladeAzimuth = (i: number, rotorAngle: number) => rotorAngle + (i * 2 * Math.PI) / 3;

/** Bout de pale `i` en coordonnées locales de l'appareil (pour les traînées et les étiquettes). */
export const bladeTip = (i: number, rotorAngle: number, flap = 0): V3 => {
  const a = bladeAzimuth(i, rotorAngle);
  const r = HELI.rotorRadius * Math.cos(flap);
  return [Math.cos(a) * r, HELI.hubY + Math.sin(flap) * HELI.rotorRadius, HELI.hubZ + Math.sin(a) * r];
};

const useHeliGeometries = () =>
  useDispose(
    useMemo(() => {
      const H = HELI;
      // Cabine : capsule couchée sur z (le nez est l'hémisphère −z), ventre à 0,68 m du sol.
      const cabin = new THREE.CapsuleGeometry(0.82, 1.5, 6, 16).rotateX(Math.PI / 2).translate(0, 1.5, -1.0);
      // Poutre de queue : cône allongé, distinct de la cabine, légèrement relevé.
      const boom = new THREE.CylinderGeometry(0.15, 0.3, 5.2, 12).rotateX(Math.PI / 2).translate(0, 1.55, 2.95);
      // Dérive verticale + plan fixe horizontal, à l'extrémité de la poutre.
      const fin = new THREE.BoxGeometry(0.1, 1.25, 0.55).translate(0, 1.95, 5.42);
      const stab = new THREE.BoxGeometry(1.9, 0.08, 0.42).translate(0, 1.62, 5.3);
      // Mât et moyeu du rotor principal.
      const mast = new THREE.CylinderGeometry(0.1, 0.12, 0.62, 10).translate(0, H.hubY - 0.28, H.hubZ);
      const hub = new THREE.CylinderGeometry(0.22, 0.22, 0.14, 12).translate(0, H.hubY, H.hubZ);
      // Une pale : du moyeu vers +x, fine.
      const blade = new THREE.BoxGeometry(H.rotorRadius - 0.22, 0.05, H.bladeChord).translate((H.rotorRadius + 0.22) / 2, 0, 0);
      // Patins et jambes.
      const skidLen = H.skidZ[1] - H.skidZ[0];
      const skid = new THREE.CylinderGeometry(0.07, 0.07, skidLen, 8).rotateX(Math.PI / 2).translate(0, 0.08, (H.skidZ[0] + H.skidZ[1]) / 2);
      const strut = new THREE.CylinderGeometry(0.05, 0.05, 1.05, 6).rotateX(0.3);
      // Rotor de queue : pale courte dans le plan y-z (l'axe du rotor est latéral).
      const tailBlade = new THREE.BoxGeometry(0.05, H.tailRotorRadius - 0.12, 0.2).translate(0, (H.tailRotorRadius + 0.12) / 2, 0);
      const tailHub = new THREE.CylinderGeometry(0.09, 0.09, 0.12, 8).rotateZ(Math.PI / 2).translate(H.tailHub[0], H.tailHub[1], H.tailHub[2]);
      // Contour du disque : rend visible l'inclinaison du plan du rotor.
      const disc = new THREE.RingGeometry(H.rotorRadius - 0.05, H.rotorRadius, 64);
      const all = [cabin, boom, fin, stab, mast, hub, blade, skid, strut, tailBlade, tailHub, disc];
      return {cabin, boom, fin, stab, mast, hub, blade, skid, strut, tailBlade, tailHub, disc, dispose: () => all.forEach((g) => g.dispose())};
    }, []),
  );

export const Helicopter: React.FC<{
  color: string;
  accent?: string;
  fill?: number;
  opacity?: number;
  position?: V3;
  /** Angle du rotor principal (radians). */
  rotorAngle?: number;
  /** Angle du rotor de queue (radians). */
  tailAngle?: number;
  /** Pas collectif visible : la pale tourne autour de son axe longitudinal. */
  bladePitch?: number;
  /** Battement de pale, en cosinus de l'azimut (radians) : 0 = pales rigides. */
  flapAmp?: number;
  /** Cône moyen (radians) : les pales montent quand la portance augmente. */
  coning?: number;
  /** Inclinaison du disque (radians), appliquée au groupe rotor entier. */
  discTiltX?: number;
  discTiltZ?: number;
  /** Opacité du contour du disque (0 pour le cacher). */
  discOpacity?: number;
  yaw?: number;
  pitch?: number;
  roll?: number;
}> = ({
  color, accent, fill = 0.1, opacity = 1, position, rotorAngle = 0, tailAngle = 0, bladePitch = 0, flapAmp = 0,
  coning = 0.04, discTiltX = 0, discTiltZ = 0, discOpacity = 0, yaw = 0, pitch = 0, roll = 0,
}) => {
  const g = useHeliGeometries();
  const a = accent ?? color;
  const H = HELI;
  return (
    <group position={position} rotation={[pitch, yaw, roll, 'YXZ']}>
      <WireMesh geometry={g.cabin} color={color} fill={fill * 1.3} opacity={opacity} threshold={32} />
      <WireMesh geometry={g.boom} color={color} fill={fill} opacity={opacity} threshold={28} />
      <WireMesh geometry={g.fin} color={a} fill={fill} opacity={opacity} />
      <WireMesh geometry={g.stab} color={a} fill={fill} opacity={opacity} />
      <WireMesh geometry={g.mast} color={a} fill={fill} opacity={opacity} />
      <WireMesh geometry={g.hub} color={a} fill={fill * 1.6} opacity={opacity} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <WireMesh geometry={g.skid} color={a} fill={fill} opacity={opacity} position={[side * H.skidX, 0, 0]} />
          <WireMesh geometry={g.strut} color={a} fill={fill} opacity={opacity} position={[side * H.skidX * 0.9, 0.5, -1.7]} rotation={[0, 0, side * 0.1]} />
          <WireMesh geometry={g.strut} color={a} fill={fill} opacity={opacity} position={[side * H.skidX * 0.9, 0.5, 0.35]} rotation={[0, 0, side * 0.1]} />
        </group>
      ))}
      {/* Rotor principal : le groupe porte l'inclinaison du disque, chaque pale son battement. */}
      <group position={[0, H.hubY, H.hubZ]} rotation={[discTiltX, 0, discTiltZ]}>
        {discOpacity > 0 && (
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <primitive object={g.disc} attach="geometry" />
            <meshBasicMaterial color={a} transparent opacity={0.18 * discOpacity} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        )}
        {[0, 1, 2].map((i) => {
          const azimuth = bladeAzimuth(i, rotorAngle);
          const flap = coning + flapAmp * Math.cos(azimuth);
          return (
            <group key={i} rotation={[0, -azimuth, 0]}>
              <group rotation={[bladePitch, 0, flap]}>
                <WireMesh geometry={g.blade} color={i === 0 ? a : color} fill={fill * 1.24} opacity={opacity} />
              </group>
            </group>
          );
        })}
      </group>
      {/* Rotor de queue : deux pales dans le plan y-z, autour de l'axe x. */}
      <group position={H.tailHub} rotation={[tailAngle, 0, 0]}>
        <WireMesh geometry={g.tailBlade} color={a} fill={fill * 1.2} opacity={opacity} />
        <WireMesh geometry={g.tailBlade} color={a} fill={fill * 1.2} opacity={opacity} rotation={[0, 0, Math.PI]} />
      </group>
      <WireMesh geometry={g.tailHub} color={a} fill={fill} opacity={opacity} />
    </group>
  );
};
