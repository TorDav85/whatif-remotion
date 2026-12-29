# Structure du projet

```text
src/
  index.ts                 entrée Remotion
  Root.tsx                 dossiers Videos et Bibliotheque dans le Studio
  videos/
    catalog.json          43 bases : entrée, export, config, audio, sortie
    registry.tsx          42 compositions générées par npm run video:sync
    whatif/                trou noir original, narration XTTS
    nature/                humanité disparue V1
    nature-v2/             humanité disparue V2, importée de 1.01
    gravity/               gravité coupée, importée de 1.01
    heat/                  température croissante
    paris-v2/              trou noir à Paris V2
    paris-v3/              Paris → galaxie V3
    paris-v4/              variante cartoon et système solaire
    paris-v6/              variante hivernale
    paris-tiktok/          montage de 70 secondes
  assets/
    city/index.ts          collection 1.02 : 24 objets de ville et d'extérieur
    city/CityShowcase.tsx  présentation AssetsVille
    index.ts               objets d'extérieur réutilisables
    interior/index.ts      objets d'intérieur réutilisables
    Showcase.tsx           planche des objets d'extérieur
    interior/InteriorShowcase.tsx
  core/
    animation.ts           rng, smooth, sampleNum, clamp01
    temperature.mjs        courbe et créneaux partagés de Chaleur, pour le rendu et le TTS
    physics.ts             calculs physiques et formats français
  shared/
    audio/VoiceTrack.tsx   lecture synchronisée des pistes vocales
    three/common.tsx       caméra, étoiles et textures de halo
    three/SkyDome.tsx      ciel en dégradé
    three/EarthGlobe.tsx   globe procédural, avec position géographique configurable
    ui/tokens.ts           typographie et types d'affichage communs
scripts/
  project/video.mjs        catalogue, copie d'une base, aperçu, rendu
  audio/                  ambiances, Piper, voix Windows, lanceur Python
    xtts/                 préparation, génération, utilitaires, dépendances Python
  assets/                 téléchargement des planètes et préparation géographique
  export/                 scénario, SRT et texte de publication TikTok
  check/                  validation des scénarios, parité du catalogue, pistes et MP4 XTTS
docs/                     guides courts, historique, provenance des imports
public/                   ressources utilisées par Remotion
out/                      images et vidéos rendues
voice-samples/            profils vocaux privés, exclus de Git
```

## Une vidéo se reprend depuis son dossier

Le JSON contrôle les textes, timings, sons et paramètres de mise en scène. Le fichier
`WhatIf…tsx`, `Nature.tsx`, `Heat.tsx` ou `Gravity.tsx` assemble les scènes. Le décor et
l'habillage de cette vidéo restent à côté du scénario.

`catalog.json` est l'unique source de vérité des compositions du dossier `Videos` : il liste les
42 bases de `src/videos/`, avec pour chacune `entry`/`export`, `config`, `ambience`, `audioKind`,
`audioCommand`, `output`, et `frame` (facultatif : aperçu au milieu de la vidéo à défaut). Les
dimensions et la durée du Studio sont lues dans le `config` JSON de chaque base : inutile de les
recopier dans `Root.tsx`. `registry.tsx` est généré (41 compositions) et `Root.tsx` ne garde que
les compositions hors catalogue : `Couverture` (image unique), les 12 aperçus `Bibliotheque`, et
`AudioFirstBridge` (`manual: true` dans le catalogue, car sa durée vient d'`calculateMetadata` et
non de `Math.round(duration × fps)`). Après une modification du catalogue : `npm run video:sync`.

Audio : `audioKind: "ambience"` (défaut, `ambience` est un `.mjs` régénéré par `npm run prepare`)
ou `audioKind: "python"` (`ambience` est un `scripts/audio/<slug>.py` ; `prepare` saute alors la
préparation et le pipeline se lance à la demande avec `audioCommand`, ex. `npm run voice:marc-geant`).
`catalog.json` reste tolérant : `ambience` est optionnel, `frame` et `manual` aussi.

