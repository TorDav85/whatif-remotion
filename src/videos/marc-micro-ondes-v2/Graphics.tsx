import React from 'react';
import {AbsoluteFill} from 'remotion';
import {smooth} from '../../core/animation';
import {burst, heat, seconds, START, STOP} from './clock';
const titles: [number, number, string, string?][] = [
  [0.09, 1.8, 'Et si Julien', 'enfermait Marc'],
  [1.81, 3.78, 'dans un micro-ondes', 'géant ?'],
  [3.94, 5.25, 'Trente secondes.'],
  [5.26, 7.56, 'Juste le temps de', 'réchauffer son café.'],
  [7.89, 9.79, 'Le plateau se met', 'à tourner.'],
  [9.8, 11.67, 'Marc aussi.'],
  [11.94, 15.46, 'Les ondes rebondissent', 'sur les parois en métal.'],
  [16.5, 18.86, 'Elles agitent', 'les molécules d’eau.'],
  [18.88, 20.9, 'Et ça chauffe.'],
  [21.37, 22.69, 'Le problème,'],
  [22.7, 25.39, 'c’est que Marc aussi', 'contient beaucoup d’eau.'],
  [26, 28.92, 'Et dans sa poche,', 'il a oublié un truc.'],
  [30, 31.09, 'Ses clés !'],
  [31.1, 33.25, 'Ça fait des étincelles !'],
  [33.66, 35.42, 'Marc pousse la porte.'],
  [35.44, 36.57, 'Dès qu’elle s’ouvre,'],
  [36.59, 38.69, 'la sécurité', 'coupe les ondes.'],
  [39.05, 40.11, 'Marc sort,'],
  [40.13, 41.51, 'regarde Julien,'],
  [41.53, 42.96, 'et lui demande…'],
  [43, 44.1, '« Ton café…'],
  [44.12, 46, 'tu comptais', 'le mettre quand ? »'],
];
const white = '#fff7e6',
  yellow = '#ffcf4c',
  mint = '#7effde',
  ink = '#10182a';
const textShadow = '0 4px 0 #11192c, 0 6px 12px #080911a8';
const impact = 'Impact, Arial Black, sans-serif';
const centered: React.CSSProperties = {position: 'absolute', width: '100%', textAlign: 'center'};
export function Graphics({t}: {t: number}) {
  const line = titles.find(([from, to]) => t >= from && t < to);
  const remaining = seconds(t),
    stopped = t >= STOP;
  const color = stopped ? mint : remaining < 7 ? '#ff7755' : remaining < 15 ? yellow : mint;
  const flash = Math.max(0, 1 - Math.abs(t - 16.45) * 6, 1 - Math.abs(t - 21.24) * 8, 1 - Math.abs(t - STOP) * 9);
  return (
    <AbsoluteFill style={{fontFamily: 'Arial, sans-serif', color: white}}>
      <AbsoluteFill
        style={{background: 'radial-gradient(ellipse at center,transparent 36%,rgba(224,51,10,' + heat(t) * 0.32 + ') 100%)'}}
      />
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg,#071324ba,rgba(8,15,37,.44) 13%,transparent 32%,transparent 59%,rgba(5,11,30,.61) 79%,#0a1429c4)',
        }}
      />
      <AbsoluteFill style={{background: '#c5faff', opacity: 0.39 * flash + burst(t) * 0.038 * (1 + Math.sin(24 * t))}} />
      {t < 3.86 && (
        <div
          style={{
            ...centered,
            top: 130,
            transform: 'rotate(-3deg) scale(' + (1 + 0.037 * Math.sin(t * 5) * Math.exp(-t)) + ')',
            fontFamily: impact,
            textShadow: '0 8px 0 #112038, 0 12px 19px #102035b0',
            lineHeight: 0.99,
            WebkitTextStroke: '10px #112038',
            paintOrder: 'stroke fill',
            opacity: 1 - smooth(3.55, 3.86, t),
          }}
        >
          <div style={{fontSize: 125}}>MARC AU</div>
          <div style={{fontSize: 143, color: yellow}}>MICRO-ONDES</div>
        </div>
      )}
      {t > START + 0.52 && t < 39 && (
        <div style={{...centered, top: 120, opacity: smooth(START + 0.52, 7.75, t) * (1 - smooth(38.56, 39, t))}}>
          <div
            style={{
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '8px 37px 24px',
              background: '#061226ed',
              borderRadius: 32,
              border: '4px solid #fff4d85c',
              boxShadow: '0 8px 18px #13122355',
              color,
            }}
          >
            <div
              style={{
                fontFamily: 'Consolas, monospace',
                fontWeight: 900,
                fontSize: 96,
                letterSpacing: 2,
                lineHeight: 1.04,
                textShadow: '0 0 20px ' + color + '50',
              }}
            >
              {stopped ? 'STOP' : '00:' + String(remaining).padStart(2, '0')}
            </div>
            <div style={{display: 'flex', gap: 3}}>
              {Array.from({length: 30}, (_, i) => (
                <div key={i} style={{width: 7, height: 14, background: i < remaining ? color : '#354562'}} />
              ))}
            </div>
          </div>
        </div>
      )}
      {t > 16.45 && t < 21.24 && (
        <div style={{...centered, top: 400, color: mint, fontSize: 86, fontFamily: impact, textShadow, opacity: smooth(16.45, 16.9, t)}}>
          H₂O
        </div>
      )}
      {line && (
        <div
          style={{
            ...centered,
            top: line[3] ? 1384 : 1427,
            fontWeight: 900,
            fontSize: line[0] === 30 ? 95 : 69,
            letterSpacing: -1.3,
            transform: 'translateY(' + 15 * (1 - smooth(line[0], line[0] + 0.13, t)) + 'px)',
            lineHeight: 1.13,
            textShadow,
            WebkitTextStroke: '10px ' + ink,
            paintOrder: 'stroke fill',
          }}
        >
          <div style={{color: line[3] ? white : yellow}}>{line[2]}</div>
          {line[3] && <div style={{color: t >= 43 ? mint : yellow}}>{line[3]}</div>}
        </div>
      )}
      {t < 4 && (
        <div style={{...centered, top: 1638, fontWeight: 700, fontSize: 31, letterSpacing: 3, textShadow, opacity: 1 - smooth(3.4, 4, t)}}>
          FICTION · NE PAS REPRODUIRE
        </div>
      )}
      {t >= 46 && (
        <div
          style={{
            ...centered,
            top: 1390,
            fontFamily: impact,
            fontSize: 104,
            color: mint,
            textShadow,
            transform: 'rotate(-4deg) scale(' + (0.86 + 0.14 * smooth(46, 46.13, t)) + ')',
            WebkitTextStroke: '10px ' + ink,
            paintOrder: 'stroke fill',
          }}
        >
          TOUJOURS FROID.
        </div>
      )}
      <AbsoluteFill style={{background: '#080f1c', opacity: smooth(47.48, 48, t)}} />
    </AbsoluteFill>
  );
}
