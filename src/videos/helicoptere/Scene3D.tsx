/**
 * « Comment vole un hélicoptère ? » — scène 3D, style hologramme.
 * Horloge narrative en constantes exportées : recopiée en tête de scripts/audio/helicoptere.py.
 *
 * Physique illustrée, valeurs sourcées dans narration.json : la pale est une aile (portance),
 * la vitesse linéaire croît du moyeu vers le bout (V = ω·r), le battement compense la dissymétrie,
 * le cyclique incline le disque, le rotor de queue annule le couple, l'autorotation entretient la
 * rotation sans moteur.
 */
import React from 'react';
import * as THREE from 'three';
import {sampleNum, smooth} from '../../core/animation';
import {shotAt, type Shot, type ShotView} from '../../shared/three/shots';
import {ElectronDots, HOLO_DEFAULT, PulseRings, PulseTube, Spark, VectorArrow, WireframeScene, type V3} from '../../shared/holo';
import {HELI, Helicopter, bladeTip} from '../../assets/holo/Helicopter';

export const DURATION = 45;
export const FPS = 30;
export const ROTOR = 5.9;
export const SPEED = 12.7;
export const DISSYM = 19.5;
export const CYCLIC = 26.3;
export const TORQUE = 33.1;
export const AUTOROT = 40.0;
export const QUESTION = 41.0;

export const THEME = HOLO_DEFAULT;

// ---- Grandeurs réelles affichées par le HUD (classe H125) -------------------------------------
export const MASS_T = 2.25;
/** Rotor Ø 10,69 m (fiche Airbus Helicopters). */
export const ROTOR_RADIUS = 10.69 / 2;
export const RPM = 394;
/** Vitesse du bout de pale : ω·r = (394/60)·2π·5,345 ≈ 220 m/s, soit Mach ≈ 0,65. */
export const TIP_SPEED = (RPM / 60) * 2 * Math.PI * ROTOR_RADIUS;
/** Vitesses linéaires à trois rayons, pour la séquence « le bout va vite, le moyeu non ». */
export const SPEED_MARKS: {r: number; v: number}[] = [ROTOR_RADIUS, ROTOR_RADIUS * 0.6, ROTOR_RADIUS * 0.25].map((r) => ({
  r,
  v: (RPM / 60) * 2 * Math.PI * r,
}));
/** Le dessin tourne moins vite qu'un vrai rotor (6,57 tr/s crénèlerait à 30 i/s) : la vitesse réelle est au HUD. */
export const VISUAL_REV_PER_S = 2.6;

const DEG = Math.PI / 180;

// ---- État de l'appareil, précalculé image par image (aucun aléatoire, tout est reproductible) ---
type HeliState = {
  pos: V3;
  pitch: number;
  yaw: number;
  roll: number;
  discTiltX: number;
  discTiltZ: number;
  flapAmp: number;
  coning: number;
  bladePitch: number;
  /** 1 = moteur en marche, 0 = autorotation. */
  engine: number;
  rotorAngle: number;
  tailAngle: number;
};

const Z_KEYS = [{t: 0, v: 0}, {t: DISSYM, v: 0}, {t: CYCLIC, v: -4}, {t: TORQUE, v: -11}, {t: DURATION, v: -15}];
const Y_KEYS = [{t: 0, v: 0}, {t: AUTOROT, v: 0}, {t: AUTOROT + 2.4, v: -1.4}, {t: DURATION, v: -3.4}];
const PITCH_KEYS = [{t: 0, v: 0}, {t: CYCLIC, v: 0}, {t: CYCLIC + 2.0, v: -5 * DEG}, {t: TORQUE, v: -4 * DEG}, {t: AUTOROT, v: 2.5 * DEG}, {t: DURATION, v: 1.5 * DEG}];
const YAW_KEYS = [{t: 0, v: 0}, {t: ROTOR, v: -3 * DEG}, {t: TORQUE, v: 6 * DEG}, {t: TORQUE + 1.6, v: 0}, {t: DURATION, v: -2 * DEG}];
const TILT_KEYS = [
  {t: 0, v: 0}, {t: CYCLIC, v: 0}, {t: CYCLIC + 2.2, v: -0.34}, {t: TORQUE + 1.2, v: -0.28},
  {t: AUTOROT, v: -0.07}, {t: AUTOROT + 2.2, v: -0.02}, {t: DURATION, v: 0},
];
const FLAP_KEYS = [{t: 0, v: 0.004}, {t: ROTOR, v: 0.01}, {t: SPEED, v: 0.05}, {t: DISSYM, v: 0.105}, {t: CYCLIC, v: 0.08}, {t: TORQUE, v: 0.03}, {t: AUTOROT, v: 0.012}, {t: DURATION, v: 0}];
const CONING_KEYS = [{t: 0, v: 0.055}, {t: SPEED, v: 0.03}, {t: TORQUE, v: 0.04}, {t: DURATION, v: 0.03}];
const RATE_KEYS = [{t: 0, v: VISUAL_REV_PER_S}, {t: AUTOROT, v: VISUAL_REV_PER_S}, {t: AUTOROT + 2.4, v: 1.5}, {t: DURATION, v: 1.35}];

