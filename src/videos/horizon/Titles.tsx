import React from 'react';
import {AbsoluteFill} from 'remotion';
import {diameterMm, soundMm, elapsed, smooth, fall} from './math';

const cream = '#fff8e9',
  amber = '#ffcb6b';
const captions: [number, number, string][] = [
  [0.08, 2.38, 'Si un trou noir apparaissait|dans ce parc,'],
  [2.4, 4.27, 'tu entendrais quoi ?'],
  [4.5, 5.63, 'Regarde bien.'],
  [5.66, 8.26, 'Il fait à peine|deux centimètres de diamètre.'],
  [8.52, 11.67, 'Pourtant, il pèse autant|que la Terre entière.'],
  [12.98, 15.46, 'Toi, tu es à|cinquante mètres,'],
  [15.48, 16.91, 'au bout de l’allée.'],
  [16.97, 19.94, 'On ralentit la scène|un million de fois.'],
  [20.95, 22.26, 'Tu vois cette feuille ?'],
  [22.29, 23.61, 'Elle tombe de côté.'],
  [23.65, 25.13, 'Et toi aussi.'],
  [25.4, 27.28, 'Le bord le plus proche|tombe plus vite.'],
  [27.31, 29.3, 'La feuille se déchire.'],
  [30, 31.52, 'En vingt microsecondes|à peine,'],
  [31.54, 33.48, 'tu as traversé toute l’allée.'],
  [34.59, 35.87, 'Et le bruit ?'],
  [35.9, 37.68, 'Dans l’air, il aurait parcouru'],
  [37.7, 39.73, 'sept millimètres.'],
];
const decimal = (n: number, p = 1) => n.toFixed(p).replace('.', ',');
const align: React.CSSProperties = {position: 'absolute', width: '100%', textAlign: 'center'};
const shadow = '0 4px 20px #000b, 0 2px 6px #0009';
function Wave({t}: {t: number}) {
  const k = smooth(35.62, 38.3, t),
    x = 172 + soundMm * 94 * k;
  return (
    <svg viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, opacity: smooth(34.15, 34.8, t)}}>
      <defs>
        <radialGradient id="wave">
          <stop stopColor="#ffa346" stopOpacity=".02" />
          <stop offset="1" stopColor="#ffa346" stopOpacity=".19" />
        </radialGradient>
        <linearGradient id="bar">
          <stop stopColor="#f75b28" />
          <stop offset="1" stopColor="#ffde91" />
        </linearGradient>
      </defs>
      {[1, 0.75, 0.49, 0.25].map((f) => (
        <circle
          key={f}
          cx="172"
          cy="971"
          r={Math.max(0.01, (x - 172) * f)}
          stroke={amber}
          strokeOpacity={0.6 * f}
          strokeWidth={2.6}
          fill="url(#wave)"
        />
      ))}
      <line x1="172" y1="971" x2={x} y2="971" stroke="url(#bar)" strokeWidth="9" />
      <circle cx="172" cy="971" r="13" fill={cream} />
      <circle cx={x} cy="971" r="12" fill={amber} />
      {Array.from({length: 41}, (_, i) => (
        <line
          key={i}
          x1={172 + i * 18.8}
          x2={172 + i * 18.8}
          y1="1018"
          y2={i % 5 === 0 ? 1080 : 1042}
          stroke={i * 18.8 <= x - 172 ? cream : '#686878'}
          strokeWidth={i % 5 === 0 ? 4 : 2}
        />
      ))}
      {Array.from({length: 9}, (_, i) => (
        <text key={i} x={172 + 94 * i} y={1144} textAnchor="middle" fill={cream} fontSize={39} fontFamily="Consolas">
          {i}
        </text>
      ))}
      <text x="540" y="1268" textAnchor="middle" fill={amber} letterSpacing="7" fontSize="31" fontWeight={700}>
        MILLIMÈTRES
      </text>
    </svg>
  );
}

