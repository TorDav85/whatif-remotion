import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {smooth} from '../../core/animation';
import {Scene3D, THEME} from './Scene3D';
import {TextOverlay} from './TextOverlay';
import voiceData from './voice.json';

type Voice = {ambience: string; beats: {id: string; audio: string; start: number; duration: number}[]};
const voice = voiceData as Voice;

/** TikTok cut: no fade-in, hard cuts only, the first frame is already the full image. */
export const PouleOeuf: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{background: THEME.bg}}>
      <ThreeCanvas width={width} height={height} linear={false} flat gl={{antialias: true}}>
        <Scene3D t={t} frame={frame} />
      </ThreeCanvas>
      <TextOverlay t={t} frame={frame} />
      {voice.ambience && <Audio src={staticFile(voice.ambience)} volume={0.85 * (1 - smooth(30.3, 31, t))} />}
      {voice.beats.map((beat) => (
        <Sequence key={beat.id} from={Math.round(beat.start * fps)} durationInFrames={Math.ceil(beat.duration * fps) + 2}>
          <Audio src={staticFile(beat.audio)} volume={1} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
