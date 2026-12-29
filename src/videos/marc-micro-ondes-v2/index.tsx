import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {MarcMicroOndesV2} from './MarcMicroOndesV2';
import config from './timing.json';
registerRoot(() => (
  <Composition
    id="MarcMicroOndesV2"
    component={MarcMicroOndesV2}
    width={config.width}
    height={config.height}
    fps={config.fps}
    durationInFrames={config.fps * config.duration}
  />
));