/** Tours par seconde du rotor (image ralentie), éventuellement variable en autorotation. */
export const rotorRateAt = (t: number) => sampleNum(RATE_KEYS, t, 'v');
/** Inclinaison du disque (radians), négative = vers l'avant (−z). */
export const discTiltAt = (t: number) => sampleNum(TILT_KEYS, t, 'v');
/** Direction de la poussée pour un disque incliné de (tiltX, tiltZ) : normale au plan du rotor. */
export const thrustDir = (tiltX: number, tiltZ: number): V3 => {
  const cx = Math.cos(tiltX);
  return [-Math.sin(tiltZ), Math.cos(tiltZ) * cx, Math.cos(tiltZ) * Math.sin(tiltX)];
};

/** Angle du rotor accumulé (table par image : l'angle ne saute pas quand la vitesse change). */
const ANGLE_TABLE: number[] = (() => {
  const out: number[] = [];
  let angle = 0;
  const dt = 1 / FPS;
  for (let f = 0; f <= DURATION * FPS + 1; f++) {
    out.push(angle);
    angle += rotorRateAt(f / FPS) * 2 * Math.PI * dt;
  }
  return out;
})();

export const rotorAngleAt = (t: number) => ANGLE_TABLE[Math.min(ANGLE_TABLE.length - 1, Math.max(0, Math.round(t * FPS)))];

export const heliAt = (t: number): HeliState => {
  const tilt = sampleNum(TILT_KEYS, t, 'v');
  const engine = 1 - smooth(AUTOROT - 0.05, AUTOROT + 0.25, t);
  return {
    pos: [0, sampleNum(Y_KEYS, t, 'v'), sampleNum(Z_KEYS, t, 'v')],
    pitch: sampleNum(PITCH_KEYS, t, 'v'),
    yaw: sampleNum(YAW_KEYS, t, 'v'),
    roll: 0,
    discTiltX: tilt,
    discTiltZ: 0,
    flapAmp: sampleNum(FLAP_KEYS, t, 'v'),
    coning: sampleNum(CONING_KEYS, t, 'v'),
    bladePitch: 0.02 + 0.03 * smooth(ROTOR, SPEED, t),
    engine,
    rotorAngle: rotorAngleAt(t),
    tailAngle: rotorAngleAt(t) * 5,
  };
};

/** Point du monde pour un point local de l'appareil. */
const worldPoint = (s: HeliState, local: V3): THREE.Vector3 => {
  const p = new THREE.Vector3(...local).applyEuler(new THREE.Euler(s.pitch, s.yaw, s.roll, 'YXZ'));
  return p.add(new THREE.Vector3(...s.pos));
};

// ---- Traces au sol et flux d'air (constantes de module : les tubes ne sont pas reconstruits) ---
const arc = (radius: number, y: number, from: number, to: number, n = 26): V3[] =>
  Array.from({length: n + 1}, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [Math.cos(a) * radius, y, Math.sin(a) * radius] as V3;
  });

/** Trois arcs de même ouverture (25°) à trois rayons : l'impulsion met d'autant moins de temps qu'on s'éloigne. */
export const SPEED_ARCS: V3[][] = [0, 1, 2].map((i) => arc(SPEED_MARKS[i].r, 0, 0, 0.44));
/** Colonnes de flux descendant sous le rotor (du disque vers le sol). */
const DOWNWASH: V3[][] = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
  const a = (k / 8) * Math.PI * 2;
  const r = 2.1 + 1.5 * (k % 3);
  const x = Math.cos(a) * r;
  const z = Math.sin(a) * r;
  return Array.from({length: 9}, (_, i) => [x, HELI.hubY - 0.35 - (i / 8) * (HELI.hubY - 0.1), z] as V3);
});
/** Flux ascendant à travers le disque en autorotation (sol → dessous du rotor). */
const UPFLOW: V3[][] = [0, 1, 2, 3, 4, 5].map((k) => {
  const a = (k / 6) * Math.PI * 2 + 0.4;
  const r = 1.4 + 1.1 * (k % 2);
  const x = Math.cos(a) * r;
  const z = Math.sin(a) * r;
  return Array.from({length: 9}, (_, i) => [x, 0.2 + (i / 8) * (HELI.hubY - 0.25), z] as V3);
});

