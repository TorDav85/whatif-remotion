# Le bruit d’un trou noir

Remake de la composition originale WhatIf. Le parc est désormais à Paris. La question du son remplace l’ancien décompte de destruction de la planète. La vidéo dure 40 secondes, au format 1080 × 1920 à 30 images par seconde.

## Scénario

| Début | Image | Voix |
| --- | --- | --- |
| 0 s | L’allée se déforme autour d’un point noir. | Si un trou noir apparaissait dans ce parc, tu entendrais quoi ? |
| 4,55 s | Une graduation apparaît sous l’horizon agrandi. | Regarde bien. Il fait à peine deux centimètres de diamètre. |
| 8,60 s | La Terre pivote, puis se contracte pour illustrer la masse. | Pourtant, il pèse autant que la Terre entière. |
| 13 s | L’allée vue depuis l’autre bout. Des graduations dessinent le trajet. | Toi, tu es à cinquante mètres, au bout de l’allée. |
| 17 s | La caméra descend et accélère. | On ralentit la scène un million de fois. |
| 21 s | Une feuille entre dans le cadre. | Tu vois cette feuille ? Elle tombe de côté. Et toi aussi. |
| 25,45 s | La feuille se sépare le long de ses nervures. | Le bord le plus proche tombe plus vite. La feuille se déchire. |
| 30,05 s | Le ciel se replie. Le compteur se fige, la musique retombe. | En vingt microsecondes à peine, tu as traversé toute l’allée. |
| 34,65 s | Sur une règle graduée, une onde s’arrête avant le septième millimètre. | Et le bruit ? Dans l’air, il aurait parcouru sept millimètres. |

## Hypothèses et limites

L’apparition du trou noir est fictive. Les dimensions apparentes de son ombre, la lumière, les particules et la rupture de la feuille sont des illustrations. La Terre comprimée sert de comparaison de masse. Elle ne représente pas une deuxième catastrophe.

Le modèle de [l’original](../whatif/timeline.json) fixe la masse à 5,972 × 10²⁴ kg. Le diamètre de Schwarzschild vaut 4GM/c², soit 17,74 mm. Le calcul de [chute radiale](../../core/physics.ts) part du repos à 50 m et s’arrête à 0,5 m du centre. Le modèle newtonien donne environ 19,66 µs. C’est un ordre de grandeur pour la chute d’un point matériel, sans interaction avec le sol ni l’atmosphère. Il ne prédit pas ce que percevrait un humain à l’horizon.

La comparaison finale suppose de l’air calme à 20 °C. À 343 m/s, le son parcourt 6,74 mm en 19,66 µs. L’air perturbé par le trou noir ne resterait évidemment pas au repos.

Références utiles pour la [gravité et la déviation de la lumière chez la NASA](https://science.nasa.gov/universe/10-questions-you-might-have-about-black-holes/), la [chute depuis le repos, université de Louisiane](https://www.phys.lsu.edu/faculty/gonzalez/Teaching/Phys7221/Hwk5Solns.pdf) et la [vitesse du son dans l’air, université d’Alabama](https://pages.physics.ua.edu/staff/fabi/ph101/classnotes/13Sound101.pdf).

## Reprendre la production

Depuis la racine du projet WhatIf, lancer `npm run render:horizon` pour refaire le MP4 dans `out/horizon`. La composition Horizon est également dans le dossier Videos du Studio Remotion. Les scènes Blender sont les décors éditables. La trajectoire, la feuille, la déformation optique et les titres sont animés dans les fichiers TypeScript de ce dossier.

Pour modifier le texte, éditer `narration.json`, puis lancer `npm run voice:horizon` avec le profil XTTS actif et le fichier de musique original dans `out/horizon`. Adapter ensuite les créneaux de sous-titres dans `Titles.tsx` aux nouvelles prises. Les pistes audio de ce montage sont déjà dans `public/horizon`.

Les deux générateurs Blender 5.2 sont dans `scripts/blender/horizon`. Ils écrivent dans `out/horizon`. Après régénération, copier les deux GLB dans `public/horizon`. Pour préserver une scène retouchée à la main, l’enregistrer sous un autre nom avant de relancer les générateurs.

Le [serveur MCP local](../../../scripts/blender/mcp/README.md) ouvre une instance Blender en arrière-plan par opération. Les chemins des scènes sont `out/horizon/parc.blend` et `out/horizon/terre.blend`. L’archive de production conserve les chemins relatifs du projet et ne contient ni le modèle vocal ni l’enregistrement de référence.
