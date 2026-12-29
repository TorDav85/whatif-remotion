/**
 * HUD, hook, subtitles and closing question of PouleOeuf. TikTok cut: the hook text is on screen from
 * frame 0 (no count-up from zero, no fade from black), one label at a time, one closing question.
 */
import React from 'react';
import {smooth} from '../../core/animation';
import {SAFE} from '../../shared/ui/PlatformSafeArea';
import {layerAlpha, type OverlayPlan} from '../../shared/ui/OverlayPolicy';
import {projectToScreen} from '../../shared/three/projection';
import type {Captions} from '../../shared/captions/CaptionTrack';
import {Gauge, HudFrame, Readout, Reticle, ScanLines, Subtitles, frNumber, neonShadow, typed, type V3} from '../../shared/holo';
import {SECTIONS} from '../../assets/holo/Hen';
import {BONES, END, EXIT, FEMUR, LAID, NEST, NEST_HIT, NEXT, OVARY, OVULATE, THEME, YOLK, bonesAt, eggPos, hoursAt, sectionAt, viewAt} from './Scene3D';
import captionsData from './captions.json';

const captions = captionsData as Captions;
const W = 1080;
const H = 1920;
const th = THEME;

export const PLAN: OverlayPlan = [[0, 'story'], [END, 'end']];
/** Closing question (editorial report: CTA share and CTA during the voice). */
export const CTAS: {from: number; to: number}[] = [{from: 27.1, to: 31}];
const HOOK_END = 3.7;
const KEYWORDS = /^(vingt-cinq|heures?|coq|jaune|blanc|membranes|coquille|calcium|os|œuf|poule)/i;

const win = (t: number, a: number, b: number, f = 0.2) => smooth(a - f, a, t) * (1 - smooth(b, b + f, t));
const project = (t: number, p: V3) => {
  const v = viewAt(t);
  return projectToScreen({pos: v.pos, target: v.target, fov: v.fov}, p, W, H);
};

/** Hook: readable on the very first frame. */
const Hook: React.FC<{t: number}> = ({t}) => {
  const a = 1 - smooth(HOOK_END - 0.2, HOOK_END + 0.1, t);
  if (a <= 0) return null;
  const pop = 1 + 0.06 * Math.max(0, 1 - t / 0.4);
  return (
    <div style={{position: 'absolute', top: SAFE.top + 40, left: SAFE.left, right: SAFE.right, textAlign: 'center', fontFamily: th.font, opacity: a}}>
      <div style={{fontSize: 190, fontWeight: 800, lineHeight: 1, color: th.text, textShadow: neonShadow(th.warn, 1.8), transform: `scale(${pop})`}}>25&nbsp;H</div>
      <div style={{fontSize: 70, fontWeight: 800, color: th.warn, textShadow: neonShadow(th.warn), letterSpacing: 3}}>POUR UN ŒUF</div>
      <div style={{marginTop: 20, fontSize: 62, fontWeight: 800, color: th.secondary, textShadow: neonShadow(th.secondary), opacity: smooth(2.2, 2.4, t)}}>
        …MÊME SANS COQ
      </div>
    </div>
  );
};

/** The 25 h clock and the section the egg is in. */
const Clock: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  const h = hoursAt(t);
  const id = sectionAt(t);
  const sec = SECTIONS.find((s) => s.id === id);
  const egg = project(t, eggPos(t));
  const showTarget = id && t < LAID && !(t >= BONES && t < LAID);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: alpha}}>
      <Readout label="HORLOGE DE PONTE" value={`T + ${frNumber(h, h < 10 ? 1 : 0)} h`} color={th.warn} size={64} style={{left: SAFE.left + 30, top: SAFE.top + 40}} />
      <Gauge value={h / 25} color={th.warn} width={440} segments={25} style={{left: SAFE.left + 30, top: SAFE.top + 170}} />
      {showTarget && sec && egg.visible && (
        <Reticle x={egg.x} y={egg.y} size={150} t={t} color={th.secondary} appear={1} label={sec.label} value={sec.time || undefined} labelSide="below" />
      )}
    </div>
  );
};

