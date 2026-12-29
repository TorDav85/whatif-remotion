import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {FilmBlocs} from '../../blocs/remotion/FilmBlocs';
import {DansCetteVille, precharger} from './DansCetteVille';
import {DUREE, IPS} from './film';
import {ESSAIS} from './essais';
import {PLANS} from './plans';

const ESSAI = {essai: true}, PLANCHE = {planche: true};

const Essais: React.FC = () => <FilmBlocs programme="dans-cette-ville" options={ESSAI} precharger={precharger} />;
const Planche: React.FC = () => <FilmBlocs programme="dans-cette-ville" options={PLANCHE} precharger={precharger} />;

registerRoot(() => (
  <>
    <Composition id="DansCetteVille" component={DansCetteVille} width={1080} height={1920} fps={IPS} durationInFrames={DUREE} />
    <Composition id="DansCetteVilleEssais" component={Essais} width={1080} height={1920} fps={IPS} durationInFrames={Math.max(1, ESSAIS.length)} />
    <Composition id="DansCetteVillePlanche" component={Planche} width={1080} height={1920} fps={IPS} durationInFrames={Math.max(1, PLANS.length * 2)} />
  </>
));
