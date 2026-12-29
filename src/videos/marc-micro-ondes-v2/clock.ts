import {smooth} from '../../core/animation';
export const START = 6.8,
  STOP = 35.88;
export const power = (t: number) => t >= START && t < STOP;
export const seconds = (t: number) => Math.max(1, Math.ceil(30 - Math.max(0, Math.min(t, STOP) - START)));
export const door = (t: number) => 1 - smooth(2.42, 3.17, t) + smooth(STOP, 36.85, t);
export const spin = (t: number) => (Math.PI * 2 * Math.max(0, Math.min(t, STOP) - START)) / 7;
export const heat = (t: number) => smooth(20.3, 25.9, t) * (1 - smooth(38, 45, t));
export const burst = (t: number) => smooth(30.66, 30.85, t) * (1 - smooth(33.37, 33.65, t));
export const press = (t: number) => smooth(6.39, 6.78, t) * (1 - smooth(6.86, 7.23, t));
export const onPlate = 0.415;
export const walkOut = (t: number) => smooth(38.7, 40.93, t);
export const forward = (t: number) => smooth(33.68, 35.88, t);
export const marcYaw = (t: number) =>
  Math.PI + spin(Math.min(t, 34.8)) + 0.14 * Math.sin(t * 2) * (1 - smooth(5.5, 6.8, t)) + 1.01 * smooth(40.85, 42.45, t);
