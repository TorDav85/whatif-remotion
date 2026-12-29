# Dans cette ville, personne ne mange le croûton

Film vertical de 86,5 s (56 plans) sur la tendance « Dans cette ville… ». Marc mange le croûton qu'il devait laisser devant sa porte ;
à minuit, Momo, un singe en rollers, vient lui montrer pourquoi c'était interdit : la ville est posée sur un pigeon géant.

| Fichier | Contenu |
| --- | --- |
| `recit.json` | texte, voix, pauses |
| `mots.json` | début et fin de chaque mot (produit par `npm run voice:dans-cette-ville`) |
| `plans.ts` | découpage : caméra et jeu de chaque plan |
| `monde.ts`, `pigeon.ts` | ce qui existe dans le film |
| `sons.json` | musique et effets, calés sur les mots |

`npm run planche:dans-cette-ville`, puis `npm run render:dans-cette-ville` → `out/dans-cette-ville/dans-cette-ville.mp4`.
Voix XTTS v2 : usage non commercial seulement.
