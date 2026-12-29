import React from 'react';
import {AbsoluteFill, Composition, registerRoot} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Scene3D} from './Scene3D';

const Cover = () => (
  <AbsoluteFill style={{background: '#132a44', fontFamily: 'Impact, Arial Black, sans-serif', color: '#fff8e4', textAlign: 'center'}}>
    <ThreeCanvas width={1080} height={1920} gl={{antialias: true}} linear={false}>
      <Scene3D t={13.57} />
    </ThreeCanvas>
    <AbsoluteFill style={{background: 'linear-gradient(180deg,#07152ade 0%,transparent 34%,transparent 60%,#071326da 95%)'}} />
    <div
      style={{
        position: 'absolute',
        top: 116,
        width: '100%',
        transform: 'rotate(-4deg)',
        lineHeight: 1,
        textShadow: '0 10px 0 #111b31,0 16px 21px #10192f9e',
        WebkitTextStroke: '15px #101b32',
        paintOrder: 'stroke fill',
      }}
    >
      <div style={{fontSize: 153}}>MARC AU</div>
      <div style={{fontSize: 158, color: '#ffcd42'}}>MICRO-ONDES</div>
    </div>
    <div style={{position: 'absolute', bottom: 265, width: '100%', transform: 'rotate(3deg)'}}>
      <span
        style={{
          fontFamily: 'Consolas, monospace',
          fontWeight: 900,
          fontSize: 145,
          letterSpacing: 4,
          color: '#79ffdf',
          background: '#061620',
          padding: '8px 48px',
          border: '6px solid #61beaf',
          borderRadius: 36,
          textShadow: '0 0 25px #21f3a955',
        }}
      >
        00:30
      </span>
    </div>
  </AbsoluteFill>
);

registerRoot(() => <Composition id="CouvertureMarc" component={Cover} fps={30} width={1080} height={1920} durationInFrames={1} />);
