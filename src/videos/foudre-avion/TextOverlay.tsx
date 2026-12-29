/** HUD, hook, subtitles and closing question of FoudreAvion (one kind of overlay at a time). */
import React from 'react';
import {smooth} from '../../core/animation';
import {SAFE} from '../../shared/ui/PlatformSafeArea';
import {layerAlpha, type OverlayPlan} from '../../shared/ui/OverlayPolicy';
import {projectToScreen} from '../../shared/three/projection';
import type {Captions} from '../../shared/captions/CaptionTrack';
import {
  HudFrame, Readout, Reticle, ScanLines, Subtitles, VersusPanel, countUp, frNumber, neonShadow, typed, type V3,
} from '../../shared/holo';
import {
  ATTACH, BOOM, CABIN_POINT, CAGE, CENTER, CURRENT_A, DURATION, END, EXIT, FIX, FREQ, FUEL, NOSE, PATH, POWER, SKIN,
  SKIN_POINT, TAIL, THEME, viewAt, worldOf,
} from './Scene3D';
import captionsData from './captions.json';

const captions = captionsData as Captions;
const W = 1080;
const H = 1920;
const th = THEME;

export const PLAN: OverlayPlan = [[0, 'story'], [POWER, 'science'], [SKIN, 'story'], [CAGE, 'science'], [FUEL, 'story'], [END, 'end']];
/** Closing question (editorial report: CTA share and CTA during the voice). */
export const CTAS: {from: number; to: number}[] = [{from: END, to: DURATION}];
const HOOK = [0, 4.9] as const;
const KEYWORDS = /^(foudre|ampères|soleil|courant|peau|métal|nez|queue|rien|faraday|carburant|réservoirs?|carbone)/i;

const win = (t: number, a: number, b: number, f = 0.25) => smooth(a - f, a, t) * (1 - smooth(b, b + f, t));
const project = (t: number, p: V3) => {
  const v = viewAt(t);
  return projectToScreen({pos: v.pos, target: v.target, fov: v.fov}, p, W, H);
};
const clampX = (x: number, w: number) => Math.max(SAFE.left, Math.min(W - SAFE.right - w, x));

const Hook: React.FC<{t: number}> = ({t}) => {
  const a = win(t, HOOK[0] + 0.5, HOOK[1]);
  if (a <= 0) return null;
  const amps = countUp(t, 0.6, 1.5, 0, CURRENT_A);
  return (
    <div style={{position: 'absolute', top: SAFE.top + 40, left: SAFE.left, right: SAFE.right, textAlign: 'center', fontFamily: th.font, opacity: a}}>
      <div style={{fontSize: 150, fontWeight: 800, color: th.text, textShadow: neonShadow(th.warn, 1.6), letterSpacing: -2, whiteSpace: 'nowrap'}}>
        {frNumber(Math.round(amps / 100) * 100)}&nbsp;A
      </div>
      <div style={{fontSize: 58, fontWeight: 700, color: th.warn, textShadow: neonShadow(th.warn), opacity: smooth(1.5, 1.9, t), letterSpacing: 4}}>SUR CET AVION.</div>
      <div style={{marginTop: 22, fontSize: 50, fontWeight: 700, color: th.secondary, textShadow: neonShadow(th.secondary), opacity: smooth(2.8, 3.2, t)}}>
        {typed('…ET PERSONNE N’EST BLESSÉ ?', t, 2.8, 22)}
      </div>
    </div>
  );
};

/** How often it happens. */
const FreqHud: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  const plane = project(t, worldOf(t, CENTER));
  return (
    <div style={{position: 'absolute', inset: 0, opacity: alpha}}>
      {plane.visible && <Reticle x={plane.x} y={plane.y} t={t} size={250} appear={win(t, FREQ + 0.4, 7.9, 0.2)} label="AVION DE LIGNE" />}
      <Readout label="FOUDROYÉ" value="≈ 1 FOIS / AN" color={th.warn} size={70} opacity={win(t, FREQ + 0.6, POWER - 0.1)}
        style={{left: SAFE.left + 30, top: SAFE.top + 40}} />
      <Readout label="SOURCE" value="NWS · BOEING" size={34} opacity={0.8 * win(t, 8.2, POWER - 0.1)}
        style={{left: SAFE.left + 30, top: SAFE.top + 200}} />
    </div>
  );
};