Vérification de la source unique (aucun rendu nécessaire) : `npm run check:catalog`, exécuté par
`npm test` et par la CI (1 dossier = 1 entrée, ids uniques, parité de
`registry.tsx`, aucun id déclaré deux fois entre `Root.tsx`, `registry.tsx` et le registre
v2.01) ; les mêmes invariants tournent dans `tests/catalog.test.ts`, qui verrouille les valeurs
(42/42/42). Un dossier sans `.tsx`
(ébauche d'épisode) est ignoré du catalogue et signalé en avertissement, jamais en erreur.

Effet de bord assumé : le dossier Studio `Videos-2-01` liste `releaseVideos201` = overrides
explicites + catalogue filtré, il passe donc de 20 à 42 compositions avec la migration. Les
variantes `-V201` dont l'id n'était pas connu de `src/releases/v2-01/camera-lock.json` héritent
d'un cadrage par défaut : aucune de ces 22 nouvelles variantes n'a encore été rendue.

## Ce qui est partagé

Un nouvel objet générique va dans `src/assets/`. Une animation numérique commune va
dans `src/core/animation.ts`. Un élément de rendu commun va dans `src/shared/`.
Ces modules n'importent aucun scénario de vidéo.

Depuis 1.12, les éléments empruntés d'une vidéo à l'autre vivent hors des dossiers vidéo :

| Élément | Emplacement |
| --- | --- |
| Kit instancié (bâtiments, fenêtres, piétons, arbres, feu), ex-`heat/kit` | `src/shared/three/instanced.tsx` (`heat/kit` le réexporte et garde `HeatEnv`) |
| Tour Eiffel stylisée, ex-`paris-v2` | `src/assets/EiffelLowPoly.tsx` |
| Contours des terres, ex-`paris-v3/land.json` | `src/assets/data/world-land.json` |
| Quartier de Paris, ex-`paris-polar-v2/ParisDistrict` | `src/shared/three/ParisDistrict.tsx` |
| Personnage articulé, ex-`bus-cold` | `src/shared/characters/ArticulatedPerson.tsx` |
| Personnage expressif `Actor`, ex-`internet-off` | `src/shared/characters/Actor.tsx` |
| Four géant, ex-`marc-four` | `src/shared/sets/Oven.tsx` |
| Liste de plans `SHOTS` / `CUTS` | `src/shared/three/shots.ts` |
| Ville de référence : monde figé, lieux, cadrages, API épisode ([guide](ville-reference.md)) | `src/assets/city/reference/`, `public/city-layouts/ville-reference.json` |
| Style hologramme néon / X-ray (kit, oiseau, ligne HT) ([guide](style-hologramme.md)) | `src/shared/holo/`, `src/assets/holo/` |
| Films « blocs » façon Roblox (moteur, figurines, rue, ville Blender, montage à la voix) ([guide](../src/blocs/README.md)) | `src/blocs/`, `scripts/blocs/`, `public/blocs/` |
| Projection 3D → écran, bulles de dialogue | `src/shared/three/projection.ts`, `src/shared/ui/SpeechBubble.tsx` |

**Règle d'imports.** Une vidéo n'importe pas le dossier d'une autre vidéo, sauf une version
ou un épisode de la même histoire : `cafe-cold-v2` → `cafe-cold`, `paris-polar-v2` → `paris-polar`,
`marc-salaire-2` → `marc-salaire`, `marc-salaire-3` → `marc-salaire-2`, `marc-geant-court` → `marc-geant`,
`paris-v2` → le cadre `whatif`. Tout le reste passe par `src/assets/` ou `src/shared/`.
Vérification : `grep -rn "from '\.\./[a-z0-9-]*/" src/videos` ne liste que ces cas.

Les anciens chemins sont dans [path-migration.json](path-migration.json).
Une sauvegarde de l'état avant réorganisation est conservée localement sous
`.cache/backups/before-layout-1.01/`.

