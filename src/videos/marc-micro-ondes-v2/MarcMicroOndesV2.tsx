import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Scene3D} from './Scene3D';
import {Graphics} from './Graphics';
import voice from './voice.json';
export function MarcMicroOndesV2() {
  const {fps, width, height} = useVideoConfig(),
    t = useCurrentFrame() / fps;
  return (
    <AbsoluteFill style={{background: '#05101e'}}>
      <ThreeCanvas width={width} height={height} gl={{antialias: true}} linear={false}>
        <Scene3D t={t} />
      </ThreeCanvas>
      <Graphics t={t} />
      <Audio src={staticFile(voice.ambience)} />
      {voice.beats.map((b) => (
        <Sequence key={b.id} from={Math.round(b.start * fps)} durationInFrames={Math.ceil(b.duration * fps) + 1}>
          <Audio src={staticFile(b.audio)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
