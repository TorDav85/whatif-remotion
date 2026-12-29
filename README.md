# What if… — vidéos verticales Remotion + Three.js

Vidéos « Et si… ? » et « Dans cette ville… » en 1080 × 1920, pour TikTok, YouTube Shorts et Reels. Chaque film est
une scène 3D construite en code avec Remotion et Three.js, une voix off générée en local, une bande-son synthétisée
en code et des sous-titres calés mot à mot sur la voix.

Le travail le plus avancé est la série **« Dans cette ville… »** : une règle absurde prise au sérieux, racontée à la
première personne, avec **Marc** (un garçon en survêtement bleu et baskets blanches) et **Momo** (un singe en rollers).
Les épisodes sont des histoires courtes à suspense, de 79 à 103 secondes.

> **Une seule branche de travail : `1.12`.** `main` est protégée : on y fusionne par Pull Request, une fois la CI verte.
> Les anciennes séries « Et si Marc… ? » et le style hologramme restent dans le dépôt ; leurs notes sont dans `docs/`.

Chaque méthode est détaillée dans un **skill** (`.claude/skills/`, voir [section 9](#9-skills-du-projet)).

## Sommaire

1. [Démarrer](#1-démarrer)
2. [Le studio Brainrot](#2-le-studio-brainrot)
3. [La série « Dans cette ville… »](#3-la-série--dans-cette-ville)
4. [Fabriquer un épisode](#4-fabriquer-un-épisode)
5. [Voix off et son](#5-voix-off-et-son)
6. [Vérifier](#6-vérifier)
7. [Rendre et publier](#7-rendre-et-publier)
8. [Autres séries et code partagé](#8-autres-séries-et-code-partagé)
9. [Skills du projet](#9-skills-du-projet)
10. [Branches et CI](#10-branches-et-ci)

## 1. Démarrer

Prérequis : Node 20 ou plus (la CI utilise Node 22), Python 3.12 pour la voix, idéalement une carte NVIDIA.

```powershell
npm ci
npm run dev          # Remotion Studio : toutes les compositions
```

Pour la voix locale (facultatif, une fois) :

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cu124
.\.venv\Scripts\python.exe -m pip install -r scripts/audio/xtts/requirements.txt
npm run venv:check   # après un déplacement du dossier : vérifie Python, paquets et lanceur pip
```

Le modèle XTTS v2 (≈ 1,8 Go) est téléchargé au premier usage dans `.cache/`. Les chemins sont relatifs.
Détails : [docs/voice.md](docs/voice.md).

## 2. Le studio Brainrot

Double-clique sur [Brainrot.cmd](Brainrot.cmd), ou lance `npm run brainrot`. Le studio s'ouvre sur
`http://127.0.0.1:4317` ; Ctrl+C dans le terminal l'arrête.

- **Histoires à suspense** (« Le dernier bus », …) en 45 s, 1 min 20 ou 2 min 40. Relancer la même histoire à la même
  durée donne une autre fin.
- **Histoires de comédie** en 45 s ou 1 min 20.
- **Idée libre** : écris la règle (« Dans cette ville, … ») et un détail. Le studio interroge Ollama avec `qwen3.5:4b`
  sur cette machine : compte quelques minutes sur CPU, et relis le résultat. Tu peux aussi copier le prompt dans un
  autre assistant et importer sa réponse JSON.
- **Retouches** : texte par séquence, une réplique par ligne ; prompts vidéo modifiables ; les 20 derniers épisodes
  restent dans le navigateur.
- **Export ZIP** : texte, prompts, découpage estimatif, prompt de réalisation Remotion et `recit.json`. Ce fichier
  alimente la chaîne de voix dans un nouveau dossier `src/videos/<slug>/`. Seule la voix donne les vrais repères
  temporels.

## 3. La série « Dans cette ville… »

| Épisode | Slug | Durée | Plans | Titre | Voix |
| --- | --- | --- | --- | --- | --- |
| 1 | `dans-cette-ville` | 87 s | 56 | Dans cette ville, personne ne mange le croûton | XTTS « Craig Gutsy » |
| 2 | `dans-cette-ville-lune` | 79 s | 53 | Dans cette ville, personne ne regarde la lune | XTTS |
| 3 | `dans-cette-ville-voiture` | 103 s | 61 | Dans cette ville, personne n'utilise de voiture | XTTS « Craig Gutsy » |

- **Épisode 1** : Marc mange le croûton qu'il devait laisser devant sa porte. À minuit, Momo vient lui montrer
  pourquoi c'était interdit.
- **Épisode 2** : Marc lance une crêpe trop haut et lève la tête. La lune tombe amoureuse et la ville s'envole.
- **Épisode 3** : Momo démarre la voiture que Marc cachait, et tout s'efface derrière eux. En marche arrière, tout revient,
  y compris une maison que personne n'avait plus en tête.

Le décor de l'épisode 3 utilise l'**effacement en cubes** : `src/blocs/decors/effacer.ts` peint les matériaux d'une
scène avec une frontière de cubes, des débris volants et un vide blanc quadrillé. Il est réutilisable.

Chaque épisode a son dossier `src/videos/<slug>/` : `recit.json` (texte, voix, vitesse, graine), `mots.json` (début et
fin de chaque mot), `plans.ts` (caméra et jeu de chaque plan), `monde.ts` et `objets.ts` (décor et accessoires),
`sons.json` (musique et effets calés sur les mots) et un `README.md`.

Ce qui distingue la série, dans l'ordre où le spectateur le voit :

- une règle dite dès la première phrase, puis prise au sérieux jusqu'à la chute ;
- des phrases courtes, au passé composé, sur un ton plat : l'absurde vient de la règle, pas de la voix ;
- une seule question de fin, qui rappelle le début ;
- des sous-titres mot à mot, calés sur l'audio réel.

Pour produire un épisode, la séquence est : `npm run voice:<slug>` (voix, repères, bande-son), `npm run planche:<slug>`
(contrôle visuel), `npm run render:<slug>` (MP4 final).

## 4. Fabriquer un épisode

Skill [`roblox-animation`](.claude/skills/roblox-animation/SKILL.md) : le modèle à copier est `src/videos/dans-cette-ville-voiture/`.

| Étape | Fichier | Contenu |
| --- | --- | --- |
| Récit | `recit.json` | une idée par ligne, 200 à 260 mots pour 75 à 90 s |
| Plans | `plans.ts` | un plan commence sur un mot : `ligne`, `ligne:2`, `ligne+0.4`, `ligne>0.1` ; environ 1,5 s par plan |
| Personnages | `src/blocs/figurine/personnages.ts`, `marc.ts`, `teteMarc.ts` | Marc, Momo, le maire, la boulangère et les habitants |
| Décors | `src/blocs/decors/ville.ts`, `rue.ts`, `ambiance.ts`, `effacer.ts` | ville Blender à l'échelle 3, rue à portes qui s'ouvrent, ambiances jour, nuit, intérieur |
| Montage | `src/blocs/montage.ts` | repères dans la voix, sous-titres au mot |
| Film | `index.tsx`, `film.ts` | composition et planche |

Règles de mise en scène :

- **Tout dépend du temps de la vidéo** : jamais `Date.now()`, `Math.random()` ni `useFrame`. La scène est reconstruite à
  chaque image à partir de `t`.
- **Format vertical** : le champ horizontal est étroit (≈ 47 % de la distance à fov 45). Le sujet reste entre 25 % et 70 %
  de la hauteur, rien ne passe devant l'objectif, et les sous-titres (à 67 % de la hauteur) ne cachent ni un visage ni un objet.
- **Plans** : coupes franches ; fondu au noir seulement pour un vrai changement de temps, de lieu ou d'échelle.
- **Pose** : étaler la pose avant de placer le personnage, par exemple `{...POSES.run(t), x, z, yaw}`.

## 5. Voix off et son

Skill [`voix-xtts`](.claude/skills/voix-xtts/SKILL.md).

> **Licence** : les poids XTTS v2 sont sous CPML : usage **non commercial** du modèle **et des WAV produits**.
> Une chaîne monétisée ou sponsorisée doit changer de voix. Le moteur `piper:tom` (voix française, rapide sur
> processeur) est sous AGPL v3 pour son jeu de données. Détails : [docs/legal/voix-et-licences.md](docs/legal/voix-et-licences.md).

```powershell
npm run blocs:voix -- prises <slug> --essais 2      # une prise par ligne et par essai, en cache
npm run blocs:voix -- assembler <slug>               # choisit la meilleure prise par transcription ; écrit voix.wav et mots.json
npm run blocs:bande -- <slug>                        # musique, bruitages et ambiance calés sur les mots
```

- `recit.json` porte la voix (`"voix"`), la vitesse (`"vitesse"`), la graine (`"graine"`) ; `"dit"` donne
  l'orthographe à envoyer à la voix quand XTTS se trompe.
- Une ligne qui rate se relance seule : `prises <slug> --essais 5 --lignes <id>`. Si elle rate sur toutes les prises,
  **reformuler** le texte plutôt qu'insister.
- **Toujours transcrire** après génération : une demi-phrase peut manquer ou un mot être mal entendu. La transcription
  locale utilise Whisper (modèle `small`). Un homophone n'est pas forcément une erreur de voix, une phrase manquante l'est.
- `sons.json` : `sousVoix` réduit les effets pendant la parole (0,6 dans l'épisode 3) pour que la voix reste devant.
- Bruitages synthétisés dans `scripts/blocs/bande.py` (par exemple `moteur`, `klaxon`, `cubes`, `soupir`) ; sons
  d'ambiance dans `src/blocs/sons/` (voir `usage.md`) ; `npm run sfx -- --list` liste les effets de `scripts/audio/sfx`.
- Cibles : ≈ −16 LUFS, crête ≤ −1 dB.
- GPU de 6 Go : si XTTS échoue au chargement, vérifier l'espace disque, puis `CUDA_VISIBLE_DEVICES=-1` force le CPU.
- Les prises et les pistes audio (`public/<slug>/*.wav`) ne sont pas versionnées : elles se reconstruisent avec les commandes
  ci-dessus. Les références vocales (`voice-samples/`) restent locales.

## 6. Vérifier

Skill [`verification-rendu`](.claude/skills/verification-rendu/SKILL.md).

```powershell
npm test                                   # typage, tests ville, tests projet, validation
npm run planche:dans-cette-ville-voiture   # deux images par plan, planche dans out/dans-cette-ville-voiture/planche.jpg
npm run editorial                          # sous-titres, CTA, plans longs, audio → out/editorial-report.md
```

- La planche est lue plan par plan : tête coupée, objet caché par un personnage, plan trop sombre, voiture ou panneau
  devant l'objectif, texte sur un objet. Corriger puis refaire la planche.
- Sur le MP4 : durée, 1080 × 1920, 30 i/s, AAC, images noires ou figées, niveau sonore, transcription du mix.
- Ce qui n'a pas été écouté doit être dit comme tel : la transcription et les mesures ne remplacent pas une écoute.
- Sans GPU (CI, portable) : `REMOTION_GL=swangle`.

## 7. Rendre et publier

Skills [`render-pipeline`](.claude/skills/render-pipeline/SKILL.md),
[`render-performance`](.claude/skills/render-performance/SKILL.md) et
[`export-publication`](.claude/skills/export-publication/SKILL.md).

```powershell
npm run render:dans-cette-ville-voiture    # → out/dans-cette-ville-voiture/dans-cette-ville-voiture.mp4
npm run render:queue -- nature heat --dry-run   # vidéos du catalogue : plan sans rien rendre
npm run export:publication -- <slug>            # MP4, couverture et publication.txt dans out/publication/<slug>/
```

- Un rendu complet prend plusieurs minutes : le lancer en arrière-plan et ne rien lancer de lourd en parallèle.
- Un dossier par vidéo dans `out/`, au nom du slug. `out/` n'est pas versionné.
- `REMOTION_CONCURRENCY` : 1 ou 2 avec des plans 3D ; `REMOTION_GL=vulkan` est plus rapide mais **pas identique au pixel** :
  jamais par défaut. Mesures : [docs/benchmarks/](docs/benchmarks/).
- Publier : titre public au format « Et si… ? » ; l'indication de contenu généré se coche dans chaque plateforme au moment de publier.

## 8. Autres séries et code partagé

**Série « Et si Marc… ? »** : plusieurs épisodes de 70 à 85 s (`src/videos/marc-*`), chacun avec ses propres scripts de voix. Notes : [docs/versions/1.11.md](docs/versions/1.11.md), skill [`nouvelle-video-marc`](.claude/skills/nouvelle-video-marc/SKILL.md).

**Style hologramme** (fond noir, grille cyan, objets en fil de fer émissif) : [docs/style-hologramme.md](docs/style-hologramme.md).
Kit dans `src/shared/holo/`, composition `HoloKit`.

**Vidéos de la base** : bombe nucléaire, internet coupé, café froid, Paris polaire, etc. Liste dans
[src/videos/catalog.json](src/videos/catalog.json) (50 entrées).

**Ville de référence et éditeur** : `npm run city` ouvre l'éditeur de ville sur `http://127.0.0.1:5199` ; la ville figée
des épisodes est `public/city-layouts/ville-reference.json` ([guide](docs/ville-reference.md)).

| Besoin | Emplacement |
| --- | --- |
| Animations, calculs, noms de publication | `src/core/` |
| Plans de caméra, projection, kit instancié, ciel | `src/shared/three/` |
| Personnages (Marc, Actor, ArticulatedPerson) | `src/shared/characters/` |
| Hologramme | `src/shared/holo/` |
| Sous-titres, habillage, zones sûres | `src/shared/captions/`, `src/shared/ui/` |
| Objets génériques, ville | `src/assets/` |

Règle d'imports : une vidéo n'importe pas le dossier d'une autre vidéo, sauf une version de la même histoire.
Un déplacement de code se prouve par `npm run compare:stills` (écart attendu : 0).

## 9. Skills du projet

Dans `.claude/skills/`, découverts automatiquement par Claude Code.

| Skill | Pour |
| --- | --- |
| [roblox-animation](.claude/skills/roblox-animation/SKILL.md) | un film « Dans cette ville… » : récit, voix, 3D, sous-titres, bande-son, MP4 vérifié |
| [whatif-ghostwriter](.claude/skills/whatif-ghostwriter/SKILL.md) | narration française calée sur les créneaux, écrite pour la rétention |
| [camera-realisateur](.claude/skills/camera-realisateur/SKILL.md) | cadrer et découper les plans en 9:16 |
| [voix-xtts](.claude/skills/voix-xtts/SKILL.md) | voix off, transcription, niveaux, licence |
| [verification-faits](.claude/skills/verification-faits/SKILL.md) | sourcer ou calculer chaque chiffre avant publication |
| [verification-rendu](.claude/skills/verification-rendu/SKILL.md) | tests, planches, non-régression, contrôle du MP4 |
| [render-pipeline](.claude/skills/render-pipeline/SKILL.md) | file de rendu du catalogue, reprises |
| [render-performance](.claude/skills/render-performance/SKILL.md) | mesurer et accélérer le rendu |
| [export-publication](.claude/skills/export-publication/SKILL.md) | dossier de publication |
| [publication-et-stats](.claude/skills/publication-et-stats/SKILL.md) | préparer la publication, suivre les métriques |
| [refactor-sans-regression](.claude/skills/refactor-sans-regression/SKILL.md) | déplacer du code partagé sans changer une image |
| [editeur-ville](.claude/skills/editeur-ville/SKILL.md) et [whatif-asset-expert](.claude/skills/whatif-asset-expert/SKILL.md) | ville, assets 3D |
| [delegation-qwen](.claude/skills/delegation-qwen/SKILL.md) et [video-qwen](.claude/skills/video-qwen/SKILL.md) | écriture de fichiers par Qwen 3.5 en local (Ollama), relue ensuite |

## 10. Branches et CI

**CI** ([ci.yml](.github/workflows/ci.yml)) à chaque push et Pull Request : `npm ci`, validation, typage, tests,
rapport éditorial et planches de deux vidéos en WebGL logiciel.
**`main`** : suppression et force-push interdits ; fusion par Pull Request avec le contrôle `checks` vert.

**Branche de travail : `1.12`.** Elle regroupe la série « Dans cette ville… », la ville de référence, l'hologramme,
la bombe nucléaire et l'accélération du rendu ([notes](docs/versions/1.12.md)). Les branches précédentes (`1.10`, `1.11`)
ont leurs notes dans `docs/versions/`.

Pour essayer une idée à part, préférer une branche dans ce dossier ; un worktree se retire avec `git worktree remove`
une fois fusionné.

**Dépôt** : des fichiers lourds (GLB de la ville, polices, MP4) sont versionnés directement. Git LFS est recommandé
pour les prochains ajouts.
