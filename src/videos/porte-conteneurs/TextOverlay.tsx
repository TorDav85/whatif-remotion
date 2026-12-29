/** HUD, hook, subtitles and closing question of PorteConteneurs (one kind of overlay at a time). */
import React from 'react';
import {smooth} from '../../core/animation';
import {SAFE} from '../../shared/ui/PlatformSafeArea';
import {layerAlpha, type OverlayPlan} from '../../shared/ui/OverlayPolicy';
import {projectToScreen} from '../../shared/three/projection';
import type {Captions} from '../../shared/captions/CaptionTrack';
import {Gauge, HudFrame, Readout, Reticle, ScanLines, Subtitles, VersusPanel, countUp, frNumber, neonShadow, typed, type V3} from '../../shared/holo';
import {SHIP} from '../../assets/holo/ContainerShip';
import {
  AIR, BACK, BREACH, CUBE_POS, END, HOLE_POINT, LEAK, LINE, LOAD, OVER, PLIMSOLL_Z, PUSH, SINK, STEEL, THEME, TOUCH,
  containersAt, draftAt, shipPoint, viewAt,
} from './Scene3D';
import captionsData from './captions.json';

const captions = captionsData as Captions;
const W = 1080;
const H = 1920;
const th = THEME;

export const PLAN: OverlayPlan = [[0, 'story'], [STEEL, 'science'], [LOAD, 'story'], [LEAK, 'climax'], [END, 'end']];
/** Closing question (editorial report: CTA share and CTA during the voice). */
export const CTAS: {from: number; to: number}[] = [{from: 41.0, to: 45}];
const HOOK = [0, 4.8] as const;
const KEYWORDS = /^(tonnes?|acier|dense|eau|pousse|poids|creuse|air|centimètre|ligne|charge|interdit|coule|béton)/i;

const win = (t: number, a: number, b: number, f = 0.25) => smooth(a - f, a, t) * (1 - smooth(b, b + f, t));
const project = (t: number, p: V3) => {
  const v = viewAt(t);
  return projectToScreen({pos: v.pos, target: v.target, fov: v.fov}, p, W, H);
};

const Hook: React.FC<{t: number}> = ({t}) => {
  const a = win(t, HOOK[0] + 0.15, HOOK[1]);
  if (a <= 0) return null;
  const tons = countUp(t, 0.2, 1.6, 0, 200000);
  return (
    <div style={{position: 'absolute', top: SAFE.top + 70, left: SAFE.left, right: SAFE.right, textAlign: 'center', fontFamily: th.font, opacity: a}}>
      <div style={{fontSize: 136, fontWeight: 800, color: th.text, textShadow: neonShadow(th.primary, 1.6), letterSpacing: -2}}>
        {frNumber(Math.round(tons / 1000) * 1000)}&nbsp;t
      </div>
      <div style={{fontSize: 62, fontWeight: 700, color: th.warn, textShadow: neonShadow(th.warn), opacity: smooth(1.2, 1.6, t), letterSpacing: 4}}>À BORD.</div>
      <div style={{marginTop: 26, fontSize: 56, fontWeight: 700, color: th.secondary, textShadow: neonShadow(th.secondary), opacity: smooth(2.6, 3.0, t)}}>
        {typed('…ET IL FLOTTE.', t, 2.6, 20)}
      </div>
    </div>
  );
};

/** Steel vs water, and the falling block. */
const SteelPanel: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  const cube = project(t, CUBE_POS(t));
  return (
    <div style={{position: 'absolute', inset: 0, opacity: alpha}}>
      <VersusPanel style={{left: (W - 860) / 2, top: SAFE.top + 30}} width={860} opacity={smooth(STEEL + 0.3, STEEL + 0.8, t)}
        a={{label: 'ACIER', value: '7 850 kg/m³', color: th.danger}}
        b={{label: 'EAU DE MER', value: '1 025 kg/m³', color: '#1e90ff'}}
        delta={{label: 'RAPPORT ≈', value: '× 7,7', color: th.danger}} />
      {cube.visible && (
        <Reticle x={cube.x} y={cube.y} size={130} t={t} color={th.danger} appear={win(t, STEEL + 1.2, PUSH - 0.3)} label="BLOC D'ACIER PLEIN" labelSide="left" />
      )}
    </div>
  );
};

