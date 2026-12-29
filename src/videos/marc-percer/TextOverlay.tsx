import React from 'react';
import {smooth} from '../../core/animation';
import {CaptionTrack, type Captions} from '../../shared/captions/CaptionTrack';
import captionsData from './captions.json';
import {
  BANNED, BARS, BLAME_POPS, BOTS_TURN, DOMINO_END, DOMINO_START, GOOD_CURVE, NOTHING, OPEN, PUNCH, SIGNAL, SWIPE, ADVICE,
  BUY, END as SCENE_END, barX, screenAt,
} from './Scene3D';

const captions = captionsData as Captions;
const SANS = '"Arial Black", "Segoe UI Black", "Segoe UI", Arial, sans-serif';
const GOLD = '#F6E05E';
const RED = '#FF4D5E';
const SHADOW = '0 4px 18px rgba(0,0,0,0.85), 0 2px 4px rgba(0,0,0,0.9)';
/** The end card starts here. */
export const END = SCENE_END;

const fadeAlpha = (start: number, end: number, t: number, fadeIn = 0.25, fadeOut = 0.25) =>
  Math.min(smooth(start, start + fadeIn, t), 1 - smooth(end - fadeOut, end, t));

/** Words highlighted in gold in the captions. */
const KEYWORDS = /^(Marc|Julien|douze|algorithme|tee-shirt|secondes|défiler|bout|dix|mille|abonnés|rien|faux|interdit|fin|dominos|première|trois)/i;

const Pop: React.FC<{t: number; at: number; text: React.ReactNode; color: string; top: number; size?: number; len?: number; tilt?: number}> = ({
  t, at, text, color, top, size = 110, len = 1.4, tilt = -6,
}) => {
  const a = fadeAlpha(at - 0.05, at + len, t, 0.08, 0.4);
  if (a <= 0) return null;
  return (
    <div style={{
      position: 'absolute', top, left: 40, right: 150, textAlign: 'center', fontFamily: SANS, fontSize: size, lineHeight: 1.1,
      color, textShadow: SHADOW, WebkitTextStroke: '5px #222', opacity: a,
      transform: `scale(${0.7 + 0.3 * smooth(at, at + 0.2, t)}) rotate(${tilt}deg)`,
    }}>
      {text}
    </div>
  );
};

/** Label pinned to a 3D point. */
const Pin: React.FC<{t: number; p: [number, number, number]; alpha: number; children: React.ReactNode; style?: React.CSSProperties}> = ({t, p, alpha, children, style}) => {
  if (alpha <= 0) return null;
  const s = screenAt(t, p);
  if (!s.visible) return null;
  return (
    <div style={{
      position: 'absolute', left: s.x, top: s.y, transform: 'translate(-50%, -50%)', fontFamily: SANS, color: '#fff',
      textShadow: SHADOW, opacity: alpha, whiteSpace: 'nowrap', ...style,
    }}>
      {children}
    </div>
  );
};

/** Marc's slow intro, as a speech bubble on the phone; a timer counts the seconds. */
const FeedLabels: React.FC<{t: number}> = ({t}) => {
  if (t < OPEN || t >= SIGNAL) return null;
  const bubble = fadeAlpha(OPEN + 0.5, SWIPE + 0.15, t, 0.2, 0.15);
  const secs = Math.max(0, Math.min(4, Math.floor(t - OPEN - 0.5)));
  const timer = fadeAlpha(OPEN + 0.5, SWIPE + 0.2, t, 0.2, 0.1);
  return (
    <>
      <Pin t={t} p={[0, 0.5, -0.06]} alpha={bubble} style={{
        background: '#fff', color: '#222', textShadow: 'none', fontSize: 34, padding: '18px 26px', borderRadius: 28,
        whiteSpace: 'normal', width: 470, textAlign: 'center', boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
      }}>
        « Salut tout le monde, alors aujourd'hui… »
      </Pin>
      <Pin t={t} p={[0.28, 0.74, -0.06]} alpha={timer} style={{fontSize: 30, background: 'rgba(0,0,0,0.55)', padding: '6px 14px', borderRadius: 14}}>
        0:0{secs}
      </Pin>
    </>
  );
};

