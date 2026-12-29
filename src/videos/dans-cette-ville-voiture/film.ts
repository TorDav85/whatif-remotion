import {declarerFilm, type Plan as PlanDe} from '../../blocs/film';
import type {Mots} from '../../blocs/montage';
import {creerMonde, type Lieu, type Monde} from './monde';
import mots from './mots.json';
import {PLANS} from './plans';

export type Plan = PlanDe<Monde, Lieu>;
export const {duree: DUREE} = declarerFilm<Lieu, Monde>({nom: 'dans-cette-ville-voiture', mots: mots as Mots, plans: PLANS, creer: creerMonde});
