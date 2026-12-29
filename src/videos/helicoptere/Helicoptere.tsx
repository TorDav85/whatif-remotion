import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {smooth} from '../../core/animation';
import {dipAt} from '../../shared/ui/transitions';
import {Glitch, glitchAt, glitchStyle} from '../../shared/holo';
import {AUTOROT, CYCLIC, DISSYM, QUESTION, ROTOR, SPEED, Scene3D, THEME, TORQUE} from './Scene3D';
import {TextOverlay} from './TextOverlay';
import voiceData from './voice.json';

type Voice = {ambience: string; beats: {id: string; audio: string; start: number; duration: number}[]};
const voice = voiceData as Voice;
/** Sursaut de l'image au moment où le moteur se coupe. */
const GLITCHES: [number, number][] = [[AUTOROT - 0.05, AUTOROT + 0.5]];

export const Helicoptere: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const flash = t >= AUTOROT ? 0.3 * Math.exp(-(t - AUTOROT) * 5) : 0;
  const glitch = glitchAt(t, GLITCHES);
  // Changements de lieu : le rotor, la vue de dessus, la queue, puis la chute.
  const dip = dipAt([ROTOR, SPEED, DISSYM, CYCLIC, TORQUE, AUTOROT, QUESTION].map((at) => ({at, kind: 'dip' as const})), t, 0.16);
  return (
    <AbsoluteFill style={{background: THEME.bg}}>
      <AbsoluteFill style={glitchStyle(frame, glitch)}>
        <ThreeCanvas width={width} height={height} linear={false} flat gl={{antialias: true}}>
          <Scene3D t={t} frame={frame} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{background: '#dff8ff', opacity: flash, mixBlendMode: 'screen', pointerEvents: 'none'}} />
      <Glitch frame={frame} amount={glitch} theme={THEME} height={height} />
      <AbsoluteFill style={{background: THEME.bg, opacity: dip, pointerEvents: 'none'}} />
      <TextOverlay t={t} frame={frame} />
      {voice.ambience && <Audio src={staticFile(voice.ambience)} volume={0.85 * (1 - smooth(44.2, 45, t))} />}
      {voice.beats.map((beat) => (
        <Sequence key={beat.id} from={Math.round(beat.start * fps)} durationInFrames={Math.ceil(beat.duration * fps) + 2}>
          <Audio src={staticFile(beat.audio)} volume={1} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