/** Archimedes: weight vs buoyancy labels next to the arrows. */
const PushPanel: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  const weight = project(t, shipPoint(t, [0, 0, -100]));
  const up = project(t, shipPoint(t, [0, -10, -100]));
  return (
    <div style={{position: 'absolute', inset: 0, opacity: alpha}}>
      <div style={{
        position: 'absolute', top: SAFE.top + 20, left: SAFE.left + 30, right: SAFE.right + 10, fontFamily: th.font,
        padding: '22px 30px', border: `2px solid ${th.primary}66`, background: 'rgba(0,18,28,0.55)',
      }}>
        <div style={{fontSize: 32, letterSpacing: 8, color: th.primary}}>{typed('> ARCHIMÈDE', t, PUSH + 0.2, 18)}</div>
        <div style={{marginTop: 14, fontSize: 46, fontWeight: 800, color: th.secondary, textShadow: neonShadow(th.secondary), opacity: smooth(PUSH + 0.8, PUSH + 1.3, t)}}>
          POUSSÉE = POIDS DE<br />L'EAU DÉPLACÉE
        </div>
      </div>
      {weight.visible && t > PUSH + 1.8 && (
        <div style={{position: 'absolute', left: weight.x + 70, top: weight.y - 220, fontFamily: th.font, fontSize: 34, fontWeight: 700, color: th.danger, textShadow: neonShadow(th.danger)}}>
          ↓ POIDS
        </div>
      )}
      {up.visible && t > PUSH + 4.2 && (
        <div style={{position: 'absolute', left: up.x + 70, top: up.y + 40, fontFamily: th.font, fontSize: 34, fontWeight: 700, color: th.secondary, textShadow: neonShadow(th.secondary)}}>
          ↑ POUSSÉE
        </div>
      )}
    </div>
  );
};

/** Hollow hull: average density below water. */
const AirPanel: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: alpha}}>
      <Readout label="COQUE" value="ACIER + AIR" color={th.primary} size={56} opacity={smooth(AIR + 0.3, AIR + 0.8, t)} style={{left: SAFE.left + 30, top: SAFE.top + 40}} />
      <Gauge label="EAU DE MER · 1 025 kg/m³" value={0.8} color="#1e90ff" width={520} opacity={smooth(AIR + 2.6, AIR + 3.1, t)} style={{left: SAFE.left + 30, top: SAFE.top + 200}} />
      <Gauge label="NAVIRE · DENSITÉ MOYENNE" value={0.8 * smooth(AIR + 3.2, AIR + 4.2, t) * 0.62} color={th.secondary} width={520}
        opacity={smooth(AIR + 3.0, AIR + 3.5, t)} style={{left: SAFE.left + 30, top: SAFE.top + 310}} />
    </div>
  );
};

/** Loading: containers and draught. */
const LoadHud: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  const a = win(t, LOAD + 0.3, LINE - 0.1);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: alpha * a}}>
      <Readout label="CONTENEURS" value={frNumber(containersAt(t))} color={th.warn} size={60} style={{left: SAFE.left + 30, top: SAFE.top + 40}} />
      <Readout label="TIRANT D'EAU" value={`${frNumber(draftAt(t), 1)} m`} color={th.secondary} size={60} style={{left: SAFE.left + 30, top: SAFE.top + 200}} />
      <Readout label="+ 200 t" value="≈ + 1 cm" color={th.primary} size={44} opacity={smooth(LOAD + 3.4, LOAD + 3.9, t)} style={{left: SAFE.left + 30, top: SAFE.top + 360}} />
    </div>
  );
};

