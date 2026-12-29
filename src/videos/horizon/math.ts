import {makeFall, schwarzschildRadius} from '../../core/physics';
import original from '../whatif/timeline.json';

export const {massKg, startDistanceM, slowFactor} = original.hole;
export const fall = makeFall(massKg, startDistanceM);
export const diameterMm = 2000 * schwarzschildRadius(massKg);
export const soundMm = 343 * fall.tEnd * 1000;
export const elapsed = (t: number) => Math.min(fall.tEnd, Math.max(0, (t - 13.35) / slowFactor));
export const smooth = (a: number, b: number, x: number) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
