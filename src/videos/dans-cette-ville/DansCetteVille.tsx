import React from 'react';
import {prechargerModeles} from '../../blocs/decors/ville';
import {FilmBlocs, type FilmBlocsProps} from '../../blocs/remotion/FilmBlocs';
import {sousTitres, type Mots} from '../../blocs/montage';
import './film';
import mots from './mots.json';

export const precharger = () => prechargerModeles('ville', 'chez-marc');
const ST = sousTitres(mots as Mots);

export const DansCetteVille: React.FC<Partial<FilmBlocsProps>> = ({bande = 'dans-cette-ville/bande.wav'}) => (
  <FilmBlocs programme="dans-cette-ville" precharger={precharger} sousTitres={ST} bande={bande || undefined} />
);
