import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import voice from './voice.json';
import {Scene3D, CUTS, altitudeAt} from './Scene3D';
import {Hud} from './Hud';
import {TextOverlay, EndCard} from './TextOverlay';

export const MarcGravite: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;

  // Calcul de la visibilité selon les coupures (CUTS)
  const dip = Math.max(0, ...CUTS.map((c) => 1 - Math.min(1, Math.abs(t - c) / 0.12)));

  // Calcul de l'altitude normalisée (0 au sol, 1 vers 100 km)
  const high = Math.min(1, Math.log10(1 + altitudeAt(t) / 1000) / 2);

  return (
    <AbsoluteFill style={{background: '#000'}}>
      {/* Filtre de la scène basé sur l'altitude */}
      <AbsoluteFill style={{filter: `saturate(${1 - 0.15 * high}) contrast(${1 + 0.12 * high})`}}>
        <ThreeCanvas width={width} height={height} linear={false} gl={{antialias: true}}>
          <Scene3D t={t} />
        </ThreeCanvas>
      </AbsoluteFill>

      {/* Vignette sombre qui grandit avec l'altitude */}
      <AbsoluteFill style={{background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,10,${0.45 * high}) 100%)`, pointerEvents: 'none'}} />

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
