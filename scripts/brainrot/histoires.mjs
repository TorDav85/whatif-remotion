// La première réplique est une scène, la règle vient ensuite.
// Les crochets ajoutent les lignes de 80 s, les accolades celles de 160 s.
export const bus = {
  label: 'Le dernier bus',
  attentes: [
    'Pourquoi le chauffeur refuse-t-il de faire payer Marc ?',
    'Qui, parmi les passagers, est en train de rêver ?',
    'Pourquoi le dessin de Marc n’a-t-il pas de bouche ?',
    'Qu’est-ce qui va disparaître si Momo ouvre les yeux ?',
    'Quel son Momo essaie-t-il de garder ?',
    'Comment faire revenir un vrai rire avant le terminus ?',
    'Que restera-t-il à Momo une fois réveillé ?',
    'La dernière image donne un sens au dessin inachevé.',
  ],
  rule: 'Dans cette ville, si tu t’endors dans le dernier bus, la personne dont tu rêves apparaît à côté de toi.',
  parts: [
    [
      'Le chauffeur a refusé mon billet.|Il restait vingt places.|[« Comme hier, Marc. C’est gratuit pour toi. »]|[Moi, j’avais jamais vu ce type.]|{Il m’a même demandé si ma dent avait fini par repousser.}|{J’ai passé ma langue dans le trou.}|{Comment il savait pour ma dent ?}',
      'Ouvrir sur le ticket froissé dans la main de Marc. Le chauffeur replie doucement ses doigts dessus. Recul dans l’allée du bus presque vide, de nuit.',
    ],
    [
      'Dans cette ville, si tu t’endors dans le dernier bus, la personne dont tu rêves apparaît à côté de toi.|Jusqu’au terminus.|[Une dame dormait devant nous.]|[Un jeune marié lui tenait la main.]|{Ils avaient la même alliance.}|{Sur la sienne à elle, on voyait presque plus les initiales.}|{Sur la sienne à lui, elles brillaient encore.}|{Il m’a fait signe de parler moins fort.}',
      'Sous les réverbères, les reflets des vitres passent sur les passagers endormis. Une vieille dame serre la main d’un jeune marié. Garder hors champ le visage du petit frère de Marc.',
    ],
    [
      'Mon petit frère Momo dormait contre la vitre.|Sur ses genoux, un cahier.|Il avait dessiné ma tête.|[Sur toutes les pages.]|{Sur la première, il m’avait fait des lunettes.}|{Sur la deuxième, des oreilles énormes.}|{Sur la troisième, il avait collé une vraie photo de nous deux.}|{Je lui faisais des cornes derrière la tête.}|À la place de ma bouche, un point d’interrogation.',
      'Le front de Momo vibre contre la vitre. Marc feuillette un cahier de portraits de lui. Gros plan sur le dernier portrait, la bouche manque, un petit point d’interrogation au crayon en dessous.',
    ],
    [
      'J’ai voulu le réveiller.|Le chauffeur a freiné.|« Si tu le réveilles, tu pars. »|[J’ai déplié mon billet.]|[Il datait d’il y a deux ans.]|{Le jour de mon anniversaire.}|{Momo avait fait tomber ma dent de lait en voulant me faire rire.}|{J’ai fouillé mes poches.}|{J’avais toujours la bille que j’avais gagnée à la récré.}|{Toujours le mot de la maîtresse à faire signer.}|{Et toujours ce fichu trou dans ma manche.}|{Momo, lui, avait grandi. Ses pieds touchaient le sol, maintenant.}',
      'La main de Marc s’arrête à un doigt de l’épaule de Momo. Dans le rétroviseur, le chauffeur secoue la tête. Descendre sur les rollers de Momo posés sur le plancher.',
    ],
    [
      'C’était moi, son rêve.|Les rêves voyagent gratuitement.|[« Ça fait combien de temps qu’il vient ? »]|[Le chauffeur m’a montré la boîte à gants.]|{Il a tiré sur une ficelle.}|{Des tickets sont tombés jusque sur les pédales.}|[Un billet par soir.]|[Depuis mon enterrement.]|{« Au début il voulait juste te raconter sa journée.}|{Maintenant, il monte avec un micro. »}|Le téléphone de Momo enregistrait.|{J’ai ouvert ses enregistrements.}|{Le fichier d’hier s’appelait « Presque ».}|{On y entendait le moteur, ma voix et un long soupir.}',
      'Raccord entre les deux duos de passagers. Marc regarde la main de son frère endormi. Gros plan sur le téléphone de Momo posé sur le cahier, témoin d’enregistrement rouge.',
    ],
    [
      'Dernier arrêt.|Momo a murmuré dans son sommeil.|« J’arrive plus à me rappeler comment tu rigoles. »|J’ai essayé de rire.|[C’était horrible.]|[On aurait dit le klaxon du bus.]|{J’ai essayé encore. Pire.}|{Le chauffeur m’a tendu le micro de la radio.}|{Je me suis entendu dans les haut-parleurs.}|{Même le jeune marié a grimacé.}',
      'Le terminus apparaît au bout de la rue. Momo remue les lèvres, yeux fermés. Marc tente un rire forcé, se crispe et détourne la tête. Revenir au dessin sans bouche.',
    ],
    [
      'Puis j’ai vu ma tête dans la vitre.|Momo me faisait des cornes.|Les yeux toujours fermés.|J’ai éclaté de rire.|[Au point d’avoir le hoquet.]|{Et le hoquet, chez moi, ça me fait encore plus rire.}|[Le chauffeur a fait deux fois le tour du rond-point.]|[Juste pour nous.]|{Au troisième tour, j’ai fait signe qu’il pouvait s’arrêter.}',
      'Dans le reflet, deux doigts de Momo se lèvent derrière la tête de Marc. Momo dort toujours. Marc part d’un vrai fou rire. La main du chauffeur retarde l’ouverture des portes.',
    ],
    [
      '[Le bus s’est arrêté.]|{Le jeune marié a lâché la main de sa femme.}|{J’ai senti le siège remonter sous moi.}|Momo s’est réveillé tout seul.|[Il a repris son téléphone.]|Il a appuyé sur lecture.|[On a entendu mon hoquet.]|Et on a ri tous les deux.|Lui sur son siège. Moi dans sa poche.',
      'Au même endroit, siège vide. Momo écoute l’enregistrement sur son téléphone. Faire entendre le rire de Marc avant celui de Momo. Finir sur leurs deux rires mêlés et le siège qui reste vide.',
    ],
  ],
  alt: [
    'Momo s’est réveillé tout seul.|Il a repris son crayon.|[Il a rembobiné mon rire au moins dix fois.]|{Sa main tremblait encore un peu.}|{Il a dessiné toutes mes dents, une par une.}|{Puis il en a gommé une.}|Pour la première fois, il a fini mon sourire.',
    'Siège vide à côté de Momo. Raccord exact sur le portrait du début. La pointe gomme le point d’interrogation et trace une bouche qui rit, avec une dent de travers.',
  ],
};

