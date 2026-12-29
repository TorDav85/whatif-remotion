/** HUD, accroche, sous-titres et question finale de Helicoptere (un seul type d'habillage à la fois). */
import React from 'react';
import {smooth} from '../../core/animation';
import {SAFE} from '../../shared/ui/PlatformSafeArea';
import {layerAlpha, type OverlayPlan} from '../../shared/ui/OverlayPolicy';
import {projectToScreen} from '../../shared/three/projection';
import type {Captions} from '../../shared/captions/CaptionTrack';
import {
  Gauge, HudFrame, Readout, Reticle, ScanLines, Subtitles, VersusPanel, countUp, frNumber, neonShadow, typed, type V3,
} from '../../shared/holo';
import {HELI} from '../../assets/holo/Helicopter';
import {
  AUTOROT, CYCLIC, DISSYM, MASS_T, QUESTION, ROTOR, RPM, SPEED, SPEED_MARKS, THEME, TIP_SPEED, TORQUE,
  discTiltAt, viewAt,
} from './Scene3D';
import captionsData from './captions.json';

const captions = captionsData as Captions;
const W = 1080;
const H = 1920;
const th = THEME;
const HUB: V3 = [0, HELI.hubY, HELI.hubZ];

export const PLAN: OverlayPlan = [[0, 'story'], [ROTOR, 'science'], [SPEED, 'science'], [DISSYM, 'climax'], [CYCLIC, 'story'], [TORQUE, 'science'], [AUTOROT, 'end']];
/** Question finale (part de CTA : 3,6 s sur 45 s, ≈ 8 % de la durée). */
export const CTAS: {from: number; to: number}[] = [{from: QUESTION + 0.4, to: 45}];
const HOOK = [0, 5.6] as const;
const KEYWORDS = /^(pales?|rotor|portance|aile|air|moteur|autorotation|vitesse|disque)/i;
/** Poids en kilonewtons : 2,25 t × 9,81. */
const WEIGHT_KN = (MASS_T * 1000 * 9.81) / 1000;
/** Battement maximal en degrés, pour le panneau de dissymétrie. */
const FLAP_DEG = 6;

const win = (t: number, a: number, b: number, f = 0.25) => smooth(a - f, a, t) * (1 - smooth(b, b + f, t));
const project = (t: number, p: V3) => {
  const view = viewAt(t);
  return projectToScreen({pos: view.pos, target: view.target, fov: view.fov}, p, W, H);
};

const Hook: React.FC<{t: number}> = ({t}) => {
  const a = win(t, HOOK[0] + 0.15, HOOK[1]);
  if (a <= 0) return null;
  const tons = countUp(t, 0.2, 1.7, 0, MASS_T);
  return (
    <div style={{position: 'absolute', top: SAFE.top + 70, left: SAFE.left, right: SAFE.right, textAlign: 'center', fontFamily: th.font, opacity: a}}>
      <div style={{fontSize: 150, fontWeight: 800, color: th.text, textShadow: neonShadow(th.primary, 1.6), letterSpacing: -2}}>
        {frNumber(tons, 2)}&nbsp;t
      </div>
      <div style={{fontSize: 58, fontWeight: 700, color: th.primary, textShadow: neonShadow(th.primary), opacity: smooth(1.4, 1.8, t), letterSpacing: 4}}>SUSPENDUES</div>
      <div style={{marginTop: 26, fontSize: 50, fontWeight: 700, color: th.secondary, textShadow: neonShadow(th.secondary), opacity: smooth(2.7, 3.1, t)}}>
        {typed('À UN TOIT QUI TOURNE ?', t, 2.7, 17)}
      </div>
    </div>
  );
};

