// Les clés restent stables pour relire les anciens projets du studio.
export const tension = [
  [
    'regle',
    'L’accroche',
    'Démarre en pleine action. Dans les deux premières phrases, un geste ou une réplique contredit ce qu’on voit. Le spectateur doit avoir envie de savoir pourquoi.',
  ],
  [
    'preuve',
    'Ce qu’on risque',
    'Montre la règle en action. Une conséquence touche directement Marc ou Momo. Rends la perte possible aussi concrète qu’un lit vide.',
  ],
  [
    'indice',
    'L’indice',
    'Réponds à une première question en montrant un objet, un bruit ou un tic du personnage. Sa particularité doit permettre de deviner la suite.',
  ],
  [
    'aveu',
    'Le soupçon',
    'Marc tente la solution évidente. Quelqu’un l’arrête ou un détail dément ce qu’il croyait. Relance par un fait précis.',
  ],
  [
    'choix',
    'La révélation',
    'Paie la promesse du début. La réponse oblige Marc à vouloir autre chose ou à choisir entre deux personnes. Que risque-t-il maintenant ?',
  ],
  [
    'compte',
    'Le dernier obstacle',
    'Rends le temps visible par une action qui approche de son terme. Laisse au spectateur une chance de trouver la solution avant Marc.',
  ],
  [
    'victoire',
    'Le dénouement',
    'Un personnage fait un geste décisif avec l’indice déjà montré. Fais voir le résultat avant de l’expliquer. Une conséquence intime reste à découvrir.',
  ],
  [
    'fin',
    'La dernière image',
    'Rends au spectateur le détail du début avec un sens nouveau. Ferme toutes les questions. Arrête-toi sur la réplique ou le geste, sans commentaire.',
  ],
];
export const delivery =
  'Commencer directement sur le geste ou la réplique qui pose problème. Laisser le spectateur repérer l’indice avant Marc. Détacher les dialogues. Tenir le dernier regard après la dernière phrase, sans ajouter de morale.';
