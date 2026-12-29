import React from 'react';
import {prechargerModeles} from '../../blocs/decors/ville';
import {FilmBlocs, type FilmBlocsProps} from '../../blocs/remotion/FilmBlocs';
import {sousTitres, type Mots} from '../../blocs/montage';
import './film';
import mots from './mots.json';

export const precharger = () => prechargerModeles('ville');
const ST = sousTitres(mots as Mots);

export const DansCetteVilleVoiture: React.FC<Partial<FilmBlocsProps>> = ({bande = 'dans-cette-ville-voiture/bande.wav'}) => (
  <FilmBlocs programme="dans-cette-ville-voiture" precharger={precharger} sousTitres={ST} bande={bande || undefined} />
);