/** Poussée du rotor contre le poids (introduction + rotor). */
const ForcesHud: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  const hub = project(t, [HUB[0], HUB[1] + 0.4, HUB[2]]);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: alpha}}>
      {hub.visible && <Reticle x={hub.x} y={hub.y} t={t} size={220} appear={win(t, ROTOR + 0.2, SPEED - 0.2)} labelSide="right" label="ROTOR PRINCIPAL" value={`Ø ${frNumber(10.69, 2)} m · ${RPM} tr/min`} />}
      <Readout label="POIDS ↓" value={`${frNumber(WEIGHT_KN, 1)} kN`} color={th.danger} size={56} opacity={win(t, 2.4, SPEED - 0.1)}
        style={{left: SAFE.left + 30, top: SAFE.top + 640}} />
      <Readout label="POUSSÉE ↑" value={`${frNumber(WEIGHT_KN, 1)} kN`} color={th.secondary} size={56} opacity={win(t, ROTOR + 1.0, SPEED - 0.1)}
        style={{right: SAFE.right + 30, top: SAFE.top + 760}} />
      <Readout label="PALES" value="3" size={42} opacity={win(t, ROTOR + 0.4, SPEED - 0.1)} style={{left: SAFE.left + 30, top: SAFE.top + 40}} />
    </div>
  );
};

/** Le long de la pale : la vitesse linéaire croît avec le rayon (V = ω·r). */
const SpeedHud: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  // Colonne fixe à droite : à la projection, les trois étiquettes se superposaient au centre.
  const labels = ['BOUT DE PALE', '60 % DU RAYON', '25 % DU RAYON'];
  const colors = [th.secondary, th.primary, th.warn];
  return (
    <div style={{position: 'absolute', inset: 0, opacity: alpha}}>
      <Readout label="ROTOR" value={`${RPM} tr/min`} size={44} style={{left: SAFE.left + 30, top: SAFE.top + 120}} opacity={smooth(SPEED + 0.2, SPEED + 0.7, t)} />
      {SPEED_MARKS.map((mark, i) => (
        <Readout key={i} label={labels[i]} value={`${frNumber(mark.v)} m/s`} color={colors[i]} size={54} align="right"
          style={{right: SAFE.right + 20, top: SAFE.top + 430 + 190 * i}}
          opacity={smooth(SPEED + 0.3 + 0.45 * i, SPEED + 0.9 + 0.45 * i, t)} />
      ))}
      <div style={{
        position: 'absolute', left: SAFE.left + 30, right: SAFE.right + 30, bottom: SAFE.bottom + 40, textAlign: 'center',
        fontFamily: th.font, fontSize: 30, letterSpacing: 4, color: th.text, opacity: 0.75 * smooth(16.6, 17.2, t),
      }}>MÊME VITESSE ANGULAIRE · {frNumber(TIP_SPEED)} m/s AU BOUT</div>
    </div>
  );
};

/** Dissymétrie : la pale avançante porte plus, la pale reculante moins ; elles battent. */
const DissymHud: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  const flap = FLAP_DEG * smooth(DISSYM + 0.3, DISSYM + 1.2, t);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: alpha}}>
      <VersusPanel style={{left: (W - 860) / 2, top: SAFE.top + 30}} width={860}
        a={{label: 'PALE QUI AVANCE', value: 'PORTE +'}}
        b={{label: 'PALE QUI RECULE', value: 'PORTE −', color: th.warn}}
        delta={{label: 'BATTEMENT', value: `± ${frNumber(flap)}°`, color: th.secondary}} />
      <Gauge value={smooth(DISSYM, DISSYM + 1.6, t)} color={th.secondary} width={860} segments={18}
        style={{left: (W - 860) / 2, top: SAFE.top + 330}} />
      <div style={{
        position: 'absolute', left: SAFE.left + 30, right: SAFE.right + 30, top: SAFE.top + 430, textAlign: 'center',
        fontFamily: th.font, fontSize: 28, letterSpacing: 3, color: th.warn, opacity: 0.85 * smooth(DISSYM + 1.4, DISSYM + 2.0, t),
      }}>SANS BATTEMENT : L'APPAREIL BASCULERAIT</div>
    </div>
  );
};

