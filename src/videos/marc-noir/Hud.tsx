import React from 'react';
import {smooth} from '../../core/animation';
import {SERIF} from '../../shared/ui/tokens';
import {BLUR, DAWN, DAZZLE, END, EYE, GLASSES, GRAY, NIGHT, OWL, OWL_NIGHT, PHONE, POWER_OFF, PUNCH, VIEW_MARC, dawnAt} from './Scene3D';

const GOLD = '#F6E05E';
const NIGHT_BLUE = '#9EC5FF';
const SUN = '#FFB347';

/** Same safe zone as the other Marc videos: below the app tabs, left of the buttons. */
export const HUD_TOP = 300;

const two = (n: number) => String(Math.floor(n)).padStart(2, '0');
const clock = (h: number) => `${two(h % 24)} h ${two((h % 1) * 60)}`;

const clockAt = (t: number) => {
  if (t < DAWN) return clock(0 + Math.min(0.4, (t - NIGHT) / 120));
  if (t < DAZZLE) return clock(6.83 + 0.17 * dawnAt(t));
  if (t < GLASSES) return '07 h 05';
  if (t < OWL) return '08 h 30';
  if (t < OWL_NIGHT) return '14 h 00';
  if (t < PUNCH) return '02 h 00';
  return '06 h 55';
};

/** Illuminance in lux (orders of magnitude): lamp, moonlight through the window, sunrise, full sun. */
const luxAt = (t: number) => {
  if (t < POWER_OFF) return 150;
  if (t < DAWN) return 0.1;
  if (t < DAZZLE) return Math.pow(10, -1 + 6 * dawnAt(t));
  if (t < OWL) return 100000;
  if (t < OWL_NIGHT) return 100000;
  if (t < PUNCH) return 0.1;
  return 2000;
};
const fmtLux = (l: number) => (l < 1 ? l.toFixed(1).replace('.', ',') : Math.round(l).toLocaleString('fr-FR').replace(/ | /g, ' '));

const statAt = (t: number): [string, string, string?] | null => {
  if (t < POWER_OFF) return null;
  if (t < VIEW_MARC) return ['VISION DE JULIEN', '≈ 0 %'];
  if (t < PHONE) return ['VISION DE MARC', '100 %'];
  if (t < EYE) return ['SES YEUX', 'REFLET VERT', 'comme un chat'];
  if (t < GRAY) return null;
  if (t < BLUR) return ['COULEURS', '0 %'];
  if (t < DAWN) return ['NETTETÉ', '÷ 10', 'acuité 20/200'];
  if (t < DAZZLE) {
    const k = Math.pow(10, 6 * dawnAt(t));
    return ['× PLEINE LUNE', Math.round(k).toLocaleString('fr-FR').replace(/ | /g, ' ')];
  }
  if (t < GLASSES) return ['BÂTONNETS', 'SATURÉS'];
  if (t < OWL) return ['PROTECTION', 'VERRES TRÈS FONCÉS'];
  if (t < PUNCH) return ['RYTHME', t < OWL_NIGHT ? 'DORT LE JOUR' : 'VIT LA NUIT'];
  return null;
};

export const Hud: React.FC<{t: number}> = ({t}) => {
  const hidden = t >= EYE && t < GRAY;
  const alpha = smooth(NIGHT + 0.3, NIGHT + 0.9, t) * (1 - smooth(END - 0.4, END, t)) * (hidden ? 0 : 1);
  if (alpha <= 0) return null;
  const lux = luxAt(t);
  const stat = statAt(t);
  const bright = lux > 1000;
  return (
    <div style={{
      position: 'absolute', top: HUD_TOP, left: 56, right: 176,
      fontFamily: SERIF, color: GOLD, opacity: alpha,
      textShadow: '0 2px 12px rgba(0,0,0,0.85)',
    }}>
      <div style={{fontSize: 21, letterSpacing: '0.18em', opacity: 0.8}}>HEURE</div>
      <div style={{fontSize: 52, fontWeight: 'bold', color: '#fff', lineHeight: 1.05, fontVariantNumeric: 'tabular-nums'}}>{clockAt(t)}</div>
      <div style={{marginTop: 8, fontSize: 19, letterSpacing: '0.12em', opacity: 0.7}}>LUMIÈRE</div>
      <div style={{fontSize: 40, fontWeight: 'bold', color: bright ? SUN : NIGHT_BLUE, lineHeight: 1.05, fontVariantNumeric: 'tabular-nums'}}>{fmtLux(lux)} lux</div>
      {stat && (
        <div style={{marginTop: 10}}>
          <div style={{fontSize: 19, letterSpacing: '0.12em', opacity: 0.7}}>{stat[0]}</div>
          <div style={{fontSize: stat[1].length > 10 ? 40 : 60, fontWeight: 'bold', color: '#fff', lineHeight: 1.05, fontVariantNumeric: 'tabular-nums'}}>{stat[1]}</div>
          {stat[2] && <div style={{fontSize: 22, color: GOLD, marginTop: 4}}>{stat[2]}</div>}
        </div>
      )}
    </div>
  );
};
