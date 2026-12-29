import React from 'react';
import {smooth} from '../../core/animation';
import voice from './voice.json';
import {BUMP, END as SCENE_END, EYE, EYE_MARC, GRAY, GRAY_POV, HOOT, OWL, POWER_OFF, RODS, RODS_MARC, SCREAM, VIEW_MARC} from './Scene3D';

const SANS = '"Arial Black", "Segoe UI Black", "Segoe UI", Arial, sans-serif';
const GOLD = '#F6E05E';
const GLOW = '#C8FF4A';
const SHADOW = '0 4px 18px rgba(0,0,0,0.85), 0 2px 4px rgba(0,0,0,0.9)';
/** The end card starts here. */
export const END = SCENE_END;

const fadeAlpha = (start: number, end: number, t: number, fadeIn = 0.25, fadeOut = 0.25) =>
  Math.min(smooth(start, start + fadeIn, t), 1 - smooth(end - fadeOut, end, t));

/** Words highlighted in yellow in the captions. */
const KEYWORDS = /^(Marc|Julien|noir|nuit|jour|chat|miroir|rétine|bâtonnets|couleurs|gris|flou|soleil|million|lune|blanche|aveugle|ébloui|lunettes|chouette)/i;

const Caption: React.FC<{text: string; alpha: number}> = ({text, alpha}) => (
  <div style={{
    position: 'absolute', top: 1180, left: 70, right: 170,
    textAlign: 'center', fontFamily: SANS, fontSize: 52, lineHeight: 1.2,
    color: '#fff', opacity: alpha, textShadow: SHADOW, WebkitTextStroke: '2px rgba(0,0,0,0.55)',
    transform: `scale(${0.94 + 0.06 * alpha})`,
  }}>
    {text.split(' ').map((w, i) => (
      <span key={i} style={{color: KEYWORDS.test(w.replace(/^[.«"']+/, '')) ? GOLD : '#fff'}}>{w} </span>
    ))}
  </div>
);

/** Comic sound word, popping in with a tilt. */
const Pop: React.FC<{t: number; at: number; text: string; color: string; top: number; size?: number; hold?: number}> = ({t, at, text, color, top, size = 120, hold = 1.4}) => {
  const a = fadeAlpha(at - 0.05, at + hold, t, 0.08, 0.4);
  if (a <= 0) return null;
  return (
    <div style={{
      position: 'absolute', top, left: 0, right: 110, textAlign: 'center', fontFamily: SANS, fontSize: size,
      color, textShadow: SHADOW, WebkitTextStroke: '5px #222', opacity: a,
      transform: `scale(${0.7 + 0.5 * smooth(at, at + 0.2, t)}) rotate(-6deg)`,
    }}>
      {text}
    </div>
  );
};

/** Big label in the middle third (diagrams, points of view). */
const Label: React.FC<{t: number; from: number; to: number; title: string; sub?: string; color?: string; subColor?: string; top?: number}> = ({t, from, to, title, sub, color = '#fff', subColor = GOLD, top = 540}) => {
  if (t < from || t >= to) return null;
  const a = fadeAlpha(from + 0.1, to, t);
  return (
    <div style={{position: 'absolute', top, left: 60, right: 150, textAlign: 'center', fontFamily: SANS, opacity: a, textShadow: SHADOW}}>
      <div style={{fontSize: 58, color}}>{title}</div>
      {sub && <div style={{fontSize: 36, color: subColor, marginTop: 8}}>{sub}</div>}
    </div>
  );
};

/** Small tag telling whose eyes we are looking through. */
const PovTag: React.FC<{t: number}> = ({t}) => {
  const on = (t >= VIEW_MARC && t < VIEW_MARC + 2.4) || (t >= GRAY_POV && t < GRAY_POV + 3.0);
  const human = t >= GRAY && t < GRAY_POV;
  if (!on && !human) return null;
  return (
    <div style={{position: 'absolute', top: 210, left: 60, fontFamily: 'Consolas, monospace', fontSize: 30, color: '#fff', textShadow: SHADOW}}>
      {human ? '👁 NOS YEUX' : '👁 LES YEUX DE MARC'}
    </div>
  );
};

export const TextOverlay: React.FC<{t: number}> = ({t}) => {
  const hook = fadeAlpha(0.1, 4.7, t, 0.15, 0.3);
  const beat = voice.beats.find((b) => b.id !== 'hook' && t >= b.start - 0.1 && t < b.end + 0.35);
  return (
    <>
      {hook > 0 && (
        <div style={{
          position: 'absolute', top: 360, left: 60, right: 150, textAlign: 'center',
          fontFamily: SANS, fontSize: 72, lineHeight: 1.12, color: '#fff', opacity: hook,
          textShadow: SHADOW, WebkitTextStroke: '3px rgba(0,0,0,0.6)',
          transform: `scale(${1.15 - 0.15 * smooth(0.1, 0.5, t)})`,
        }}>
          ET SI <span style={{color: GOLD}}>MARC</span><br />VOYAIT DANS<br /><span style={{color: GLOW}}>LE NOIR</span> ?
          <div style={{fontSize: 46, color: GOLD, marginTop: 14, opacity: smooth(2.3, 2.7, t)}}>… MAIS PLUS LE JOUR ☀️</div>
        </div>
      )}
      {beat && t < END && <Caption key={beat.id} text={beat.text} alpha={fadeAlpha(beat.start - 0.1, beat.end + 0.35, t, 0.15, 0.2)} />}
      <PovTag t={t} />
      <Label t={t} from={EYE} to={EYE_MARC} title="ŒIL HUMAIN" sub="la lumière passe une fois" />
      <Label t={t} from={EYE_MARC} to={RODS} title="ŒIL DE MARC" sub="un miroir derrière la rétine" color={GLOW} />
      <Label t={t} from={RODS} to={RODS_MARC} title="CÔNES + BÂTONNETS" sub="cônes = couleurs · bâtonnets = nuit" top={430} />
      <Label t={t} from={RODS_MARC} to={GRAY} title="RÉTINE DE MARC" sub="100 % bâtonnets" color={GLOW} top={430} />
      <Pop t={t} at={POWER_OFF} text="CLAC !" color="#fff" top={640} size={110} />
      <Pop t={t} at={BUMP} text="AÏE !" color="#FFB347" top={620} />
      <Pop t={t} at={SCREAM} text="AAAH !" color={GLOW} top={600} size={140} />
      <Pop t={t} at={OWL + 0.6} text="Zzz…" color="#BFD7FF" top={620} size={110} hold={1.8} />
      <Pop t={t} at={HOOT} text="HOU-HOU !" color={GOLD} top={1370} size={100} />
      <div style={{
        position: 'absolute', bottom: 380, left: 0, right: 110, textAlign: 'center',
        fontFamily: SANS, fontSize: 16, color: 'rgba(255,255,255,0.6)', textShadow: SHADOW,
        opacity: smooth(0.5, 1, t) * (1 - smooth(END - 0.4, END, t)),
      }}>
        Scénario fictif · rétine de Marc : 100 % bâtonnets + couche miroir, comme le chat
      </div>
    </>
  );
};

/** End card: the dilemma, then subscribe. */
export const EndCard: React.FC<{t: number}> = ({t}) => {
  const a = smooth(END, END + 0.4, t);
  if (a <= 0) return null;
  const s = (d: number) => smooth(END + d, END + d + 0.35, t);
  return (
    <div style={{
      position: 'absolute', inset: 0, background: `rgba(6,10,26,${a * 0.88})`,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      fontFamily: SANS, color: '#fff', textShadow: SHADOW, paddingBottom: 200,
    }}>
      <div style={{fontSize: 30, letterSpacing: '0.16em', opacity: s(0.1) * 0.85}}>TOI, TU CHOISIS QUOI ?</div>
      <div style={{fontSize: 66, color: GOLD, textAlign: 'center', lineHeight: 1.15, marginTop: 18, opacity: s(0.1),
        transform: `scale(${1.2 - 0.2 * s(0.1)})`}}>
        VOIR LA NUIT 🌙<br /><span style={{fontSize: 44, color: '#fff'}}>OU</span><br />VOIR LES COULEURS 🌈
      </div>
      <div style={{
        marginTop: 56, fontSize: 48, color: '#1A1A1A', background: GOLD, padding: '20px 48px', borderRadius: 60,
        opacity: s(0.5), transform: `scale(${(0.8 + 0.2 * s(0.5)) * (1 + 0.05 * Math.sin(t * 8))})`,
        boxShadow: '0 8px 30px rgba(0,0,0,0.5)', textShadow: 'none',
      }}>
        🔔 ABONNE-TOI
      </div>
    </div>
  );
};