/** Cyclique : incliner le disque incline la poussée. */
const CyclicHud: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  const tilt = Math.abs(discTiltAt(t));
  const deg = (tilt * 180) / Math.PI;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: alpha}}>
      <Readout label="INCLINAISON DU DISQUE" value={`${frNumber(deg)}°`} size={56} color={deg > 3 ? th.secondary : th.primary}
        style={{left: SAFE.left + 30, top: SAFE.top + 40}} opacity={smooth(CYCLIC + 0.2, CYCLIC + 0.8, t)} />
      <Gauge value={tilt / (20 * Math.PI / 180)} color={th.secondary} width={520} segments={20}
        style={{left: SAFE.left + 30, top: SAFE.top + 190}} opacity={smooth(CYCLIC + 0.4, CYCLIC + 1.0, t)} />
      <Readout label="LA POUSSÉE BASCULE" value="→ AVANT" size={50} color={th.secondary} align="right"
        style={{right: SAFE.right + 30, top: SAFE.top + 120}} opacity={smooth(CYCLIC + 2.2, CYCLIC + 2.8, t)} />
      <div style={{
        position: 'absolute', left: SAFE.left + 30, right: SAFE.right + 30, top: SAFE.top + 330, textAlign: 'center',
        fontFamily: th.font, fontSize: 30, letterSpacing: 5, color: th.primary, opacity: 0.8 * smooth(CYCLIC + 3.2, CYCLIC + 3.8, t),
      }}>{typed('> MANCHE CYCLIQUE', t, CYCLIC + 3.2, 20)}</div>
    </div>
  );
};

/** Anti-couple : le rotor de queue pousse latéralement. */
const TorqueHud: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: alpha}}>
      <VersusPanel style={{left: (W - 880) / 2, top: SAFE.top + 30}} width={880}
        a={{label: 'LE ROTOR TOURNE', value: '↻'}}
        b={{label: 'LE FUSELAGE RÉAGIT', value: '↺', color: th.warn}}
        delta={{label: 'ROTOR DE QUEUE', value: 'ANTI-COUPLE', color: th.secondary}} />
      <Readout label="POUSSÉE LATÉRALE" value="→" size={64} color={th.warn} align="right"
        style={{right: SAFE.right + 40, top: SAFE.top + 300}} opacity={smooth(TORQUE + 1.0, TORQUE + 1.6, t)} />
      <div style={{
        position: 'absolute', left: SAFE.left + 30, right: SAFE.right + 30, top: SAFE.top + 420, textAlign: 'center',
        fontFamily: th.font, fontSize: 28, letterSpacing: 3, color: th.text, opacity: 0.8 * smooth(TORQUE + 2.0, TORQUE + 2.6, t),
      }}>SANS LUI, L'APPAREIL TOURNERAIT SUR LUI-MÊME</div>
    </div>
  );
};

/** Autorotation : le rotor n'est plus entraîné par le moteur. */
const AutorotHud: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  const row = (on: number, big: string, note: string, c: string) => (
    <div style={{opacity: on, marginTop: 20}}>
      <div style={{fontSize: 54, fontWeight: 800, color: c, textShadow: neonShadow(c, 1.1), whiteSpace: 'nowrap'}}>{big}</div>
      <div style={{fontSize: 25, letterSpacing: 3, color: c, opacity: 0.85}}>{note}</div>
    </div>
  );
  return (
    <div style={{
      position: 'absolute', top: SAFE.top + 20, left: SAFE.left + 30, right: SAFE.right + 10, fontFamily: th.font, opacity: alpha,
      padding: '24px 34px', border: `2px solid ${th.primary}66`, background: 'rgba(0,18,28,0.55)',
    }}>
      <div style={{fontSize: 34, letterSpacing: 8, color: th.primary, textShadow: neonShadow(th.primary, 0.6)}}>{typed('> MOTEUR COUPÉ', t, AUTOROT + 0.1, 18)}</div>
      {row(smooth(AUTOROT + 0.9, AUTOROT + 1.4, t), 'AUTOROTATION', "L'AIR QUI MONTE FAIT TOURNER LE ROTOR", th.secondary)}
      {row(smooth(AUTOROT + 2.4, AUTOROT + 2.9, t), '≈ 1 500 tr/min', 'TENUS SANS AUCUNE PUISSANCE MOTEUR', th.warn)}
    </div>
  );
};

