import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {z} from 'zod';
import {Root} from './RacineOrigine';
import {modeles} from './figurine/studio';
import {MarcVinyle, TOUR} from './remotion/MarcVinyle';

registerRoot(() => (
  <>
    <Composition id="MarcVinyle" component={MarcVinyle} width={1080} height={1350} fps={30} durationInFrames={TOUR}
      schema={z.object({modele: z.enum(modeles)})} defaultProps={{modele: 'Marc-basket'}} />
    <Root />
  </>
));
