import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import voice from './voice.json';
import {Scene3D, CUTS, nightAt} from './Scene3D';
import {Hud} from './Hud';
import {TextOverlay, EndCard} from './TextOverlay';

export const MarcIaOui: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;

  // Calcul de la visibilité selon les coupures (CUTS)
  const dip = Math.max(0, ...CUTS.map((c) => 1 - Math.min(1, Math.abs(t - c) / 0.12)));

  // 0 en soirée, 1 en pleine nuit : plus de contraste et une vignette violette
  const night = nightAt(t);

  return (
    <AbsoluteFill style={{background: '#000'}}>
      {/* Filtre de la scène basé sur la nuit */}
      <AbsoluteFill style={{filter: `saturate(${1 + 0.25 * night}) contrast(${1 + 0.1 * night})`}}>
        <ThreeCanvas width={width} height={height} linear={false} gl={{antialias: true}}>
          <Scene3D t={t} />
        </ThreeCanvas>
      </AbsoluteFill>

      {/* Vignette sombre basée sur la nuit */}
      <AbsoluteFill style={{background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, rgba(10,0,20,${0.55 * night}) 100%)`, pointerEvents: 'none'}} />

      {/* Fond noir selon dip */}
      <AbsoluteFill style={{background: '#000', opacity: dip, pointerEvents: 'none'}} />

      {/* Éléments UI et sonores */}
      <Hud t={t} />
      <TextOverlay t={t} />
      <EndCard t={t} />
      <Audio src={staticFile(voice.ambience)} volume={0.9} />

      {/* Séquences audio par beat */}
      {voice.beats.map((b) => (
        <Sequence key={b.id} from={Math.round(b.start * fps)} durationInFrames={Math.ceil(b.duration * fps) + 2}>
          <Audio src={staticFile(b.audio)} volume={1} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