const Question: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  return (
    <div style={{
      position: 'absolute', top: 740, left: SAFE.left + 20, right: SAFE.right + 20, textAlign: 'center', fontFamily: th.font,
      opacity: alpha, transform: `scale(${0.94 + 0.06 * alpha})`,
    }}>
      <div style={{fontSize: 30, letterSpacing: 8, color: th.primary, marginBottom: 18}}>{typed('> QUESTION', t, QUESTION + 0.4, 20)}</div>
      <div style={{
        display: 'inline-block', padding: '26px 34px', background: 'rgba(0,8,14,0.72)', border: `2px solid ${th.secondary}55`,
        borderRadius: 4, fontSize: 62, fontWeight: 800, lineHeight: 1.16, color: th.text, textShadow: neonShadow(th.secondary, 1.2),
      }}>
        Et si la panne arrivait au décollage&nbsp;?
      </div>
    </div>
  );
};

export const TextOverlay: React.FC<{t: number; frame: number}> = ({t}) => {
  const hud = layerAlpha(PLAN, t, 'hud');
  const diagram = layerAlpha(PLAN, t, 'diagram');
  const cta = layerAlpha(PLAN, t, 'cta');
  const caps = layerAlpha(PLAN, t, 'captions') * (1 - win(t, HOOK[0], HOOK[1] - 0.1, 0.1));
  const danger = t >= DISSYM && t < CYCLIC;
  const status = t < ROTOR ? 'HOLO-SCAN · HÉLICOPTÈRE 2,25 t'
    : t < SPEED ? 'ROTOR · 3 PALES · Ø 10,69 m'
    : t < DISSYM ? 'VITESSE EN BOUT DE PALE · 221 m/s'
    : t < CYCLIC ? 'ALERTE · DISSYMÉTRIE DE PORTANCE'
    : t < TORQUE ? 'CYCLIQUE · DISQUE INCLINÉ'
    : t < AUTOROT ? 'ANTI-COUPLE · ROTOR DE QUEUE'
    : 'MOTEUR COUPÉ · AUTOROTATION';
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <ScanLines t={t} opacity={0.9} color={th.primary} />
      <HudFrame theme={th} t={t} status={status} color={danger ? th.danger : th.primary} opacity={1 - smooth(AUTOROT + 3.4, 45, t)}
        box={{left: SAFE.left - 20, top: SAFE.top - 80, right: SAFE.right - 30, bottom: SAFE.bottom - 60}} />
      <Hook t={t} />
      <ForcesHud t={t} alpha={hud * (t < SPEED ? 1 : 0)} />
      <SpeedHud t={t} alpha={diagram * (t >= SPEED && t < DISSYM ? 1 : 0)} />
      <DissymHud t={t} alpha={hud * (t >= DISSYM && t < CYCLIC ? 1 : 0)} />
      <CyclicHud t={t} alpha={diagram * (t >= CYCLIC && t < TORQUE ? 1 : 0)} />
      <TorqueHud t={t} alpha={hud * (t >= TORQUE && t < AUTOROT ? 1 : 0)} />
      <AutorotHud t={t} alpha={diagram * (t >= AUTOROT ? 1 : 0)} />
      <Question t={t} alpha={cta} />
      <Subtitles captions={captions} t={t} theme={th} keywords={KEYWORDS} opacity={caps} />
    </div>
  );
};