/** The channel on its own: current and temperature. */
const PowerPanel: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  const amps = countUp(t, POWER + 0.4, POWER + 1.6, 0, CURRENT_A);
  const temp = countUp(t, 13.6, 14.8, 0, 28000);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: alpha}}>
      <VersusPanel style={{left: (W - 860) / 2 - 30, top: SAFE.top + 30}} width={860}
        a={{label: 'COURANT', value: `${frNumber(Math.round(amps / 100) * 100)} A`, color: th.warn}}
        b={{label: 'CANAL', value: t < 13.6 ? '— °C' : `≈ ${frNumber(Math.round(temp / 100) * 100)} °C`, color: th.danger}}
        delta={{label: 'SOLEIL ≈ 5 500 °C', value: t < 15.2 ? '…' : '× 5', color: th.warn}} />
    </div>
  );
};

/** Slow motion: where the current enters and leaves. */
const PathHud: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  const nose = project(t, worldOf(t, NOSE));
  const tail = project(t, worldOf(t, TAIL));
  return (
    <div style={{position: 'absolute', inset: 0, opacity: alpha}}>
      <Readout label="RALENTI" value="PEAU EN ALUMINIUM" size={46} opacity={win(t, SKIN + 0.3, CAGE - 0.1)} style={{left: SAFE.left + 30, top: SAFE.top + 40}} />
      {nose.visible && <Reticle x={nose.x} y={nose.y} t={t} size={150} color={th.warn} appear={win(t, ATTACH + 0.5, EXIT - 0.3, 0.2)} label="ENTRÉE"
        labelSide={nose.x > W / 2 ? 'left' : 'right'} />}
      {tail.visible && <Reticle x={tail.x} y={tail.y} t={t} size={150} color={th.warn} appear={win(t, EXIT + 0.3, CAGE - 0.1, 0.2)} label="SORTIE"
        labelSide={tail.x > W / 2 ? 'left' : 'right'} />}
    </div>
  );
};

/** Faraday cage: everything in the skin, nothing inside. */
const CageCard: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  const skin = project(t, worldOf(t, SKIN_POINT));
  const cabin = project(t, worldOf(t, CABIN_POINT));
  const row = (on: number, big: string, note: string, c: string) => (
    <div style={{opacity: on, transform: `translateX(${(1 - on) * -40}px)`, marginTop: 18}}>
      <div style={{fontSize: 60, fontWeight: 800, color: c, textShadow: neonShadow(c, 1.1), whiteSpace: 'nowrap'}}>{big}</div>
      <div style={{fontSize: 26, letterSpacing: 4, color: c, opacity: 0.85}}>{note}</div>
    </div>
  );
  return (
    <div style={{position: 'absolute', inset: 0, opacity: alpha}}>
      <div style={{
        position: 'absolute', top: SAFE.top + 20, left: SAFE.left + 30, right: SAFE.right + 10, fontFamily: th.font,
        padding: '22px 34px', border: `2px solid ${th.primary}66`, background: 'rgba(0,18,28,0.55)',
      }}>
        <div style={{fontSize: 34, letterSpacing: 8, color: th.primary, textShadow: neonShadow(th.primary, 0.6)}}>{typed('> CAGE DE FARADAY', t, CAGE + 0.3, 22)}</div>
        {row(smooth(CAGE + 1.0, CAGE + 1.5, t), `PEAU : ${frNumber(CURRENT_A)} A`, 'LE COURANT RESTE DANS LE MÉTAL', th.warn)}
        {row(smooth(CAGE + 2.2, CAGE + 2.7, t), 'CABINE : ≈ 0 A', 'PASSAGERS À L’ABRI', th.secondary)}
      </div>
      {t < 31.2 && skin.visible && <Reticle x={skin.x} y={skin.y} t={t} size={90} color={th.warn} appear={win(t, CAGE + 1.0, 31.1, 0.2)} />}
      {t < 31.2 && cabin.visible && <Reticle x={cabin.x} y={cabin.y} t={t} size={90} color={th.secondary} appear={win(t, CAGE + 2.2, 31.1, 0.2)} />}
    </div>
  );
};

