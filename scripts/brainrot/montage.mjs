import {structure, cast, style, brief} from './story.mjs';
import {delivery, pressureSounds} from './suspense.mjs';

const camera = [
  [
    'Vue plongeante puis descente rapide vers la scène',
    'Insert sur le détail de la règle',
    'Panoramique filé vers le témoin suivant',
    'Gros plan fixe sur l’indice',
  ],
  ['Plan poitrine sur Marc, regard caméra', 'Par-dessus son épaule', 'Insert sur le geste de Marc', 'Rapprochement sec sur le résultat'],
  ['Caméra au ras du sol', 'Champ serré sur la réaction de Marc', 'Insert sur l’anomalie', 'Recul brusque pour découvrir la conséquence'],
  ['Travelling au niveau des rollers', 'Plan à deux de trois quarts', 'Raccord sur le regard de Momo', 'Contrechamp à hauteur des yeux'],
  ['Plan large sur la foule', 'Contre-plongée sur l’action', 'Suivi latéral de la tentative', 'Vue en hauteur sur les dégâts'],
  ['Reprise du cadrage de l’indice', 'Lent rapprochement', 'Plan subjectif de Marc', 'Contrechamp sur le regard de Marc'],
  ['Plan taille sur Marc', 'Insert sur le geste décisif', 'Travelling dans le sens du mouvement', 'Plan large de retour au calme'],
  ['Reprendre l’axe du premier plan', 'Resserrer le cadre sans dévoiler le gag', 'Suivre le regard de Marc', 'Contrechamp sur la surprise'],
];
const sounds = [
  'Ambiance de quartier, un bruit sec sur l’indice.',
  'Faire entendre le contact de l’objet, puis couper le fond.',
  'Répéter le premier bruit, plus grave à chaque fois.',
  'Roues sur le pavé, freinage bref, réplique à découvert.',
  'Réaction de foule en arrière-plan, impact sur l’échec.',
  'Laisser un blanc avant l’explication de Marc.',
  'Son du geste au premier plan, retour progressif des bruits de rue.',
  'Couper le fond juste avant le gag. Tenir la dernière image en silence.',
];
const suspenseCamera = [
  [
    'Très gros plan sur le geste qui pose problème',
    'Recul pour découvrir l’anomalie',
    'Coupe vers le regard du témoin',
    'Tenir le détail inexpliqué',
  ],
  ['Plan large pour comprendre la règle', 'Raccord sur le geste', 'Plan subjectif de Marc', 'Isoler la conséquence'],
  ['Suivre le regard vers l’indice', 'Détail à hauteur de main', 'Contrechamp bref', 'Rester sur l’indice sans le souligner'],
  ['Suivi du premier geste', 'Couper sur l’interruption', 'Plan rapproché sur la réaction', 'Montrer ce qui dément la première impression'],
  ['Reprendre l’axe du début', 'Montrer le détail décisif', 'Plan serré sur Marc', 'Recul pour faire sentir le nouvel enjeu'],
  ['Insert sur ce qui approche', 'Geste en amorce', 'Contrechamp sur Momo', 'Arrêt du mouvement avant la décision'],
  ['Suivi du geste décisif', 'Insert sur l’indice du début', 'Plan à deux', 'Tenir la conséquence du geste'],
  ['Raccord avec le début', 'Plan serré sur le détail familier', 'Contrechamp ou reflet', 'Tenir la dernière image'],
];
export const words = (text) => text.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w));
// Privilégier les frontières de groupes de mots et garder le déterminant avec son nom.
function nextCut(tokens, start, remaining) {
  if (remaining === 1) return tokens.length;
  const ideal = start + (tokens.length - start) / remaining;
  let best = Math.round(ideal);
  let score = Infinity;
  for (
    let i = Math.max(start + 2, Math.floor(ideal) - 2, tokens.length - 8 * (remaining - 1));
    i <= Math.min(tokens.length - 2 * (remaining - 1), start + 8);
    i++
  ) {
    const previous = tokens[i - 1];
    let cost = Math.abs(i - ideal);
    if (/[.!?,…:]$/.test(previous)) cost -= 3;
    if (
      /^(le|la|les|un|une|des|du|de|au|aux|en|sur|dans|et|à|pour|son|sa|ses|ma|mon|mes|il|elle|je|j'ai|on|qui|que|se|ne)$/i.test(previous)
    )
      cost += 4;
    if (/^(et|mais|puis|quand|alors|parce|il|elle|je|j'ai|on)$/i.test(tokens[i])) cost -= 1.5;
    if (cost < score) {
      score = cost;
      best = i;
    }
  }
  return best;
}
export const clock = (t) => [Math.floor(t / 60), Math.floor(t % 60)].map((n) => String(n).padStart(2, '0')).join(':');
export function ruleOf(input) {
  const rest = input
    .trim()
    .replace(/^dans (?:cette ville|ce monde)\b[\s,…:.]*/i, '')
    .trim();
  if (!/[a-zà-ÿ]/i.test(rest)) throw Error('Écris la règle de ta ville.');
  const intro = /^dans ce monde\b/i.test(input.trim()) ? 'Dans ce monde, ' : 'Dans cette ville, ';
  return intro + rest.charAt(0).toLowerCase() + rest.slice(1) + (/[.!?…]$/.test(rest) ? '' : '.');
}
export function compile(parts, tone) {
  const suspense = tone === 'suspense';
  const beats = structure(tone);
  const lignes = [],
    plans = [];
  let time = 0,
    count = 0;
  const sequences = parts.map(({text, scene, attente}, i) => {
    const [key, title] = beats[i],
      start = time;
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => words(l).length);
    if (!lines.length || !scene.trim()) throw Error('Complète la séquence « ' + title + ' ».');
    const shots = [];
    for (const [j, texte] of lines.entries()) {
      const id = j ? key + '-' + (j + 1) : key;
      const last = j === lines.length - 1,
        final = last && i === 7;
      const pause = final ? 1.4 : suspense ? (last ? 0.34 : i === 5 ? 0.09 : 0.16) : last ? 0.5 : 0.24;
      lignes.push({id, texte, ...(pause !== 0.24 ? {pause} : {})});
      const tokens = words(texte);
      count += tokens.length;
      // Les deux récits de référence durent 0,28 s par mot hors pauses.
      const cuts = Math.ceil(tokens.length / 6);
      let a = 0;
      for (let k = 0; k < cuts; k++) {
        const b = nextCut(tokens, a, cuts - k);
        const repere = id + (a ? ':' + a : '');
        const fin = final && k === cuts - 1;
        const axes = (suspense ? suspenseCamera : camera)[i];
        const close = last && k === cuts - 1;
        const cadrage = fin
          ? suspense
            ? 'Tenir le dernier regard, sans commentaire'
            : 'Gros plan fixe sur la chute'
          : close && shots.length
            ? axes.at(-1)
            : shots.length === 0
              ? axes[0]
              : axes[1 + ((shots.length - 1) % (axes.length - 2))];
        const duree = (b - a) * 0.281 + (b === tokens.length ? pause : 0);
        const shot = {repere, debut: +time.toFixed(2), duree: +duree.toFixed(2), cadrage, voix: tokens.slice(a, b).join(' ')};
        shots.push(shot);
        plans.push(shot);
        time += duree;
        a = b;
      }
    }
    const sound = (suspense ? pressureSounds : sounds)[i];
    const note = attente?.trim() ? (i === 7 ? 'Écho final' : 'Question à laisser ouverte') + ' (hors narration) — ' + attente.trim() : '';
    const prompt = [
      style,
      cast,
      'Décor et action — ' + scene.trim(),
      ...(note ? [note] : []),
      'Découpage, voix off de référence uniquement (ne pas afficher) :',
      ...shots.map((p) => `[${p.repere} · ${p.duree} s] ${p.cadrage} — « ${p.voix} »`),
      sound,
    ].join('\n');
    return {title, start, end: time, shots, prompt, scene: scene.trim(), text: lines.join('\n'), sound, note};
  });
  const titre = lignes[0].texte.replace(/[.!?…]+$/, '');
  const recit = {titre, voix: 'Craig Gutsy', vitesse: 1.16, graine: 4100, lignes};
  const script = sequences.map((s) => s.text).join('\n\n');
  const prompts = sequences.map((s, i) => `## ${i + 1}. ${s.title} · ${clock(s.start)}–${clock(s.end)}\n\n${s.prompt}`).join('\n\n');
  const realisation = `Réalise l’épisode « ${titre} » dans ce projet Remotion. Crée un nouveau dossier src/videos/ avec un slug inédit, sans écraser d’épisode. Suis .claude/skills/roblox-animation/SKILL.md et la structure de src/videos/dans-cette-ville-lune/. Reprends le kit src/blocs et les personnages existants. Modélise les accessoires manquants.
${style} ${cast}
${suspense ? delivery : ''}
Respecte le récit ci-dessous, ses pauses et son ordre. Ton oral très sérieux, même dans le chaos. Génère la voix en local avec blocs:voix (prises puis assembler). XTTS v2 est réservé à un usage non commercial. Utilise mots.json pour caler les plans, les effets de sons.json et les sous-titres au mot. Les durées proposées sont indicatives. Coupes franches, animation déterministe. Vérifie la planche avant le rendu, puis contrôle image et mix du MP4.

## recit.json
${JSON.stringify(recit, null, 2)}

## Mise en scène
${sequences.map((s, i) => `${i + 1}. ${s.title} — ${s.scene} ${s.sound}\n${s.note ? s.note + '\n' : ''}${s.shots.map((p) => p.repere + ' → ' + p.cadrage).join(' / ')}`).join('\n\n')}`;
  return {recit, script, plans, sequences, prompts, realisation, count, time};
}
export function files(result, settings) {
  return {
    'recit.json': JSON.stringify(result.recit, null, 2),
    'script.txt': result.script,
    'prompts-video.md': result.prompts,
    'realisation.md': result.realisation,
    'prompt-ecriture.txt': brief(settings),
    'decoupage.json': JSON.stringify(
      {
        dureesEstimatives: true,
        sequences: result.sequences.map(({title, scene, sound, shots, note}) => ({
          titre: title,
          scene,
          son: sound,
          plans: shots,
          ...(note ? {intention: note} : {}),
        })),
      },
      null,
      2,
    ),
  };
}
