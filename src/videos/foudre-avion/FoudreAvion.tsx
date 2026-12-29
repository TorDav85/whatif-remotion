import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {smooth} from '../../core/animation';
import {dipAt} from '../../shared/ui/transitions';
import {Glitch, glitchAt, glitchStyle} from '../../shared/holo';
import {BOOM, DURATION, FUEL, POWER, SKIN, STRIKE, Scene3D, THEME, flashAt} from './Scene3D';
import {TextOverlay} from './TextOverlay';
import voiceData from './voice.json';

type Voice = {ambience: string; beats: {id: string; audio: string; start: number; duration: number}[]};
const voice = voiceData as Voice;
/** Short glitch bursts: the strike of the hook and the 1963 blast. */
const GLITCHES: [number, number][] = [[STRIKE - 0.05, STRIKE + 0.3], [BOOM - 0.05, BOOM + 0.45]];

export const FoudreAvion: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const glitch = glitchAt(t, GLITCHES);
  // Changes of place or time: the channel on its own, back to the flight, the 1963 archive.
  const dip = dipAt([POWER, SKIN, FUEL].map((at) => ({at, kind: 'dip' as const})), t, 0.18);
  return (
    <AbsoluteFill style={{background: THEME.bg}}>
      <AbsoluteFill style={glitchStyle(frame, glitch)}>
        <ThreeCanvas width={width} height={height} linear={false} flat gl={{antialias: true}}>
          <Scene3D t={t} frame={frame} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{background: '#dfe8ff', opacity: flashAt(t), mixBlendMode: 'screen', pointerEvents: 'none'}} />
      <Glitch frame={frame} amount={glitch} theme={THEME} height={height} />
      <AbsoluteFill style={{background: THEME.bg, opacity: dip, pointerEvents: 'none'}} />
      <TextOverlay t={t} frame={frame} />
      {voice.ambience && <Audio src={staticFile(voice.ambience)} volume={0.85 * (1 - smooth(DURATION - 0.8, DURATION, t))} />}
      {voice.beats.map((beat) => (
        <Sequence key={beat.id} from={Math.round(beat.start * fps)} durationInFrames={Math.ceil(beat.duration * fps) + 2}>
          <Audio src={staticFile(beat.audio)} volume={1} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