/** Load line: reticle on the mark, then the overload alert. */
const LineHud: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  const a = win(t, LINE + 0.3, LEAK - 0.1);
  if (a <= 0) return null;
  const mark = project(t, shipPoint(t, [SHIP.beam / 2, SHIP.loadLine, PLIMSOLL_Z]));
  const alert = win(t, OVER - 0.2, BACK, 0.05);
  const blink = frame % 8 < 5;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: a}}>
      {mark.visible && <Reticle x={mark.x} y={mark.y} size={170} t={t} color={th.warn} appear={smooth(LINE + 0.6, LINE + 1.1, t)} label="LIGNE DE CHARGE · OMI 1966" labelSide="below" />}
      <Readout label="TIRANT D'EAU" value={`${frNumber(draftAt(t), 1)} m`} color={t > TOUCH ? th.warn : th.secondary} size={56} style={{left: SAFE.left + 30, top: SAFE.top + 40}} />
      {alert > 0 && (
        <div style={{
          position: 'absolute', top: SAFE.top + 200, left: SAFE.left + 20, right: SAFE.right + 20, textAlign: 'center',
          fontFamily: th.font, fontWeight: 800, fontSize: 70, color: th.danger, opacity: alert * (blink ? 1 : 0.35),
          textShadow: neonShadow(th.danger, 1.6), border: `4px solid ${th.danger}`, padding: '10px 0', background: 'rgba(30,0,6,0.88)',
        }}>⚠ SURCHARGE</div>
      )}
    </div>
  );
};

/** Leak: breach marker and alert. */
const LeakHud: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  const a = win(t, BREACH, END - 0.1, 0.1);
  if (a <= 0) return null;
  const hole = project(t, shipPoint(t, HOLE_POINT));
  const blink = frame % 8 < 5;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: a}}>
      <div style={{
        position: 'absolute', top: SAFE.top + 40, left: SAFE.left + 20, right: SAFE.right + 20, textAlign: 'center',
        fontFamily: th.font, fontWeight: 800, fontSize: 70, color: th.danger, opacity: blink ? 1 : 0.35,
        textShadow: neonShadow(th.danger, 1.6), border: `4px solid ${th.danger}`, padding: '10px 0', background: 'rgba(40,0,8,0.45)',
      }}>⚠ VOIE D'EAU</div>
      {hole.visible && t < SINK[0] + 1 && <Reticle x={hole.x} y={hole.y} size={120} t={t} color={th.danger} appear={smooth(BREACH, BREACH + 0.4, t)} label="BRÈCHE" labelSide="left" />}
    </div>
  );
};

const Question: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  return (
    <div style={{
      position: 'absolute', top: 700, left: SAFE.left + 20, right: SAFE.right + 20, textAlign: 'center', fontFamily: th.font,
      opacity: alpha, transform: `scale(${0.94 + 0.06 * alpha})`,
    }}>
      <div style={{fontSize: 30, letterSpacing: 8, color: th.primary, marginBottom: 18}}>{typed('> QUESTION', t, END, 20)}</div>
      <div style={{fontSize: 74, fontWeight: 800, lineHeight: 1.15, color: th.text, textShadow: neonShadow(th.secondary, 1.2)}}>
        Et un bateau en béton, il flotterait&nbsp;?
      </div>
    </div>
  );
};

export const TextOverlay: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  const hud = layerAlpha(PLAN, t, 'hud');
  const diagram = layerAlpha(PLAN, t, 'diagram');
  const cta = layerAlpha(PLAN, t, 'cta');
  const caps = layerAlpha(PLAN, t, 'captions') * (1 - win(t, HOOK[0], HOOK[1] - 0.1, 0.1));
  const alarm = (t >= OVER - 0.2 && t < BACK) || (t >= BREACH && t < END);
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <ScanLines t={t} opacity={0.9} color={th.primary} />
      <HudFrame theme={th} t={t} status={alarm ? 'ALERTE · FLOTTABILITÉ' : 'HOLO-SCAN · PORTE-CONTENEURS 400 m'}
        color={alarm ? th.danger : th.primary} opacity={1 - smooth(END + 2.5, 45, t)}
        box={{left: SAFE.left - 20, top: SAFE.top - 80, right: SAFE.right - 30, bottom: SAFE.bottom - 60}} />
      <Hook t={t} />
      <SteelPanel t={t} alpha={diagram * (t < PUSH ? 1 : 0)} />
      <PushPanel t={t} alpha={diagram * (t >= PUSH && t < AIR ? 1 : 0)} />
      <AirPanel t={t} alpha={diagram * (t >= AIR && t < LOAD ? 1 : 0)} />
      <LoadHud t={t} alpha={hud * (t < LINE ? 1 : 0)} />
      <LineHud t={t} frame={frame} />
      {t >= LEAK && <LeakHud t={t} frame={frame} />}
      <Question t={t} alpha={cta} />
      <Subtitles captions={captions} t={t} theme={th} keywords={KEYWORDS} opacity={caps} />
    </div>
  );
};

export {TOUCH};