// ---- Caméra -----------------------------------------------------------------------------------
const v = (p: V3) => new THREE.Vector3(...p);
const HUB: V3 = [0, HELI.hubY, HELI.hubZ];
const TAIL: V3 = [HELI.tailHub[0], HELI.tailHub[1], HELI.tailHub[2]];
const offsetTo = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Vue relative à l'appareil : `offset` et `look` sont exprimés depuis `anchor` (local). */
const rel = (t: number, offset: V3, look: V3 = [0, 1.4, -0.4], anchor: V3 = [0, 1.4, -0.4], fov = 44): ShotView => {
  const s = heliAt(t);
  const c = worldPoint(s, anchor);
  return {pos: c.clone().add(v(offset)), target: c.clone().add(v(offsetTo(look, anchor))), fov};
};
const orbit = (r: number, a: number, h: number): V3 => [r * Math.sin(a), h, r * Math.cos(a)];
const lerpV = (a: ShotView, b: ShotView, k: number): ShotView => ({pos: a.pos.clone().lerp(b.pos, k), target: a.target.clone().lerp(b.target, k), fov: a.fov + (b.fov - a.fov) * k});
const SHAKE = (t: number, amp: number): V3 => [amp * Math.sin(t * 33.1), amp * 0.6 * Math.sin(t * 41.7 + 1), amp * 0.4 * Math.sin(t * 27.9 + 2)];

// Format 9:16 : le champ horizontal vaut ~0,45 × la distance (fov vertical 44°). Le disque fait
// 10,7 m : il faut ≈ 29 m de recul pour le contenir, et ≈ 26 m pour l'appareil entier en 3/4.
export const SHOTS: Shot[] = [
  // 1. Présentation : l'appareil en vol stationnaire, entier.
  {from: 0, view: (t, k) => rel(t, orbit(34 - 3 * k, -2.1 + 0.35 * k, 9 - 2 * k), [0, 1.5, -0.4], [0, 1.4, -0.4], 44)},
  {from: 2.4, view: (t, k) => rel(t, [-22 + 2 * k, 4, 19 - 2 * k], [0, 1.2, 0.2], [0, 1.3, -0.3], 42)},
  // 2. Le rotor : pales qui battent l'air vers le bas.
  {from: ROTOR, view: (t, k) => rel(t, orbit(22 - 1.5 * k, 0.7 + 0.2 * k, 6.5), HUB, HUB, 40)},
  {from: 9.2, view: (t, k) => rel(t, [-20, 3 + 0.6 * k, 20], HUB, HUB, 42)},
  // 3. Le long de la pale : vite au bout, lent au centre (vue de dessus).
  {from: SPEED, view: (_t, k) => ({pos: v([9 * Math.sin(k * 0.2), HELI.hubY + 29, HELI.hubZ + 3 - 3 * k]), target: v([0, HELI.hubY, HELI.hubZ]), fov: 44})},
  {from: 16.4, view: (_t, k) => ({pos: v([4, HELI.hubY + 24 - 2 * k, HELI.hubZ + 11]), target: v([0, HELI.hubY, HELI.hubZ]), fov: 46})},
  // 4. Dissymétrie : la pale qui avance monte, celle qui recule descend.
  {from: DISSYM, view: (t, k) => rel(t, [-11, 3.5 + 0.8 * k, 26], HUB, HUB, 42)},
  {from: 22.6, view: (t, k) => rel(t, [24, 3.6, -8 + 2 * k], HUB, HUB, 44)},
  // 5. Cyclique : le disque s'incline, l'appareil part vers l'avant.
  {from: CYCLIC, view: (t, k) => rel(t, [-26 + 3 * k, 6, 11], [0, 1.6, -2], [0, 1.4, -0.4], 44)},
  {from: 29.6, view: (t, k) => rel(t, [14 - 2 * k, 8, 26], [0, 1.5, -4], [0, 1.4, -0.4], 46)},
  // 6. Rotor de queue : anti-couple (plan rapproché sur la queue).
  {from: TORQUE, view: (t, k) => rel(t, orbit(16.5 - 1.2 * k, 2.4 + 0.3 * k, 2.2), TAIL, TAIL, 40)},
  {from: 36.2, view: (t, k) => rel(t, [-12, 3.2, -11 + 3 * k], [0, 1.5, 3.2], [0, 1.5, 0.5], 46)},
  // 7. Autorotation : moteur coupé, le rotor tourne encore, l'appareil descend.
  {from: AUTOROT, view: (t, k) => {
    const r = rel(t, [-19 + 4 * k, 6.5, 23], [0, 1.6, -1], [0, 1.4, -0.4], 46);
    r.pos.add(v(SHAKE(t, 0.4 * (1 - smooth(AUTOROT, AUTOROT + 1.4, t)))));
    return r;
  }},
  {from: QUESTION, view: (t, k) => lerpV(rel(t, [10, 14, 30], [0, 1.4, -1], [0, 1.4, -0.4], 46), rel(t, [20, 40, 60], [0, 0, -8], [0, 1.4, -0.4], 50), k)},
];

