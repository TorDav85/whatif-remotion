import {suspenseBrief, tension} from './suspense.mjs';
export const structure = (tone) => (tone === 'suspense' ? tension : beats);
export const beats = [
  ['regle', 'La règle', 'Montre l’interdit dès la première image, puis deux exemples absurdes et un indice discret.'],
  ['faute', 'La boulette', 'Marc se présente, poursuit un but banal et enfreint la règle par accident.'],
  ['alerte', 'Le premier signe', 'Un petit détail impossible se répète, puis empire.'],
  ['momo', 'La visite de Momo', 'Momo, le singe en rollers, arrive avec une preuve et une réplique très sèche.'],
  ['chaos', 'La panique', 'La ville entière est touchée. Le maire tente une solution ridicule qui empire tout.'],
  ['secret', 'La révélation', 'L’indice du début révèle la vraie raison de la règle. Donne un besoin simple à la chose étrange.'],
  ['geste', 'Le geste de Marc', 'Marc comprend et résout le problème par un geste physique inattendu. Montre le résultat.'],
  ['fin', 'La chute', 'Nouvelle habitude puis gag visuel sur Momo qui rappelle un détail précis du début. Termine net.'],
];
export const targets = {45: [4, 3, 2, 2, 3, 2, 3, 2], 80: [6, 4, 4, 4, 5, 4, 5, 4], 160: [8, 8, 8, 8, 8, 9, 8, 7]};
export const style =
  'Film 3D vertical 9:16, 1080 × 1920, 30 i/s. Ville française miniature, façades pastel, figurines en blocs de plastique arrondi, lumière douce, ombres de contact. Visages très lisibles, jeu pince-sans-rire. Garder la zone des sous-titres libre à 67 % de la hauteur. Aucun texte incrusté, aucun logo.';
export const cast =
  'Marc, narrateur brun à mèche, chemise crème à poche, pantalon bleu ardoise. Momo, singe brun à museau caramel, casquette turquoise, tee-shirt rouge à médaillon banane, rollers turquoise à roues jaunes. Ne cadrer que les personnages présents dans l’action.';
const countsFor = (seconds, tone) =>
  tone === 'suspense'
    ? {
        45: [2, 3, 3, 3, 3, 3, 3, 2],
        80: [3, 5, 5, 5, 5, 5, 5, 4],
        160: [4, 9, 10, 10, 10, 10, 10, 7],
      }[seconds]
    : targets[seconds];
export function brief({rule, seconds, twist, tone}) {
  if (tone === 'suspense') return suspenseBrief({rule, seconds, twist}, countsFor(seconds, tone)) + '\n' + style + ' ' + cast;
  return `Écris un épisode original en français oral pour la série « Dans cette ville… ».
Première phrase imposée, à recopier exactement : « ${rule} »
La deuxième phrase montre déjà le problème de Marc. Chaque tentative provoque un problème plus drôle et plus difficile à résoudre. Laisse deviner la vraie cause par un objet visible dès le début. Réponds à la question de départ avant la dernière blague.
${twist ? 'Idée à intégrer dans le récit : ' + twist : 'Invente une cause absurde, logique et attendrissante. Le spectateur doit pouvoir la deviner après coup.'}
Marc raconte à la première personne, sur un ton plat. Règle au présent, anecdote au passé composé. Présentation exacte « Moi, c'est Marc. » au début de la deuxième partie. Aucune morale, aucun appel à commenter. Des objets concrets, des verbes précis, des phrases courtes. Chaque action provoque la suivante. Ne raconte ni la lune amoureuse ni le pigeon géant.
Exemple de logique pour une AUTRE règle, à ne pas recopier : ${/chaussette|chien/i.test(rule) ? "Marc dit bonjour à l'ascenseur. Il le réveille, la cabine part en quête de son lit. Marc lui trouve un oreiller. Le lendemain, Momo salue l'escalier. La première marche bâille." : "Tout le monde porte deux chaussettes différentes. Une petite laisse attend sous un banc. Marc enfile deux chaussettes identiques, ses pieds aboient. Momo crie « Assis ! » Marc s'assoit. « Pas toi. » Deux chaussettes pareilles font un chien qui veut sortir. Marc les promène avec la laisse. Le lendemain, les rollers de Momo aboient."}
Pour ton histoire, choisis une seule cause fantastique. Reste sur cette cause jusqu'au dernier mot. Le maire, la boulangère et les pigeons respectent l'interdit, seul Marc le transgresse. Nomme Momo dans la voix off. Aucune parenthèse ni annotation. Évite les formules vagues comme « tout recommence ».
Durée visée ${seconds} secondes, environ ${seconds === 80 ? '230' : '125'} mots de voix off. Suis ces huit étapes dans l’ordre :
${beats.map(([id, , instruction], i) => id + ' (' + targets[seconds][i] + ' répliques) — ' + instruction).join('\n')}
Retourne seulement un objet JSON. Chaque étape est une clé avec deux champs : "lignes", tableau de répliques de 4 à 8 mots, sans indication technique, et "scene", une phrase précise décrivant le lieu, les accessoires et l'action visible à animer pour cette étape. N'écris aucun nom de locuteur avant les répliques.
${style} ${cast}
Dans "lignes", Marc dit toujours « je » pour parler de lui, jusqu'à la chute. Réserve la troisième personne au champ "scene". Commence par la clé "regle" et la phrase exacte « ${rule} ».`;
}
export function schema(seconds, tone) {
  const counts = countsFor(seconds, tone);
  const suspense = tone === 'suspense';
  const part = (n) => ({
    type: 'object',
    properties: {
      lignes: {type: 'array', items: {type: 'string'}, minItems: n, maxItems: n},
      scene: {type: 'string'},
      ...(suspense ? {attente: {type: 'string'}} : {}),
    },
    required: suspense ? ['lignes', 'scene', 'attente'] : ['lignes', 'scene'],
    additionalProperties: false,
  });
  const properties = Object.fromEntries(structure(tone).map(([id], i) => [id, part(counts[i])]));
  return {type: 'object', properties, required: Object.keys(properties), additionalProperties: false};
}
export function readStory(data, rule, tone) {
  const check = (s) => typeof s === 'string' && /[a-zà-ÿ]/i.test(s) && s.length <= 600;
  return structure(tone).map(([id], i) => {
    const part = data?.[id];
    if (
      !check(part?.scene) ||
      !Array.isArray(part.lignes) ||
      part.lignes.length < 1 ||
      part.lignes.length > 16 ||
      !part.lignes.every(check)
    )
      throw Error('Réponse incomplète à l’étape « ' + id + ' ». Relance la génération.');
    const lines = part.lignes.map((s) => s.trim().replace(/\s+/g, ' '));
    if (i === 0 && tone !== 'suspense') lines[0] = rule;
    if (tone !== 'suspense' && i === 1 && !lines[0].includes('Marc')) lines.unshift("Moi, c'est Marc.");
    return {
      text: lines.join('\n'),
      scene: part.scene.trim(),
      ...(tone === 'suspense' && check(part.attente) ? {attente: part.attente.trim()} : {}),
    };
  });
}