/** Calcium from the bones. */
const BonesHud: React.FC<{t: number}> = ({t}) => {
  const a = bonesAt(t);
  if (a <= 0) return null;
  const knee = project(t, FEMUR(-1)[1]);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: a}}>
      {knee.visible && <Reticle x={knee.x} y={knee.y} size={120} t={t} color="#f4f1ff" appear={smooth(BONES, BONES + 0.4, t)} label="OS MÉDULLAIRE" labelSide="below" />}
      <Readout label="CALCIUM DE LA COQUILLE" value="≈ 1/3 DES OS" color="#f4f1ff" size={52} style={{left: SAFE.left + 30, top: SAFE.top + 230}} />
    </div>
  );
};

/** Laid, then the next yolk. */
const LaidHud: React.FC<{t: number}> = ({t}) => {
  const nest = project(t, [NEST[0], NEST[1] + 0.03, NEST[2]]);
  const ovary = project(t, OVARY);
  const laid = win(t, NEST_HIT - 0.1, NEXT - 0.1);
  const next = win(t, NEXT + 0.2, END - 0.1);
  return (
    <>
      {laid > 0 && nest.visible && <Reticle x={nest.x} y={nest.y} size={170} t={t} color={th.warn} appear={laid} label="PONDU" value="T + 25 h" labelSide="below" />}
      {next > 0 && ovary.visible && <Reticle x={ovary.x} y={ovary.y} size={150} t={t} color={th.warn} appear={next} label="JAUNE SUIVANT" value="< 1 h APRÈS" labelSide="below" />}
    </>
  );
};

const Question: React.FC<{t: number; alpha: number}> = ({t, alpha}) => {
  if (alpha <= 0) return null;
  return (
    <div style={{
      position: 'absolute', top: SAFE.top + 60, left: SAFE.left + 10, right: SAFE.right + 10, textAlign: 'center', fontFamily: th.font,
      opacity: alpha, transform: `scale(${0.94 + 0.06 * alpha})`,
    }}>
      <div style={{fontSize: 32, letterSpacing: 8, color: th.primary, marginBottom: 18}}>{typed('> QUESTION', t, END, 20)}</div>
      <div style={{fontSize: 96, fontWeight: 800, lineHeight: 1.1, color: th.text, textShadow: neonShadow(th.warn, 1.3)}}>
        L'ŒUF<br /><span style={{fontSize: 60, color: th.primary}}>OU</span><br />LA POULE&nbsp;?
      </div>
      <div style={{marginTop: 26, fontSize: 36, color: th.secondary, opacity: smooth(END + 1.2, END + 1.6, t)}}>Réponds en commentaire 👇</div>
    </div>
  );
};

export const TextOverlay: React.FC<{t: number; frame: number}> = ({t}) => {
  const hud = layerAlpha(PLAN, t, 'hud');
  const cta = layerAlpha(PLAN, t, 'cta');
  const caps = layerAlpha(PLAN, t, 'captions') * smooth(HOOK_END - 0.1, HOOK_END + 0.1, t);
  const clock = hud * win(t, OVULATE, EXIT[1] + 0.3) * (1 - win(t, NEST_HIT, END));
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <ScanLines t={t} opacity={0.7} color={th.primary} />
      <HudFrame theme={th} t={t} status="HOLO-SCAN · POULE PONDEUSE" opacity={1 - smooth(END + 2.5, 31, t)}
        box={{left: SAFE.left - 20, top: SAFE.top - 80, right: SAFE.right - 30, bottom: SAFE.bottom - 60}} />
      <Hook t={t} />
      {t >= YOLK && t < OVULATE + 0.2 && (() => {
        const o = project(t, OVARY);
        return o.visible ? <Reticle x={o.x} y={o.y} size={170} t={t} color={th.warn} appear={smooth(YOLK, YOLK + 0.3, t)} label="OVAIRE" value="LE JAUNE" labelSide="below" /> : null;
      })()}
      <Clock t={t} alpha={clock} />
      <BonesHud t={t} />
      <LaidHud t={t} />
      <Question t={t} alpha={cta} />
      <Subtitles captions={captions} t={t} theme={th} keywords={KEYWORDS} opacity={caps} />
    </div>
  );
};
