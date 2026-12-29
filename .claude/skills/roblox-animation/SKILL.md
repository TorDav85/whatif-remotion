---
name: roblox-animation
description: Créer un film vertical raconté à la première personne avec des personnages en blocs façon Roblox - « Dans cette ville… », « Dans ce monde… », règle absurde, Marc et Momo, ville Blender - scénario, voix, 3D, sous-titres au mot, bande-son, MP4 vérifié. Utiliser quand l'utilisateur demande une vidéo « Dans cette ville », une histoire Roblox ou brainrot racontée, ou un nouvel épisode de cette série. Pour une seule scène courte sans récit, voir le skill roblox.
---

# Films « blocs » : une histoire racontée, de l'idée au MP4

Adaptation à ce projet (Windows, français, 1080×1920) de roblox-animation 2.4.0 (Clara-Vale-Studio, Apache 2.0).
Les scripts d'origine (`setup.sh`, `produce.py`) sont remplacés par ceux ci-dessous : ne pas les chercher.
Modèle à copier pour un nouvel épisode : `src/videos/dans-cette-ville-voiture/` (le premier, `dans-cette-ville/`, a son propre `film.ts`). Aller jusqu'au film fini sans demander d'accord intermédiaire.

## Où est quoi
| Chemin | Rôle |
| --- | --- |
| `src/blocs/figurine/personnages.ts` | Marc, Momo (singe en rollers), le maire, la boulangère, 14 habitants, pains, miettes ; visages ajoutés à `FACES` |
| `src/blocs/figurine/kit.js` | poses (`POSES`, `mix`), visages, objets, matériaux, géométries |
| `src/blocs/decors/` | `ville.ts` (la ville Blender), `rue.ts` (façades, portes qui s'ouvrent), `ambiance.ts` (matin, jour, soir, nuit, intérieur) |
| `src/blocs/decors/effacer.ts` | efface un décor en cubes derrière un bord qui avance (`rendreEffacable`), cubes volants, vide quadrillé |
| `src/blocs/film.ts` | `declarerFilm({nom, mots, plans, essais, creer})` : film et planche d'un épisode |
| `src/blocs/figurine/animaux.ts` | petit pigeon |
| `src/blocs/montage.ts` | repères dans la voix, sous-titres au mot |
| `src/blocs/remotion/FilmBlocs.tsx` | film complet : image, sous-titres, son |
| `src/blocs/moteur/` | moteur d'origine et ses décors JSON (`npx remotion studio src/blocs/index.tsx`) ; voir `references/catalogue.md` et `references/story-format.md` |
| `scripts/blocs/` | `voix.py`, `bande.py`, `planche.py`, `ville.py` (export Blender → GLB) |

## 1. Le récit : `src/videos/<slug>/recit.json`
`{voix, vitesse, graine, lignes: [{id, texte, dit?, pause?, graine?}]}` ; une idée par ligne, 200 à 260 mots pour 75 à 90 s.
- 1re phrase = la règle : « Dans cette ville, personne n'a le droit de… ». Puis 2 ou 3 exemples très courts, un détail inexpliqué,
  « Moi, c'est Marc », la faute, la visite, la vraie raison de la règle, les autres échouent, le geste, la chute qui rappelle le début.
- Phrases de 4 à 7 mots, passé composé, ton plat. L'absurde vient de la règle prise au sérieux.
- Style préféré : plein jour saturé, une règle à la conséquence visible, un compte à rebours, un narrateur qui cache quelque chose,
  une fausse victoire, puis une dernière phrase qui change le sens d'un détail du début (référence : `out/brainrot/reference-fr/`).
- Histoire, personnages et formulations originaux. Mesures détaillées : `references/script-rules.md`, `references/title-script-style.md`.
- Pas de voix Morpheus dans cette série. `dit` : orthographe pour la voix quand XTTS se trompe.

## 2. La voix (hors ligne)
```bash
npm run blocs:voix -- prises <slug> --essais 2     # une prise par ligne et par essai, en cache
npm run blocs:voix -- assembler <slug>             # choisit par transcription, écrit voix.wav et mots.json
```
Voix de la série, choisie par l'utilisateur : `"voix": "Craig Gutsy"`, `"vitesse": 1.16` (XTTS). `"piper:tom"` existe aussi (rapide, français natif) mais il l'a refusée.
Une ligne signalée : `prises <slug> --essais 5 --lignes <id>`, sinon reformuler. XTTS v2 est réservé à un usage **non commercial** :
le dire si la vidéo doit être monétisée. Ne pas envoyer le texte à un service en ligne sans accord explicite.

## 3. Les plans : `plans.ts`
Un plan commence sur un mot : `ligne`, `ligne:2` (3e mot), `ligne+0.4` (secondes après le début), `ligne>0.1` (après la fin).
Compter 1,5 s par plan (0,4 à 3 s), une coupe à chaque phrase, `file: true` pour un panoramique filé. Unités :
- rue et intérieur : une figurine mesure 5,2 unités, portes tous les 10 ; ville : `M(x, y, z)` en mètres.
- l'écran est étroit : à fov 45, largeur visible ≈ 0,47 × distance. Les sous-titres sont à 67 % de la hauteur.
- étaler une pose **avant** les coordonnées : `{...POSES.run(t), x, z, yaw}`. `rx` incline selon la profondeur, `rz` à l'écran.
- `vue(x, y, d, …)` : `d` est la position z de la caméra, pas la distance au sujet ; compter 12 à 14 unités pour un buste, 24 pour une voiture entière.
- objet important (assiette, levier, pieds) : le remonter au-dessus de 60 % de l'image, sinon le sous-titre le couvre.
- la scène est vidée à chaque image : tout vient de `t`, jamais d'un état gardé d'une image à l'autre.

## 4. Planche, puis corrections
`npm run planche:dans-cette-ville` (à dupliquer pour un nouveau film) : deux images par plan sur une planche. Chercher tête coupée, objet caché par une main,
dos qui bouche, objet vu par la tranche, plan trop sombre, voiture ou panneau devant l'objectif. Corriger et recommencer.

## 5. Le son : `sons.json`, puis `npm run blocs:bande -- <slug>`
Voix, musique baissée dessous, effets calés sur les mêmes repères. Sources : `src/blocs/sons/` (voir `usage.md`),
`sfx:<nom>` (`npm run sfx -- --list`), `syn:<nom>` (toc, croc, grondement, roucoule, aile, foule… dans `bande.py`).
Un effet par événement visible, pas à chaque coupe ; couper la musique avant une chute. Cible −16 LUFS, crête ≤ −1 dB.

## 6. Rendu et contrôle
1. Ajouter la vidéo à `src/videos/catalog.json`, puis `npm run video:sync` ; scripts `voice:`, `planche:`, `render:<slug>` dans `package.json`.
2. `npm run render:<slug>` en arrière-plan ; ne rien lancer de lourd en même temps.
3. Sur le MP4 : durée, 1080×1920, 30 i/s, AAC, images noires ou figées, niveau sonore, planche, transcription du mix.
   Dire ce qui n'a pas été écouté.

## Pièges connus
- Géométrie three nue (`TorusGeometry`…) avec une couleur en texte dans `add` : elle sort noire, faute de couleurs par sommet. Voir `tore` dans `objets.ts` de l'épisode de la lune.
- Trait fin (cils, sourcils) sur une surface claire : `MeshBasicMaterial`, sinon la lumière le délave.
- Écrire les plans avant la voix : un `mots.json` provisoire suffit pour la planche ; la refaire avec le vrai minutage.
- Écriture refusée (`Errno 22`) pendant un rendu : un autre programme tient le fichier ; réessayer.
- La ville (`public/blocs/ville.glb`) se régénère avec Blender 5.2 : commande en tête de `scripts/blocs/ville.py`.
- Bloom : seuil 1,25, sinon les murs blancs brûlent.