export const course = {
  label: 'La course',
  attentes: [
    'Pourquoi retirer ses rollers si près du but ?',
    'Qui peut gagner sans franchir la ligne en premier ?',
    'Pourquoi graver les prénoms sous les patins ?',
    'À qui profite le retard des deux garçons ?',
    'Lequel va céder pour sauver la maison ?',
    'Après l’échange, quelle couleur doit passer en premier pour que Marc gagne ?',
    'Qui va donner la clé à maman ?',
    'La dernière course se joue entre les frères, sans le maire.',
  ],
  rule: 'Dans cette ville, le propriétaire des rollers qui arrivent en dernier gagne la course.',
  parts: [
    [
      'À deux mètres de l’arrivée, j’ai enlevé mes rollers.|[Le maire a arrêté de sourire.]|{Il a même rangé les clés de notre maison dans sa poche.}|[Dix minutes plus tôt, il nous avait expliqué le règlement.]',
      'Commencer au ras du bitume, doigts de Marc qui défont une boucle rouge devant la ligne. Le maire referme la main sur une clé en laiton. Coupe au même endroit avant le départ.',
    ],
    [
      'Dans cette ville, le propriétaire des rollers qui arrivent en dernier gagne la course.|Le prix, c’était notre maison.|La banque l’avait reprise lundi.|[Maman nous avait dit de prendre une seule chose chacun.]|[J’avais pris mon oreiller.]|Mon frère Momo avait pris la poignée de sa chambre.|[« Comme ça, personne pourra rentrer. »]|{Le soir même, on avait dormi chez ma tante.}|{Elle nous avait préparé deux lits dans la buanderie.}|{Chaque fois que la machine essorait, Momo se cramponnait à sa poignée.}',
      'Sous l’arche, le maire présente la clé de la petite maison aux volets verts. Momo a une poignée ronde qui dépasse de sa poche. Distinguer les deux paires par leur couleur.',
    ],
    [
      'Mes rollers étaient rouges. Ceux de Momo, bleus.|Le maire a gravé nos prénoms dessous.|{Il a même vérifié deux fois l’orthographe de Momo.}|{C’est là que je lui ai posé la question.}|{« Et si une roue se détache ? »}|{Il a tapé sur les deux chaussures.}|[« Ce qui compte, c’est le nom sous la semelle. »]',
      'Le maire retourne les deux paires, gravure du propriétaire sous chaque semelle. Raccord sur les patins rouges de Marc et bleus de Momo. Conserver les couleurs lors de l’échange.',
    ],
    [
      'Si les deux paires n’arrivaient pas avant midi, le maire gardait tout.|[Et il était déjà midi moins une.]|{Le maire avait attendu la toute dernière minute pour donner le départ.}|{Sur une route qui montait.}|{À l’aller, on avait le vent de face.}|{J’ai essayé de profiter de l’aspiration derrière Momo.}|{Il a freiné pour passer derrière moi.}|{J’ai freiné aussi.}|{On allait moins vite que le petit vieux qui promenait sa tortue.}',
      'Le maire pointe la grande horloge. Les deux enfants patinent en montée, vêtements tirés vers l’arrière. La clé pend au bout de son index.',
    ],
    [
      'On s’est arrêtés juste avant la ligne.|« Passe devant. »|« Toi d’abord. »|Chacun voulait remettre la clé à maman.|[Elle nous attendait de l’autre côté de la rue.]|{Momo a sorti la poignée de sa poche.}|{« Quand on rentre, cette fois, c’est moi qui lui donne la clé. »}|{Moi, j’avais répété la phrase toute la semaine.}|{« Fais tes cartons, maman. On rentre. »}|{De là où elle était, elle voyait pas la ligne.}|{Juste l’horloge.}|{Et nous deux, plantés là, en train de perdre notre maison une deuxième fois.}',
      'Les deux frères sont côte à côte juste avant la ligne. Chacun fait signe à l’autre de passer. De l’autre côté de la rue, leur mère attend avec ses cartons. Les barrières lui cachent la ligne.',
    ],
    [
      'Dix secondes.|[Le maire a commencé à compter.]|J’ai lancé mes rollers à Momo.|« File-moi les tiens ! »|{Il m’a regardé comme si j’étais devenu fou.}|{« Regarde le nom sous la semelle, Momo. »}|{Il a retourné le patin rouge.}|{« Marc. »}|{Il a retourné le bleu.}|{« Momo. »}|[Il a compris.]|{J’ai entendu la petite roue grincer. À ma droite.}',
      'Rejouer le tout premier plan, prolonger le mouvement. Les patins changent de main. Boucles refermées, Marc porte le bleu et Momo le rouge. Le maire se penche pour comprendre.',
    ],
    [
      'Cette fois, on a foncé.|Pour que mes rouges finissent derniers, je devais le battre avec ses bleus.|[La cloche a sonné juste après notre passage.]|[Le maire a vérifié la photo.]|{Il l’a agrandie.}|{Il a posé le bord de sa carte bancaire sur l’écran.}|{Ma roue bleue dépassait d’un millimètre.}|Les rouges étaient derniers.|J’avais gagné.',
      'Travelling latéral très court, les roues bleues passent juste avant les rouges. La trotteuse atteint midi. Arrêt sur la photo, la roue rouge de Momo est légèrement en retrait.',
    ],
    [
      'J’ai tendu la clé à Momo.|« Va lui dire. »|[Il a fait trois mètres.]|[Il s’est retourné.]|{Je lui ai soufflé la phrase que j’avais préparée.}|{Il a secoué la tête.}|{Il m’a pris par la manche et il m’a remis juste à côté de lui.}|Momo a souri.|« Le dernier arrivé lui dit ! »|On a mis vingt minutes à traverser la rue.',
      'Momo reçoit la clé, se retourne et lance un nouveau défi à Marc. Les deux garçons traversent la rue à pas minuscules sous le regard de leur mère. Reprendre le cadrage au ras du sol du début.',
    ],
  ],
  altAttente: 'Le souvenir que Momo a emporté le jour du départ manque au retour.',
  alt: [
    'Le maire m’a rendu la clé.|On a couru jusqu’à la maison.|{Momo a ouvert le portail d’un coup de pied.}|{Il a grimpé l’escalier quatre à quatre.}|On a dormi dans le salon.|Tous les trois.|{La porte de sa chambre était fermée.}|{On a cherché dans ses poches. Dans les cartons. Partout.}|Momo avait perdu la poignée de sa chambre.',
    'La clé ouvre la porte de la maison. Les trois dorment sur des matelas au salon. À l’étage, la porte de Momo a un trou rond. Dernier insert sur la poignée au bord de la piste.',
  ],
};