export const pressureSounds = [
  'Faire entendre le son du premier geste dès la première image.',
  'Garder l’ambiance du lieu sous la voix. Détacher le bruit de la conséquence.',
  'Faire entendre distinctement le détail qui reviendra à la fin.',
  'Interrompre le mouvement et son bruit au moment du doute.',
  'Laisser une courte respiration après la révélation.',
  'Rapprocher le son de l’événement qui approche.',
  'Reprendre le son associé au geste décisif.',
  'Couper le fond. Garder seulement les voix et le dernier son décrit dans la scène.',
];
export const photo = {
  label: 'La photo',
  attentes: [
    'Qui va disparaître de la photo cette année ?',
    'Comment Marc peut-il rentrer chez lui sans prendre la place de son frère ?',
    'Qu’est-ce qui pourrait faire rater une pose déjà répétée ?',
    'Pourquoi Marc a-t-il enlevé les freins ?',
    'Marc va-t-il croire la promesse de son frère ?',
    'Qui est encore dans le cadre au moment du flash ?',
    'Que reconnaîtra Marc la prochaine fois qu’il verra Momo ?',
    'Les mots de Marc font écho à ceux de sa mère un an plus tôt.',
  ],
  altAttente: 'La cabane qui avait sauvé Marc est désormais refusée à Momo.',
  parts: [
    [
      'Dans cette ville, si t’es pas sur la photo de classe, tout le monde t’oublie.|On était vingt-cinq.|Il y avait vingt-quatre places.|[Les absents, même leur mère les oublie.]|[Jusqu’à la photo suivante. Un an, jour pour jour.]|{Chaque place est marquée par deux pieds blancs sur le goudron.}|{J’ai compté trois fois.}|{Le photographe a regardé sa montre.}|{« Dépêchez-vous, les petits. J’ai une autre école après. »}',
      'Cour de l’école. Vingt-quatre empreintes au sol dans un cadre blanc. Un vingt-cinquième élève, Marc, arrive avec deux boîtes à goûter. Le photographe enclenche le retardateur.',
    ],
    [
      'L’an dernier, c’était moi, le vingt-cinquième.|[J’avais couru jusqu’à la maison.]|Maman m’avait demandé mon prénom.|{J’ai dit Marc. Elle a dit que c’était joli.}|{Puis elle a refermé la porte.}|Mon petit frère Momo m’a laissé dormir dans sa cabane.|[Il savait plus qu’on était frères.]|[Il m’apportait un sandwich tous les soirs.]|{Un pour lui, un pour moi.}|{Il coupait toujours le mien en triangles.}|{Il croyait que j’étais un copain de l’école d’à côté.}',
      'Souvenir. La porte se ferme sur Marc. Dans la cabane du jardin, Momo en rollers lui tend un sandwich coupé en triangle.',
    ],
    [
      'Dix secondes.|Momo m’a fait signe au premier rang.|« Marc, baisse-toi ! »|On pouvait partager une place.|[On avait essayé dans un photomaton.]|[Moi derrière. Lui devant.]|Il fallait juste voir nos deux visages.|{J’avais gardé la bande de photos dans ma chaussure.}|{Sur les trois premières, on rigolait. Sur la dernière, on avait enfin réussi.}|{On rentrait tous les deux dans le même petit carré blanc.}|{Momo avait entouré nos têtes au stylo.}',
      'Momo montre une seule empreinte. Insert sur une bande de photomaton froissée où les deux visages se superposent sans se cacher.',
    ],
    [
      '[« J’ai bloqué mes roues, a dit Momo. T’inquiète. »]|{Il a appuyé sur ses pointes pour me montrer.}|{Ses patins ont glissé.}|Il a vu ce que je cachais.|« C’est quoi, ça ? »|Les freins de ses rollers.|{Il a regardé ses chaussures. Puis ma main.}|{Les deux petites butées rouges étaient encore pleines de terre.}|Je les avais enlevés ce matin.|[Pendant qu’il me préparait mon sandwich.]|{J’avais même prévu ce que j’allais lui dire.}|{Que c’était un accident.}',
      'Marc ouvre la paume. Deux butées rouges. Même forme que les deux trous laissés à l’avant des rollers de Momo. Marc évite son regard.',
    ],
    [
      'Cinq secondes.|Si Momo reculait, il me cachait.|Et je dormais encore dehors.|[Il a compris avant que je parle.]|« Je bougerai pas, promis. »|{Je voulais le croire.}|{Mais la cour descendait vers moi.}|{Et le matin même, j’avais entendu maman dire qu’elle allait faire démonter la cabane.}',
      'Profil au ras de la pente. Momo vacille devant Marc, les deux visages restent visibles de justesse. Une main de Marc se lève derrière lui.',
    ],
    [
      'Trois.|[Il m’a serré la main.]|Deux.|{J’ai senti sa petite roue toucher le bout de ma chaussure.}|[« Marc ? »]|Un.|Je l’ai poussé.|{Il a roulé tout droit entre les deux bancs.}|Le flash est parti.',
      'Alternance entre voyant du retardateur et doigts entrelacés. Marc lâche la main puis pousse Momo hors du cadre. Roues libres, flash blanc court.',
    ],
    [
      '[J’ai entendu quelqu’un crier mon prénom.]|Maman courait vers moi.|[Elle m’a serré tellement fort que j’ai eu mal.]|{Elle pleurait. Moi aussi.}|[« T’as grandi, mon cœur. »]|{On est rentrés tous les deux. Elle avait même gardé ma chambre.}|{En face de mon lit, il y en avait un autre.}|{Un petit lit rouge.}|{J’ai demandé à maman à qui il était.}|{Elle a dit qu’elle se posait la même question.}',
      'Marc retrouve sa mère devant l’école. Elle le serre dans ses bras. Dans le fond, une paire de traces de roues s’éloigne de la photo.',
    ],
    [
      '[Le soir, on a frappé à la porte.]|Un singe en rollers m’a tendu un sandwich.|{Il avait enlevé la croûte et coupé le pain en deux triangles.}|{Il est resté là, le bras tendu.}|{Il attendait que je lui en donne la moitié.}|[Il savait même que j’aimais pas la moutarde.]|Je lui ai demandé son prénom.',
      'Au seuil, Momo offre le même sandwich triangulaire. Marc regarde la nourriture puis tend poliment la main comme à un inconnu. Rester sur le visage de Momo.',
    ],
  ],
  alt: [
    'Au dîner, un singe en rollers a frappé chez nous.|[Il m’a appelé Marc.]|{Il connaissait le code du portail, le prénom de maman et même la cachette du double des clés.}|{Maman m’a demandé si je le connaissais.}|{J’ai dit non.}|Il m’a demandé s’il pouvait dormir dans la cabane.|Je lui ai dit qu’on la démontait demain.',
    'Sur le perron, Momo montre la cabane au fond du jardin. Marc lui répond en tenant la porte entrouverte. Plan fixe sur les doigts de Momo qui se desserrent.',
  ],
};
export function suspenseBrief({rule, seconds, twist}, counts) {
  return `Écris une histoire originale qu’on a envie de suivre jusqu’au dernier mot, en français oral pour « Dans cette ville… ».
Règle du monde à respecter : « ${rule} »
${twist ? 'Détail à intégrer dans le récit : ' + twist : 'Choisis un enjeu entre deux proches. La fin peut être tendre, drôle ou inquiétante.'}
Marc raconte en « je », sans présentation. Momo veut quelque chose lui aussi. Choisis une seule intrigue. Le spectateur doit pouvoir la suivre sans lire les indications de caméra.

Avant de rédiger, trouve la dernière image et le détail qui la prépare. Décide ce que le public croit d’abord et quelle preuve va lui faire changer d’avis. Ne donne pas tes notes de préparation.
Ouvre sur une anomalie visible ou une conséquence personnelle en dix mots maximum. Exemple de rythme à ne pas recopier : « Le chauffeur a refusé mon billet. Il restait vingt places. » Tu peux aussi ouvrir sur la règle si elle surprend à elle seule. Fais comprendre la règle au plus tard dans la deuxième scène.
À chaque scène, donne une vraie réponse ou une preuve nouvelle. Elle doit provoquer la question suivante. Une tentative ratée change la situation. Aucun suspense artificiel du type « attends la fin » ou « ce que j’ai vu ensuite ». Pas de liste d’exemples, de compte à rebours plaqué ni de répétitions pour gagner du temps.
Un geste ou une phrase du début doit revenir à la fin. La fin doit expliquer l’accroche sans ajouter de règle. Coupe avant la morale. Pas d’appel à commenter.
${seconds === 45 ? 'Format court. Un seul indice, un seul obstacle, aucun détour.' : seconds === 80 ? 'Format intermédiaire. Place une première surprise avant la moitié puis laisse la décision finale à un personnage.' : 'Format long. Dans chaque séquence, alterne action et conséquence. Chaque souvenir doit modifier ce que Marc fait maintenant. Donne plusieurs occasions de comprendre le secret, de plus en plus évidentes.'}
Durée visée ${seconds} s, environ ${Math.round(seconds * 3)} mots de voix off.
${tension.map(([id, , instruction], i) => id + ' (' + counts[i] + ' lignes) — ' + instruction).join('\n')}
Retourne seulement un objet JSON avec les huit clés ci-dessus, dans cet ordre. Chaque clé contient "lignes" (répliques à prononcer, sans nom de locuteur), "scene" (lieu, action et raccord précis) et "attente" (la question concrète laissée au spectateur, ou la réponse finale pour fin). Ne lis jamais cette question en voix off.`;
}
