# Films « blocs »

Moteur 3D et kit de personnages en plastique, pour des films verticaux au récit parlé (« Dans cette ville… »).
Mode d'emploi complet : [skill roblox-animation](../../.claude/skills/roblox-animation/SKILL.md).

## Provenance et modifications

| Dossier | Origine | Licence |
| --- | --- | --- |
| `moteur/`, `schema/`, `data/`, `sons/`, `musique/`, `remotion/{CanvasHost,Captions,Final}.tsx`, `RacineOrigine.tsx` | [Clara-Vale-Studio/roblox-animation](https://github.com/Clara-Vale-Studio/roblox-animation) 2.4.0, commit `da96495` | Apache 2.0 (`LICENSE`) |
| `figurine/kit.js` | [artemnovitckii/claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills), commit `e225238` | MIT (`figurine/LICENSE`) |
| `figurine/personnages.ts`, `figurine/kit.d.ts`, `decors/`, `montage.ts`, `remotion/FilmBlocs.tsx` | ce projet | — |

Modifications faites aux fichiers Apache 2.0 : `src/engine` renommé `moteur/` et chemins d'import corrigés
(`moteur/programs/{index,reel,sheets}.ts`, `moteur/sets/index.ts`, `remotion/`, `schema/`), `z.record` passé à deux
arguments pour Zod 4, police chargée depuis `public/blocs/polices/`.
Provenance des sons, un par un : `sons/credits.json`.

## Marc en vinyle

Les épisodes « Dans cette ville… » créent Marc avec `creerMarc()` dans [personnages.ts](figurine/personnages.ts).
Le modèle [marc.ts](figurine/marc.ts) conserve les poses et les prises `mainG` et `mainD`.
Les bras et les jambes utilisent chacun deux os. Le visage [teteMarc.ts](figurine/teteMarc.ts)
interprète les mêmes noms d'expressions que le reste de la distribution. Le kit MIT permet à ce personnage
de remplacer la texture faciale par une fonction `expression`.

Pour voir le tour complet en six secondes, ouvrir `MarcVinyle` dans le studio des blocs et choisir
`Marc`, `Marc-basket`, `Marc-rire` ou `Marc-focus` dans le paramètre `modele`.

```powershell
npx remotion studio src/blocs/index.tsx
```

[studio.ts](figurine/studio.ts) fournit les poses à Remotion et aux exports. Le ballon est réservé à la pose
`Marc-basket`. Les fichiers GLB et Blender figent les articulations dans la pose choisie.
Pour modifier les mouvements dans les films, utiliser `marc.poser(...)` sur le modèle Three.js.

Depuis la racine du projet, ces commandes créent les quatre GLB dans `out/marc-vinyle` et les deux
rendus de 3 276 × 4 096 pixels avec leur scène Blender. Le script de rendu attend dans l'ordre le nom du GLB,
l'angle en degrés, la hauteur en pixels, les échantillons par pixel et le nom de sortie sans extension.

```powershell
node scripts/blocs/marc.mjs
$blender = 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe'
& $blender -b --factory-startup -P scripts/blocs/studio-marc.py -- Marc-basket -17 4096 22 Marc-basket-4K
& $blender -b --factory-startup -P scripts/blocs/studio-marc.py -- Marc -29 4096 18 Marc-4K
```

