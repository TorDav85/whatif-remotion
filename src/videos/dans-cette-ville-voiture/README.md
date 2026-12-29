# Dans cette ville, personne n'utilise de voiture

Film vertical de 103 s (61 plans), troisième épisode de « Dans cette ville… ». Ici, une voiture ne roule pas à l'essence : elle roule
à la ville. Momo démarre celle que Marc cachait, et tout s'efface derrière lui. En marche arrière, tout revient… même la maison
que tout le monde avait oubliée.

| Fichier | Contenu |
| --- | --- |
| `recit.json` | texte, voix (XTTS `Craig Gutsy`, comme le premier épisode ; `piper:tom` marche aussi), pauses |
| `mots.json` | début et fin de chaque mot (produit par `npm run voice:dans-cette-ville-voiture`) |
| `plans.ts` | découpage : caméra et jeu de chaque plan |
| `monde.ts`, `objets.ts` | rue, maison bleue, salle à manger, voiture, caddie, brancard, clés |
| `sons.json` | musique et effets, calés sur les mots |

L'effacement en cubes est dans `src/blocs/decors/effacer.ts` (réutilisable).
`npm run planche:dans-cette-ville-voiture`, puis `npm run render:dans-cette-ville-voiture` → `out/dans-cette-ville-voiture/dans-cette-ville-voiture.mp4`.
Voix XTTS v2 : usage non commercial seulement.
