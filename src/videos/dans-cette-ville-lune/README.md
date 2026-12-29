# Dans cette ville, personne ne regarde la lune

Film vertical de 79 s (53 plans), deuxième épisode de « Dans cette ville… ». Marc lance une crêpe trop haut et lève la tête :
la lune tombe amoureuse, s'approche, et toute la ville s'envole. Il doit la quitter en haut de la tour Eiffel.

| Fichier | Contenu |
| --- | --- |
| `recit.json` | texte, voix, pauses |
| `mots.json` | début et fin de chaque mot (produit par `npm run voice:dans-cette-ville-lune`) |
| `plans.ts` | découpage : caméra et jeu de chaque plan |
| `lune.ts` | la lune et son visage (`humeur` : bouche, paupières, sourcils, rouge à lèvres, larme, crêpes) |
| `monde.ts`, `objets.ts` | décors, personnages, accessoires |
| `sons.json` | musique et effets, calés sur les mots |

`npm run planche:dans-cette-ville-lune`, puis `npm run render:dans-cette-ville-lune` → `out/dans-cette-ville-lune/dans-cette-ville-lune.mp4`.
Voix XTTS v2 : usage non commercial seulement.
