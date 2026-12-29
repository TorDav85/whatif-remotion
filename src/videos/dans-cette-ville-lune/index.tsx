import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {IPS} from '../../blocs/film';
import {FilmBlocs} from '../../blocs/remotion/FilmBlocs';
import {DansCetteVilleLune, precharger} from './DansCetteVilleLune';
import {DUREE} from './film';
import {PLANS} from './plans';

const PLANCHE = {planche: true};
const Planche: React.FC = () => <FilmBlocs programme="dans-cette-ville-lune" options={PLANCHE} precharger={precharger} />;

registerRoot(() => (
  <>
    <Composition id="DansCetteVilleLune" component={DansCetteVilleLune} width={1080} height={1920} fps={IPS} durationInFrames={DUREE} />
    <Composition id="DansCetteVilleLunePlanche" component={Planche} width={1080} height={1920} fps={IPS} durationInFrames={PLANS.length * 2} />
  </>
));
