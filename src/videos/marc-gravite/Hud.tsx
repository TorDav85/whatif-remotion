import React from 'react';
import {smooth} from '../../core/animation';
import {SERIF} from '../../shared/ui/tokens';
import {LET_GO, HUD_END, KEYS, altitudeAt, realTimeAt, temperatureAt, airAt} from './Scene3D';

const GOLD = '#F6E05E';

const LIKE: [number, string][] = [
  [0, 'LE TROTTOIR'],
  [9.2, 'LA TOUR EIFFEL 🗼'],
  [14.0, 'UN PARACHUTISTE 🪂'],
  [19.4, "LA MOITIÉ DE L'AIR"],
  [24.8, "L'EVEREST 🏔️"],
  [29.6, 'UN AVION DE LIGNE ✈️'],
  [35.2, "LA LIMITE D'ARMSTRONG 🫧"],
  [40.6, "L'ESPACE 🚀"],
];

const formatAltitude = (m: number) =>
  m < 1000 ? `${Math.round(m).toLocaleString('fr-FR')} m` : `${(m / 1000).toLocaleString('fr-FR', {minimumFractionDigits: 1, maximumFractionDigits: 1})} km`;

const formatClock = (s: number) => `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;

const formatAir = (p: number) => (p >= 1 ? `${Math.round(p)} %` : p >= 0.01 ? `${p.toLocaleString('fr-FR', {maximumFractionDigits: 2})} %` : '≈ 0 %');

export const HUD_TOP = 300;

export const Hud: React.FC<{t: number}> = ({t}) => {
  const alpha = smooth(LET_GO, LET_GO + 0.6, t) * (1 - smooth(HUD_END - 0.6, HUD_END, t));
  if (alpha <= 0) return null;

  const like = LIKE.filter(([at]) => t >= at).pop()?.[1] ?? '';
  const pop = Math.max(0, ...KEYS.slice(1).map(([at]) => (t >= at ? 1 - Math.min(1, (t - at) / 0.8) : 0)));

  return (
    <div style={{
      position: 'absolute', top: HUD_TOP, left: 56, right: 176,
      fontFamily: SERIF, color: GOLD, opacity: alpha,
      textShadow: '0 2px 12px rgba(0,0,0,0.85)',
    }}>
      <div style={{fontSize: 21, letterSpacing: '0.18em', opacity: 0.8}}>ALTITUDE</div>
      <div style={{fontSize: 84, fontWeight: 'bold', color: '#fff', lineHeight: 1.05, transform: `scale(${1 + 0.18 * pop})`, transformOrigin: 'left center'}}>
        {formatAltitude(altitudeAt(t))}
      </div>
      <div style={{fontSize: 19, letterSpacing: '0.12em', opacity: 0.7, marginTop: 8}}>PALIER</div>
      <div style={{fontSize: 26, color: '#fff'}}>{like}</div>
      <div style={{display: 'flex', gap: 28, marginTop: 14}}>
        {[
          ['TEMPS', formatClock(realTimeAt(t))],
          ['TEMP.', `${Math.round(temperatureAt(t))} °C`.replace('-', '−')],
          ['AIR', formatAir(airAt(t))],
        ].map(([label, value]) => (
          <div key={label}>
            <div style={{fontSize: 17, opacity: 0.7}}>{label}</div>
            <div style={{fontSize: 30, color: '#fff', fontVariantNumeric: 'tabular-nums'}}>{value}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