export function Titles({t}: {t: number}) {
  const cap = captions.find(([a, b]) => t >= a && t < b);
  const end = t >= 33.05,
    timer = elapsed(t) * 1e6;
  const [start, label, value]: [number, string, string] =
    t < 4.4
      ? [0, 'PARIS  /  FICTION', 'UN TROU NOIR']
      : t < 8.4
        ? [4.4, 'DIAMÈTRE DE L’HORIZON', decimal(diameterMm) + ' mm']
        : t < 12.85
          ? [8.4, 'MÊME MASSE', 'UNE TERRE']
          : t < 16.93
            ? [12.85, 'DISTANCE AU DÉPART', '50 m']
            : t < 20.85
              ? [16.93, 'RALENTI', '× 1 000 000']
              : t < 25.35
                ? [20.85, 'CHUTE LIBRE', decimal(fall.at(elapsed(t)).r) + ' m']
                : t < 29.88
                  ? [25.35, 'GRAVITÉ', 'EFFET DE MARÉE']
                  : t < 34.35
                    ? [29.88, 'TEMPS ÉCOULÉ', decimal(timer, 2) + ' µs']
                    : [34.35, 'LE SON EN 19,66 µs', t < 36 ? '?' : decimal(soundMm * smooth(35.62, 38.3, t)) + ' mm'];
  const enter = smooth(start, start + 0.32, t);
  const ruler = smooth(4.76, 5.56, t) * (1 - smooth(7.84, 8.25, t));
  return (
    <AbsoluteFill
      style={{
        fontFamily: 'Arial, sans-serif',
        color: cream,
        background: 'linear-gradient(180deg,#050917b8 0%,#06081466 19%,transparent 34%,transparent 58%,#120c1680 73%,#080613bc 100%)',
        opacity: 1 - smooth(39.72, 40, t),
      }}
    >
      {end && <Wave t={t} />}
      <div style={{...align, top: (end ? 380 : 148) + 20 * (1 - enter), opacity: start === 0 ? 1 : enter, textShadow: shadow}}>
        <div style={{fontSize: 35, letterSpacing: 6, fontWeight: 800, color: amber}}>{label}</div>
        <div
          style={{
            fontFamily: 'Impact, "Arial Black", sans-serif',
            fontSize: value.length > 12 ? 109 : value.length > 9 ? 124 : end ? 205 : 150,
            lineHeight: 1.16,
            letterSpacing: 1,
            marginTop: 8,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {value}
        </div>
      </div>
      {ruler > 0 && (
        <svg viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, opacity: ruler, filter: 'drop-shadow(0 2px 5px #361606)'}}>
          <path d="M235 1258 V1300 H845 V1258" fill="none" stroke={cream} strokeWidth={4} />
          {Array.from({length: 17}, (_, i) => (
            <path
              key={i}
              d={`M${235 + (610 * (i + 1)) / diameterMm} 1300 v-${(i + 1) % 5 === 0 ? 33 : 15}`}
              stroke={cream}
              strokeWidth={3}
            />
          ))}
        </svg>
      )}
      {t >= 16.93 && t < 29.88 && (
        <div
          style={{
            ...align,
            top: 1238,
            fontFamily: 'Consolas,monospace',
            fontWeight: 700,
            fontSize: 46,
            letterSpacing: 2,
            textShadow: shadow,
          }}
        >
          <span style={{color: amber}}>+ </span>
          {decimal(timer, 2)} µs
        </div>
      )}
      {cap && (
        <div
          style={{
            ...align,
            top: 1390 + (cap[2].includes('|') ? 0 : 34),
            transform: 'translateY(' + 10 * (1 - smooth(cap[0], cap[0] + 0.13, t)) + 'px)',
            fontSize: 57,
            fontWeight: 900,
            lineHeight: 1.13,
            textShadow: shadow,
            letterSpacing: -1.6,
            WebkitTextStroke: '1px currentColor',
          }}
        >
          {cap[2].split('|').map((line, i) => (
            <div key={line} style={{color: i === 1 || cap[0] === 37.7 ? amber : cream}}>
              {line}
            </div>
          ))}
        </div>
      )}
      {t > 33.95 && (
        <div style={{...align, top: 1620, fontSize: 32, color: '#d8cfcd', opacity: smooth(34.4, 35, t)}}>
          Estimation dans l’air au repos à 20 °C
        </div>
      )}
    </AbsoluteFill>
  );
}
