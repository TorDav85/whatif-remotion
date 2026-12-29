import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, useDelayRender} from 'remotion';
import voice from './voice.json';
import {makeScene} from './scene';
import {Titles} from './Titles';

export function Horizon() {
  const {fps, width, height} = useVideoConfig(),
    frame = useCurrentFrame();
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const ref = useRef<HTMLCanvasElement>(null);
  const [handle] = useState(() => delayRender('Chargement du parc et de la Terre'));
  const [scene, setScene] = useState<Awaited<ReturnType<typeof makeScene>>>();
  useEffect(() => {
    let ended = false,
      dispose: (() => void) | undefined;
    makeScene(
      ref.current!,
      ['parc', 'terre'].map((id) => staticFile('horizon/' + id + '.glb')),
    )
      .then((s) => {
        if (ended) {
          s.dispose();
          return;
        }
        dispose = s.dispose;
        setScene(s);
      })
      .catch(cancelRender);
    return () => {
      ended = true;
      dispose?.();
    };
  }, [cancelRender]);
  useLayoutEffect(() => {
    if (scene) {
      scene.render(frame / fps);
      continueRender(handle);
    }
  }, [scene, frame, fps, continueRender, handle]);
  return (
    <AbsoluteFill style={{background: '#060917'}}>
      <canvas ref={ref} width={width} height={height} />
      <Titles t={frame / fps} />
      <Audio src={staticFile(voice.ambience)} />
      {voice.beats.map((b) => (
        <Sequence key={b.id} from={Math.round(b.start * fps)} durationInFrames={Math.ceil(b.duration * fps) + 1}>
          <Audio src={staticFile(b.audio)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
