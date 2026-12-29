import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Horizon} from './Horizon';
import config from './timing.json';
registerRoot(() => (
  <Composition
    id="Horizon"
    component={Horizon}
    width={config.width}
    height={config.height}
    fps={config.fps}
    durationInFrames={config.fps * config.duration}
  />
));