/** 1963, then the tanks made safe. */
const FuelHud: React.FC<{t: number; frame: number; alpha: number}> = ({t, frame, alpha}) => {
  if (alpha <= 0) return null;
  const alert = win(t, BOOM, FIX - 0.2, 0.05);
  const blink = frame % 8 < 5;
  const safe = smooth(FIX + 1.1, FIX + 1.6, t);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: alpha}}>
      <Readout label="RÉSERVOIRS D’AILE" value="CARBURANT" color={th.warn} size={56} opacity={win(t, FUEL + 0.5, 37.2)} style={{left: SAFE.left + 30, top: SAFE.top + 40}} />
      <Readout label="ARCHIVE · 8 DÉC. 1963" value="BOEING 707" color={th.danger} size={56} opacity={win(t, 37.6, BOOM - 0.1)} style={{left: SAFE.left + 30, top: SAFE.top + 40}} />
      {alert > 0 && (
        <div style={{
          position: 'absolute', top: SAFE.top + 50, left: SAFE.left + 20, right: SAFE.right + 20, textAlign: 'center',
          fontFamily: th.font, fontWeight: 800, fontSize: 70, color: th.danger, opacity: alert * (blink ? 1 : 0.35),
          textShadow: neonShadow(th.danger, 1.6), border: `4px solid ${th.danger}`, padding: '10px 0', background: 'rgba(40,0,8,0.45)',
        }}>⚠ RÉSERVOIR · 1963</div>
      )}
      {safe > 0 && (
        <div style={{
          position: 'absolute', top: SAFE.top + 60, left: 0, right: 0, textAlign: 'center', fontFamily: th.font, fontWeight: 800,
          fontSize: 58, color: th.secondary, textShadow: neonShadow(th.secondary, 1.2), opacity: safe,
        }}><span style={{background: 'rgba(0,10,16,0.7)', padding: '6px 22px', border: `2px solid ${th.secondary}88`}}>RÉSERVOIRS PROTÉGÉS ✓</span></div>
      )}
    </div>
  );
};

const Question: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  return (
    <div style={{
      position: 'absolute', top: 720, left: SAFE.left + 20, right: SAFE.right + 20, textAlign: 'center', fontFamily: th.font,
      opacity: alpha, transform: `scale(${0.94 + 0.06 * alpha})`,
    }}>
      <div style={{fontSize: 30, letterSpacing: 8, color: th.primary, marginBottom: 18}}>{typed('> QUESTION', t, END, 20)}</div>
      <div style={{fontSize: 70, fontWeight: 800, lineHeight: 1.15, color: th.text, textShadow: neonShadow(th.secondary, 1.2)}}>
        Et un avion en carbone, sans peau en métal&nbsp;?
      </div>
    </div>
  );
};

export const TextOverlay: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  const hud = layerAlpha(PLAN, t, 'hud');
  const diagram = layerAlpha(PLAN, t, 'diagram');
  const cta = layerAlpha(PLAN, t, 'cta');
  const caps = layerAlpha(PLAN, t, 'captions') * (1 - win(t, HOOK[0], HOOK[1] - 0.1, 0.1));
  const danger = t >= BOOM && t < FIX;
  const status = danger ? 'ARCHIVE 1963 · RÉSERVOIR' : t >= POWER && t < SKIN ? 'CANAL DE FOUDRE · 30 000 A'
    : t >= SKIN && t < CAGE ? 'RALENTI · TRAJET DU COURANT' : 'HOLO-SCAN · FOUDRE EN VOL';
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <ScanLines t={t} opacity={0.9} color={th.primary} />
      <HudFrame theme={th} t={t} status={status} color={danger ? th.danger : th.primary} opacity={1 - smooth(END + 2.5, DURATION, t)}
        box={{left: SAFE.left - 20, top: SAFE.top - 80, right: SAFE.right - 30, bottom: SAFE.bottom - 60}} />
      <Hook t={t} />
      <FreqHud t={t} alpha={hud * (t >= HOOK[1] && t < POWER ? 1 : 0)} />
      <PowerPanel t={t} alpha={diagram * (t < SKIN ? 1 : 0)} />
      <PathHud t={t} alpha={hud * (t >= SKIN && t < CAGE ? 1 : 0)} />
      <CageCard t={t} alpha={diagram * (t >= CAGE ? 1 : 0)} />
      <FuelHud t={t} frame={frame} alpha={hud * (t >= FUEL ? 1 : 0)} />
      <Question t={t} alpha={cta} />
      <Subtitles captions={captions} t={t} theme={th} keywords={KEYWORDS} opacity={caps} />
    </div>
  );
};