/** Retention chart labels. */
const CurveLabels: React.FC<{t: number}> = ({t}) => {
  if (t < SIGNAL || t >= BUY) return null;
  const a = fadeAlpha(SIGNAL + 0.2, BUY, t, 0.3, 0.2);
  const good = fadeAlpha(GOOD_CURVE + 0.4, BUY, t, 0.3, 0.2);
  return (
    <>
      <div style={{position: 'absolute', top: 330, left: 60, right: 150, textAlign: 'center', fontFamily: SANS, fontSize: 58, lineHeight: 1.1,
        color: '#fff', textShadow: SHADOW, opacity: a}}>
        {good > 0.5
          ? <><span style={{color: GOLD}}>UNE VIDÉO</span><br /><span style={{color: GOLD}}>QUI ACCROCHE</span></>
          : <>QUI RESTE<br /><span style={{color: GOLD}}>JUSQU'AU BOUT ?</span></>}
      </div>
      <Pin t={t} p={[barX(0), -0.1, -0.1]} alpha={a} style={{fontSize: 26, opacity: 0.85 * a}}>0 s</Pin>
      <Pin t={t} p={[barX(BARS - 1), -0.1, -0.1]} alpha={a} style={{fontSize: 26, opacity: 0.85 * a}}>FIN</Pin>
      <Pin t={t} p={[barX(6), 0.3, -0.12]} alpha={a} style={{fontSize: 30, color: RED, background: 'rgba(0,0,0,0.7)', padding: '4px 14px', borderRadius: 12}}>SA VIDÉO</Pin>
    </>
  );
};

export const TextOverlay: React.FC<{t: number}> = ({t}) => {
  const hook = fadeAlpha(0.1, 4.7, t, 0.15, 0.3);
  const stamp = smooth(PUNCH + 0.6, PUNCH + 0.9, t) * (1 - smooth(END - 0.3, END, t));
  const second = fadeAlpha(DOMINO_START - 0.1, DOMINO_END + 0.3, t, 0.1, 0.2);
  return (
    <>
      {hook > 0 && (
        <div style={{
          position: 'absolute', top: 330, left: 60, right: 150, textAlign: 'center',
          fontFamily: SANS, fontSize: 70, lineHeight: 1.12, color: '#fff', opacity: hook,
          textShadow: SHADOW, WebkitTextStroke: '3px rgba(0,0,0,0.6)',
          transform: `scale(${1.15 - 0.15 * smooth(0.1, 0.5, t)})`,
        }}>
          POURQUOI<br /><span style={{color: GOLD}}>MARC</span> NE<br />PERCE <span style={{color: RED}}>PAS</span> ?
        </div>
      )}
      {t < END && <CaptionTrack captions={captions} t={t} keywords={KEYWORDS} hidden={t < 4.7} />}
      <Pop t={t} at={BLAME_POPS[0]} text="L'ALGORITHME ?" color="#fff" top={560} size={72} len={OPEN - BLAME_POPS[0] - 0.3} tilt={-5} />
      <Pop t={t} at={BLAME_POPS[1]} text="L'HEURE ?" color={GOLD} top={680} size={72} len={OPEN - BLAME_POPS[1] - 0.3} tilt={4} />
      <Pop t={t} at={BLAME_POPS[2]} text="LE TEE-SHIRT ?" color="#7CD4FF" top={800} size={72} len={OPEN - BLAME_POPS[2] - 0.3} tilt={-3} />
      <FeedLabels t={t} />
      <Pop t={t} at={SWIPE + 0.35} text="👋 SUIVANT" color="#fff" top={380} size={90} len={1.6} />
      <CurveLabels t={t} />
      <Pop t={t} at={NOTHING + 1.4} text="TOUJOURS 12 VUES" color={RED} top={480} size={80} len={2.6} />
      <Pop t={t} at={BOTS_TURN + 0.5} text="0 VISIONNAGE" color="#fff" top={480} size={84} len={2.2} />
      <Pop t={t} at={BANNED} text="🚫 INTERDIT" color={RED} top={600} size={100} len={1.6} />
      <Pop t={t} at={ADVICE} text={<>« COMMENCE<br />PAR LA FIN »</>} color={GOLD} top={420} size={88} len={2.0} tilt={-3} />
      {second > 0 && (
        <div style={{position: 'absolute', top: 320, left: 0, right: 110, textAlign: 'center', opacity: second}}>
          <span style={{fontFamily: SANS, fontSize: 44, color: '#1a1a1a', background: GOLD, padding: '10px 30px', borderRadius: 40}}>
            SECONDE 1
          </span>
        </div>
      )}
      <Pop t={t} at={DOMINO_END + 0.1} text="✓ ON RESTE" color="#7CFC8A" top={480} size={96} len={2.2} />
      {stamp > 0 && (
        <div style={{position: 'absolute', top: 430, left: 60, right: 150, textAlign: 'center', fontFamily: SANS, fontSize: 60, lineHeight: 1.1,
          color: '#fff', textShadow: SHADOW, WebkitTextStroke: '3px rgba(0,0,0,0.6)', opacity: stamp, transform: `scale(${1.4 - 0.4 * stamp}) rotate(-3deg)`}}>
          <span style={{textDecoration: 'line-through', textDecorationColor: RED, opacity: 0.8}}>L'ALGORITHME</span><br />
          <span style={{color: GOLD}}>LES 3 PREMIÈRES<br />SECONDES</span>
        </div>
      )}
      <div style={{
        position: 'absolute', bottom: 380, left: 0, right: 110, textAlign: 'center',
        fontFamily: SANS, fontSize: 16, color: 'rgba(255,255,255,0.6)', textShadow: SHADOW,
        opacity: smooth(0.5, 1, t) * (1 - smooth(END - 0.4, END, t)),
      }}>
        Histoire fictive · chiffres de vues inventés · sources dans la description
      </div>
    </>
  );
};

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
      <div style={{fontSize: 30, letterSpacing: '0.16em', opacity: s(0.1) * 0.85}}>ET TOI ?</div>
      <div style={{fontSize: 62, color: GOLD, textAlign: 'center', lineHeight: 1.15, marginTop: 18, opacity: s(0.1),
        transform: `scale(${1.2 - 0.2 * s(0.1)})`}}>
        TU FAIS DÉFILER<br /><span style={{fontSize: 44, color: '#fff'}}>AU BOUT DE</span><br />COMBIEN DE<br />SECONDES ? 👆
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
