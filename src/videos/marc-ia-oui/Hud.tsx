import React from 'react';
import {smooth} from '../../core/animation';
import {SERIF} from '../../shared/ui/tokens';
import {FIRST_YES, CHECK, DOPAMINE, WHY, NAME, WRONG, END, yesAt, hourAt} from './Scene3D';

const GOLD = '#F6E05E';

const STATES: [number, string][] = [
  [FIRST_YES, 'GÉNIAL 😍'],
  [CHECK, 'TU ES SÛR ? 🤔'],
  [DOPAMINE, 'ENCORE UN 🔁'],
  [WHY, 'RÉGLÉE POUR PLAIRE 🎯'],
  [NAME, 'OBSÉQUIOSITÉ ⚠️'],
  [WRONG, 'FAUX DÈS LA LIGNE 2 ❌'],
];

const formatHour = (h: number) => {
  const hour = Math.floor(h) % 24;
  const minutes = Math.floor((h % 1) * 60);
  return `${hour} h ${String(minutes).padStart(2, '0')}`;
};

export const HUD_TOP = 300;

export const Hud: React.FC<{t: number}> = ({t}) => {
  const alpha = smooth(FIRST_YES, FIRST_YES + 0.6, t) * (1 - smooth(END - 0.6, END, t));
  if (alpha <= 0) return null;

  const passed = STATES.filter(([at]) => t >= at);
  const currentState = passed.length ? passed[passed.length - 1][1] : '';
  const popScale = 1 + 0.18 * Math.max(0, ...passed.map(([at]) => 1 - Math.min(1, (t - at) / 0.8)));

  return (
    <div style={{
      position: 'absolute', top: HUD_TOP, left: 56, right: 176,
      fontFamily: SERIF, color: GOLD, opacity: alpha,
      textShadow: '0 2px 12px rgba(0,0,0,0.85)',
    }}>
      <div style={{fontSize: 21, letterSpacing: '0.18em', opacity: 0.8}}>OUI REÇUS</div>
      <div style={{fontSize: 84, fontWeight: 'bold', color: t >= WRONG ? '#FF6B6B' : '#fff', lineHeight: 1.05, transform: `scale(${popScale})`, transformOrigin: 'left center'}}>
        {yesAt(t).toLocaleString('fr-FR')}
      </div>
      <div style={{fontSize: 19, letterSpacing: '0.12em', opacity: 0.7, marginTop: 8}}>ÉTAT</div>
      <div style={{fontSize: 26, color: '#fff'}}>{currentState}</div>
      <div style={{marginTop: 14}}>
        <div style={{fontSize: 17, opacity: 0.7}}>HEURE</div>
        <div style={{fontSize: 30, color: '#fff', fontVariantNumeric: 'tabular-nums'}}>{formatHour(hourAt(t))}</div>
      </div>
    </div>
  );
};