export const viewAt = (t: number): ShotView => shotAt(SHOTS, t, DURATION);
export const hubOrigin = (t: number) => worldPoint(heliAt(t), HUB);
/** Bout de pale dans le monde (l'appareil est supposé à plat pendant les séquences concernées). */
export const tipWorld = (t: number, blade: number, flap = 0) => worldPoint(heliAt(t), bladeTip(blade, heliAt(t).rotorAngle, flap));

// ---- Scène ------------------------------------------------------------------------------------
export const Scene3D: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  const th = THEME;
  const s = heliAt(t);
  const view = viewAt(t);
  const fade = smooth(0, 0.9, t) * (1 - smooth(DURATION - 1.2, DURATION - 0.2, t));
  const hub = worldPoint(s, HUB);
  const exhaust = worldPoint(s, [0.5, 1.05, 3.4]);
  const gridOpacity = fade * (1 - 0.65 * smooth(AUTOROT + 0.2, AUTOROT + 1.6, t));
  const downwash = fade * s.engine * smooth(ROTOR - 0.4, ROTOR + 0.6, t) * (1 - smooth(TORQUE + 1.5, AUTOROT, t));
  const upflow = fade * (1 - s.engine) * smooth(AUTOROT + 0.2, AUTOROT + 1.2, t);
  const speedPhase = t >= SPEED - 0.2 && t < DISSYM + 0.2;
  const dissymPhase = t >= DISSYM - 0.2 && t < CYCLIC;
  const thrust = thrustDir(s.discTiltX, s.discTiltZ);
  const thrustLen = 4.2 * (1 - 0.35 * smooth(AUTOROT, AUTOROT + 1.5, t));
  const tipWarn = t >= DISSYM && t < CYCLIC;
  return (
    <WireframeScene view={view} theme={th} grid={{center: [s.pos[0], s.pos[2]], step: 4, size: 90, near: 20, far: 95, opacity: gridOpacity, y: 0}}>
      <group position={s.pos} rotation={[s.pitch, s.yaw, s.roll, 'YXZ']}>
        <Helicopter color={th.primary} accent={th.secondary} fill={0.1}
          opacity={fade} rotorAngle={s.rotorAngle} tailAngle={s.tailAngle} bladePitch={s.bladePitch}
          flapAmp={s.flapAmp} coning={s.coning} discTiltX={s.discTiltX} discTiltZ={s.discTiltZ}
          discOpacity={smooth(CYCLIC - 0.6, CYCLIC, t)} />

        {/* Traces du bout de pale : le bout parcourt un grand cercle à 220 m/s. */}
        <group position={HUB} rotation={[s.discTiltX, 0, s.discTiltZ]}>
          {[0, 1, 2].map((i) => {
            const a = bladeAzimuthLocal(i, s.rotorAngle);
            const r = ROTOR_RADIUS * Math.cos(s.coning);
            return <Spark key={i} position={[Math.cos(a) * r, Math.sin(s.coning) * ROTOR_RADIUS, Math.sin(a) * r]}
              color={tipWarn ? th.warn : th.secondary} size={4.5} intensity={0.5 * fade} />;
          })}
        </group>

        {/* Trois arcs de vitesse (vue de dessus) : même angle, vitesses linéaires différentes. */}
        {speedPhase && (
          <group position={HUB}>
            {SPEED_ARCS.map((pts, i) => (
              <PulseTube key={i} points={pts} t={t} color={i === 0 ? th.secondary : th.primary} radius={0.06 + 0.02 * (2 - i)}
                count={2} speed={0.55 * (1 - 0.28 * i)} base={0.14 * fade} width={0.34} halo={3} intensity={fade} />
            ))}
          </group>
        )}

        {/* Flux d'air : vers le bas sous le rotor, vers le haut en autorotation. */}
        {DOWNWASH.map((pts, i) => (
          <ElectronDots key={`d${i}`} points={pts} t={t} color={th.primary} count={7} speed={2.4} seed={50 + i} size={1.4}
            spread={1.2} opacity={downwash * 0.75} />
        ))}
        {UPFLOW.map((pts, i) => (
          <ElectronDots key={`u${i}`} points={pts} t={t} color={th.secondary} count={7} speed={1.5} seed={70 + i} size={1.5}
            spread={0.9} opacity={upflow * 0.8} />
        ))}

        {/* Rotor de queue : la poussée latérale qui annule le couple. */}
        {t >= TORQUE - 0.3 && t < AUTOROT + 0.6 && (
          <VectorArrow from={[TAIL[0], TAIL[1], TAIL[2] + 0.15]} dir={[1, 0, 0]} length={3 * smooth(TORQUE, TORQUE + 0.8, t)} color={th.secondary} radius={0.11} head={0.8} opacity={fade} />
        )}
      </group>

      {/* Poussée du rotor : la flèche suit l'inclinaison du disque (cyclique). */}
      <VectorArrow from={[hub.x, hub.y + 0.25, hub.z]} dir={thrust} length={thrustLen} color={t >= SPEED - 0.2 && t < DISSYM ? th.secondary : th.primary}
        radius={0.16} head={1.3} opacity={fade * smooth(ROTOR - 0.6, ROTOR + 0.2, t)} />
      {/* Poids, à la cellule. */}
      {t < SPEED && (
        <VectorArrow from={[hub.x, hub.y - 1.3, hub.z]} dir={[0, -1, 0]} length={4.2 * smooth(1.6, 2.6, t)}
          color={th.danger} radius={0.16} head={1.3} opacity={fade} />
      )}
      {/* Dissymétrie : portance plus forte côté pale avançante, plus faible côté reculante. */}
      {dissymPhase && (
        <>
          <VectorArrow from={[hub.x + 3.6, hub.y - 0.2, hub.z]} dir={[0, 1, 0]} length={3.4 * smooth(DISSYM, DISSYM + 0.7, t)} color={th.secondary} radius={0.12} head={1.1} opacity={fade} />
          <VectorArrow from={[hub.x - 3.6, hub.y - 0.2, hub.z]} dir={[0, 1, 0]} length={1.5 * smooth(DISSYM, DISSYM + 0.7, t)} color={th.warn} radius={0.12} head={1.1} opacity={fade} />
        </>
      )}
      {/* Autorotation : l'appareil descend, l'air monte à travers le disque. */}
      {t >= AUTOROT && (
        <VectorArrow from={[hub.x, hub.y - 2.2, hub.z]} dir={[0, -1, 0]} length={3.6 * smooth(AUTOROT, AUTOROT + 0.8, t)} color={th.warn} radius={0.14} head={1.1} opacity={fade} />
      )}
      {/* Balayage radar du début. */}
      {[0.25, 2.0, 3.7].map((st) => (
        <PulseRings key={st} t={t} start={st} origin={[0, 0.02, 0]} color={th.primary} speed={40} spacing={16} count={3} life={3} radius={200} intensity={0.8 * fade} />
      ))}
      {/* Étincelles du moteur, coupées en autorotation. */}
      {s.engine > 0.5 && (
        <Spark position={[exhaust.x, exhaust.y, exhaust.z]} color={th.warn}
          size={3 + Math.sin(frame * 1.9)} intensity={0.55 * fade * s.engine} />
      )}
    </WireframeScene>
  );
};

/** Azimut local d'une pale (utilisé pour poser les étincelles de bout de pale). */
function bladeAzimuthLocal(i: number, rotorAngle: number) {
  return rotorAngle + (i * 2 * Math.PI) / 3;
}




