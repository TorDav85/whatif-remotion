// Montage calé sur la voix : un plan commence sur un mot, les sous-titres suivent les mots.
// Même principe que scripts/build-video.ts de roblox-animation, mais les repères sont des lignes du récit, pas des numéros de mots.
export type Mot = {m: string; l: string; t: number; f: number};
export type Mots = {duree: number; mots: Mot[]};
/** « ligne », « ligne:2 » (3ᵉ mot), « ligne+0.4 » (secondes après le début) ou « ligne>0.1 » (secondes après la fin) */
export type Repere = string;
export type SousTitre = {t: string; d: number; f: number};

export const lireRepere = ({mots}: Mots, r: Repere): number => {
  const x = /^([\w-]+?)(?::(\d+))?(?:([+>])(-?[\d.]+))?$/.exec(r);
  const ligne = x ? mots.filter((m) => m.l === x[1]) : [];
  if (!x || !ligne.length) throw new Error(`Repère inconnu : « ${r} »`);
  const mot = x[2] ? ligne[Number(x[2])] : ligne[0];
  if (!mot) throw new Error(`Repère « ${r} » : la ligne n'a que ${ligne.length} mots`);
  return x[3] === '>' ? ligne[ligne.length - 1].f + Number(x[4]) : mot.t + Number(x[4] ?? 0);
};

/** groupes de 1 à 3 mots : les mots trop brefs pour être lus seuls rejoignent leurs voisins */
export const sousTitres = ({mots}: Mots, {mini = .3, maxi = 15} = {}): SousTitre[] => {
  const groupes: {mots: Mot[]}[] = [];
  const texte = (g: Mot[]) => g.map((m) => m.m.replace(/[«»,;:.!?…]+/g, '')).filter(Boolean).join(' ');
  for (const m of mots) {
    const g = groupes[groupes.length - 1], prec = g?.mots[g.mots.length - 1];
    const fini = !g || prec.l !== m.l || /[.?!…,:]$/.test(prec.m) || g.mots.length >= 3 || texte([...g.mots, m]).length > maxi;
    if (!fini && (prec.f - g.mots[0].t < mini || m.f - m.t < .17)) g.mots.push(m); else groupes.push({mots: [m]});
  }
  return groupes.map((g, i) => ({t: texte(g.mots), d: g.mots[0].t, f: Math.min(groupes[i + 1]?.mots[0].t ?? Infinity, g.mots[g.mots.length - 1].f + .45)})).filter((s) => s.t);
};
