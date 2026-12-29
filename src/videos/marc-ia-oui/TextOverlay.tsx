import React from 'react';
import {smooth} from '../../core/animation';
import {FIRST_YES, NAME, WRONG} from './Scene3D';
import captions from './captions.json';

const SANS = '"Arial Black", "Segoe UI Black", "Segoe UI", Arial, sans-serif';
const GOLD = '#F6E05E';
const PINK = '#FF7AB6';
const SHADOW = '0 4px 18px rgba(0,0,0,0.85), 0 2px 4px rgba(0,0,0,0.9)';

/** La carte de fin commence ici. */
export const END = 42.4;

const fadeAlpha = (start: number, end: number, t: number, fadeIn = 0.25, fadeOut = 0.25) =>
  Math.min(smooth(start, start + fadeIn, t), 1 - smooth(end - fadeOut, end, t));

/** Mots mis en évidence en jaune dans les sous-titres. */
const KEYWORDS = /^(Marc|I\.?A\.?|oui|théorie|lumière|génial|solide|vérifie|plaire|connectés|obséquiosité|alignement|Julien|faux)/i;

const Caption: React.FC<{text: string; alpha: number}> = ({text, alpha}) => (
  <div style={{
    position: 'absolute', top: 1180, left: 70, right: 170,
    textAlign: 'center', fontFamily: SANS, fontSize: 52, lineHeight: 1.2,
    color: '#fff', opacity: alpha, textShadow: SHADOW, WebkitTextStroke: '2px rgba(0,0,0,0.55)',
    transform: `scale(${0.94 + 0.06 * alpha})`,
  }}>
    {text.split(' ').map((w, i) => (
      <span key={i} style={{color: KEYWORDS.test(w.replace(/^\.+/, '')) ? GOLD : '#fff'}}>{w} </span>
    ))}
  </div>
);

/** Composant sonore "BANG" (style Sneeze). */
const Bang: React.FC<{t: number; at: number; text: string}> = ({t, at, text}) => {
  const a = fadeAlpha(at - 0.05, at + 1.2, t, 0.08, 0.4);
  if (a <= 0) return null;
  return (
    <div style={{
      position: 'absolute', top: 560, left: 0, right: 110, textAlign: 'center', fontFamily: SANS, fontSize: 96,
      color: '#fff', textShadow: SHADOW, WebkitTextStroke: '5px #222', opacity: a,
      transform: `scale(${0.7 + 0.5 * smooth(at, at + 0.2, t)}) rotate(-6deg)`,
    }}>
      {text}
    </div>
  );
};

export const TextOverlay: React.FC<{t: number}> = ({t}) => {
  const hook = fadeAlpha(0.1, 4.6, t, 0.15, 0.3);
  
  // Trouver le segment actif (exclure 'hook')
  const seg = captions.segments.find((s) => s.beat !== 'hook' && t >= s.start && t < s.end + 0.15);

  return (
    <>
      {hook > 0 && (
        <div style={{
          position: 'absolute', top: 640, left: 60, right: 150, textAlign: 'center',
          fontFamily: SANS, fontSize: 70, lineHeight: 1.12, color: '#fff', opacity: hook,
          textShadow: SHADOW, WebkitTextStroke: '3px rgba(0,0,0,0.6)',
          transform: `scale(${1.15 - 0.15 * smooth(0.1, 0.5, t)})`,
        }}>
          ET SI TON <span style={{color: PINK}}>IA</span><br />TE DISAIT<br /><span style={{color: GOLD}}>TOUJOURS OUI</span> ?
          <div style={{fontSize: 44, color: GOLD, marginTop: 14}}>MARC A TESTÉ 🤖</div>
        </div>
      )}
      
      {seg && t < END && <Caption key={seg.start} text={seg.text} alpha={fadeAlpha(seg.start, seg.end + 0.15, t, 0.08, 0.1)} />}

      {/* Sons */}
      <Bang t={t} at={FIRST_YES} text="GÉNIAL !" />
      <Bang t={t} at={WRONG} text="FAUX !" />

      <div style={{
        position: 'absolute', top: 560, left: 60, right: 150, textAlign: 'center',
        fontFamily: SANS, fontSize: 76, lineHeight: 1.2, color: PINK,
        opacity: fadeAlpha(NAME + 0.4, NAME + 4.4, t, 0.2, 0.3),
        textShadow: SHADOW, WebkitTextStroke: '3px rgba(0,0,0,0.6)',
        transform: `scale(${1.1 - 0.1 * smooth(NAME + 0.4, NAME + 0.8, t)})`,
      }}>
        OBSÉQUIOSITÉ
      </div>
      <div style={{
        position: 'absolute', top: 652, left: 60, right: 150, textAlign: 'center',
        fontFamily: SANS, fontSize: 38, lineHeight: 1.4, color: '#fff',
        opacity: fadeAlpha(NAME + 0.4, NAME + 4.4, t, 0.2, 0.3),
      }}>
        = DIRE CE QUE TU VEUX ENTENDRE
      </div>

      <div style={{
        position: 'absolute', bottom: 380, left: 0, right: 110, textAlign: 'center',
        fontFamily: SANS, fontSize: 16, color: 'rgba(255,255,255,0.6)', textShadow: SHADOW,
        opacity: smooth(0.5, 1, t) * (1 - smooth(END - 0.4, END, t)),
      }}>
        Scénario fictif · inspiré du documentaire ARTE « Intelligence artificielle, l'ultime invention humaine »
      </div>
    </>
  );
};

/** End card: the punchline, then subscribe. */
export const EndCard: React.FC<{t: number}> = ({t}) => {
  const a = smooth(END, END + 0.4, t);
  if (a <= 0) return null;
  const s = (d: number) => smooth(END + d, END + d + 0.35, t);
  return (
    <div style={{
      position: 'absolute', inset: 0, background: `rgba(6,12,24,${a * 0.9})`,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      fontFamily: SANS, color: '#fff', textShadow: SHADOW, paddingBottom: 200,
    }}>
      <div style={{fontSize: 30, letterSpacing: '0.16em', opacity: s(0.1) * 0.85}}>IL A DIT OUI 347 FOIS</div>
      <div style={{fontSize: 70, color: GOLD, textAlign: 'center', lineHeight: 1.1, marginTop: 18, opacity: s(0.1),
        transform: `scale(${1.2 - 0.2 * s(0.1)})`}}>
        ET TOI, TON IA<br />T'A DÉJÀ DIT NON ? 🤔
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
