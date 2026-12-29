import React from 'react';
import {smooth} from '../../core/animation';
import {SERIF} from '../../shared/ui/tokens';
import {BOTS_IN, BUY, CLIMB, JULIEN, OPEN, PUNCH, followersAt, viewsAt} from './Scene3D';

const GOLD = '#F6E05E';

/** Same safe zone as the other Marc videos: below the app tabs, left of the buttons. */
export const HUD_TOP = 300;

const fr = (n: number) => Math.round(n).toLocaleString('fr-FR');

const statAt = (t: number): [string, string, string?] | null => {
  if (t < OPEN) return ['VUES', fr(viewsAt(t)), '365 VIDÉOS · 1 PAR JOUR'];
  if (t >= BUY && t < JULIEN) return ['ABONNÉS', fr(followersAt(t)), t >= BOTS_IN[1] ? 'VUES : 12' : undefined];
  if (t >= CLIMB && t < PUNCH + 1.2) return ['VUES', fr(viewsAt(t)), 'MÊME VIDÉO · NOUVEAU DÉBUT'];
  return null;
};

export const Hud: React.FC<{t: number}> = ({t}) => {
  const stat = statAt(t);
  if (!stat) return null;
  const alpha = smooth(4.6, 5.0, t) * (1 - smooth(PUNCH + 0.8, PUNCH + 1.2, t));
  if (alpha <= 0) return null;
  return (
    <div style={{
      position: 'absolute', top: HUD_TOP, left: 56, right: 176,
      fontFamily: SERIF, color: GOLD, opacity: alpha,
      textShadow: '0 2px 12px rgba(0,0,0,0.85)',
    }}>
      <div style={{fontSize: 21, letterSpacing: '0.18em', opacity: 0.8}}>{stat[0]}</div>
      <div style={{fontSize: 60, fontWeight: 'bold', color: '#fff', lineHeight: 1.05, fontVariantNumeric: 'tabular-nums'}}>{stat[1]}</div>
      {stat[2] && <div style={{fontSize: 24, marginTop: 4}}>{stat[2]}</div>}
    </div>
  );
};
