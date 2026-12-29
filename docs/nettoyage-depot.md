# Nettoyage du dépôt — audio généré hors index (1.12 → 1.13)

Document de suivi du dépouillage. Rédigé par l'agent `hygiene` (task-4) le 2026-11-10.
Le dépôt était partagé par 3 autres agents pendant l'opération : **seul l'index Git a été modifié,
aucun commit n'a été créé**. Les suppressions ci-dessous restent donc *staged* jusqu'à la relecture
du Lead et au commit final.

## 1. Le problème

Le validateur (`scripts/check/validate-scenarios.mjs`, lignes 35-36) et l'ancien `.gitignore` supposaient
que l'audio généré n'était pas versionné ; en réalité 249 WAV (269,6 Mo) étaient suivis comme blobs Git
normaux, dont `public/marc-mini/ambience.wav` (14,3 Mo). Deux fichiers traînaient à la racine
(`50scenariomarc.txt` suivi, `QWEN.md` vide non suivi, `voix-morpheus.mp3` non suivi), et la politique
audio du README contredisait `.gitignore`.

La politique retenue est unique :

- **audio généré = jamais versionné** (il se reconstruit par une commande) ;
- **entrées figées = versionnées** (aucune commande ne les reconstruit telles quelles).

## 2. Mesures avant / après

Mesures faites le 2026-11-10, avant commit (index modifié, fichiers toujours sur le disque).

| Mesure | Avant | Après | Delta |
| --- | --- | --- | --- |
| Fichiers suivis (`git ls-files`) | 931 | 689 | **−242** |
| Poids suivi (somme des fichiers du working tree) | 2 035,1 Mo | 1 767,7 Mo | **−267,5 Mo** |
| WAV suivis | 249 | 7 | **−242** |
| Poids des WAV suivis | 269,6 Mo (282 718 294 o) | 2,2 Mo (2 265 846 o) | **−267,5 Mo** |
| `.git` (dont `.git/lfs` = 3 398,4 Mo / 75 objets) | 3 703,0 Mo | 3 703,0 Mo | inchangé (voir §5 : `git rm --cached` ne purge pas l'historique) |
| `review/` suivi (39 MP4 LFS + 5 PNG + 5 json/md) | 1 755,2 Mo, 49 fichiers | idem | à sortir manuellement (§5.2) |
| WAV présents sur le disque (`public/**`) | 447 | 447 | inchangé — le rendu et le validateur lisent le disque |

Note : la somme « avant » a été reconstituée en ajoutant le lot retiré (280 452 448 o) à la mesure
« après » ; elle redonne bien les 2 035 Mo mesurés par le Lead. Le poids affiché est celui du working
tree (mêmes fichiers qu'`git ls-files`), pas la taille des objets compressés dans `.git`.

## 3. Ce qui a été fait

### 3.1 242 WAV générés retirés de l'index (267,5 Mo)

Commande exacte (index seulement, `--cached` : **aucun fichier supprimé du disque**) :

```bash
git rm --cached -- 'public/*/*.wav' \
  ':(exclude)public/audio-first/bridge-demo/*.wav' \
  ':(exclude)public/sfx-demo/*.wav' \
  ':(exclude)public/bombe-nucleaire/end.wav' \
  ':(exclude)public/bombe-nucleaire/question.wav'
```

Preuve de régénérabilité, fichier par fichier : chaque script `scripts/audio/<slug>.py` a
`SLUG = '<slug>'` et passe par `scripts/audio/episode.py` (`run()`), qui écrit
`public/<slug>/<id>.wav` pour **chaque beat de `src/videos/<slug>/narration.json`** et
`public/<slug>/ambience.wav` (`episode.py` lignes 185-233 et 293). Les noms de WAV présents dans
l'index ont été confrontés un à un à `narration.json` (`id` des beats) + `ambience.wav` :
**242/242 couverts**, répartis sur 19 dossiers d'épisode.

| Slug (dossier `public/`, 19) | WAV retirés | Commande de reconstruction |
| --- | --- | --- |
| `asteroide-paris` | 11 | `npm run voice:asteroide` (alias du script `asteroide-paris.py`) |
| `avion-portance` | 8 | `npm run voice:avion-portance` |
| `bombe-nucleaire` | 13 | `npm run voice:bombe-nucleaire` |
| `marc-branchies` | 13 | `npm run voice:marc-branchies` |
| `marc-congel` | 15 | `npm run voice:marc-congel` |
| `marc-deux-lunes` | 14 | `npm run voice:marc-deux-lunes` |
| `marc-four` | 15 | `npm run voice:marc-four` |
| `marc-geant` | 15 | `npm run voice:marc-geant` |
| `marc-geant-court` | 10 | `npm run voice:marc-geant-court` |
| `marc-insomnie` | 14 | `npm run voice:marc-insomnie` |
| `marc-invisible` | 13 | `npm run voice:marc-invisible` |
| `marc-mini` | 15 | `npm run voice:marc-mini` |
| `marc-noix` | 13 | `npm run voice:marc-noix` |
| `marc-salaire` | 14 | `npm run voice:marc-salaire` |
| `marc-salaire-2` | 14 | `npm run voice:marc-salaire-2` |
| `marc-salaire-3` | 14 | `npm run voice:marc-salaire-3` |
| `marc-soif` | 15 | `npm run voice:marc-soif` |
| `oiseau-haute-tension` | 8 | `npm run voice:oiseau-haute-tension` |
| `tunnelier` | 8 | `npm run voice:tunnelier` |
| **Total** | **242** | |

Les nouvelles bases (`foudre-avion`, `marc-noir`, `marc-percer`, `porte-conteneurs`, `poule-oeuf`)
avaient déjà de l'audio non suivi dans `public/` ; la nouvelle politique l'ignore désormais
(plus de `?? public/...` dans `git status`).

### 3.2 7 WAV conservés dans l'index (2,2 Mo)

| Fichiers | Poids | Raison |
| --- | --- | --- |
| `public/audio-first/bridge-demo/{ambience,bridge,impact,metal}.wav` | 0,9 Mo | Entrée figée de la démo `AudioFirstBridge` : référencée comme `audioFile`/`ambienceFile` par `src/videos/audio-first-bridge/compiled-timeline.json`. `npm run audio:first` **produit** ce dossier (`--media-id bridge-demo`), il ne le consomme pas comme entrée versionnée. |
| `public/sfx-demo/transitions.wav` | 1,1 Mo | Entrée figée de la démo `Transitions` (`src/assets/TransitionsShowcase.tsx`). Techniquement régénérable (`node scripts/audio/sfx/render.mjs public/sfx-demo/transitions.cues.json public/sfx-demo/transitions.wav`), mais conservé sur décision de la tâche : c'est l'asset écouté par la démo, sa feuille `transitions.cues.json` doit rester versionnée avec lui. |
| `public/bombe-nucleaire/end.wav`, `public/bombe-nucleaire/question.wav` | 0,2 Mo | **Résidus** : absents de `narration.json` et de `voice.json` (12 beats), aucune référence dans `src/`, non produits par le script actuel. Conservés par prudence (pas de commande de reconstruction actuelle) — à trancher par le propriétaire : suppression du fichier + `git rm` dans un commit séparé, ou réintégration au storyboard. |

### 3.3 `.gitignore` : politique unique et commentée

Réécrit intégralement (27 lignes ajoutées / 31 supprimées). Règles d'audio :

```gitignore
public/*.wav          # ambiances globales (npm run ambience*)
public/*/*.wav        # audio d'épisode (npm run voice:<slug>)
public/reference.json
public/voice
public/voice-*/
public/bus-cold/ public/cafe-cold/ public/cafe-cold-v2/       # anciennes bases
public/paris-polar/ public/paris-polar-v2/ public/internet-off/
public/audio-first/*  !public/audio-first/bridge-demo/
!public/sfx-demo/     !public/sfx-demo/*.wav                   # audio figé : exception explicite
voice-samples/                                                 # références vocales, locales
```

`.gitattributes` est **inchangé** : il ne sert qu'aux MP4 de `review/` (`filter=lfs`).
Conséquence : après un `git clone`, l'audio d'épisode est absent — c'est voulu ; il se régénère
par `npm run voice:<slug>`. `validate-scenarios.mjs` l'accepte (il convertit un WAV absent en
*avertissement* quand `git check-ignore` le confirme ignoré, ligne 35-36) et, dans ce dépôt de
travail, les WAV sont toujours sur le disque : `node scripts/check/validate-scenarios.mjs` reste vert.

### 3.4 Fichiers de la racine

- `git mv 50scenariomarc.txt docs/idees/50-scenarios-marc.txt` (1 insertion / 1 suppression d'index,
  rename `R`). Les 2 liens du README mis à jour (§3.5).
- `QWEN.md` (0 octet, non suivi) supprimé.
- `voix-morpheus.mp3` (553 028 o, non suivi) déplacé vers `voice-samples/voix-morpheus.mp3`
  (dossier ignoré par Git : vérifié `git check-ignore`).

### 3.5 README.md — 3 modifications ciblées (5 insertions / 4 suppressions de ma part)

1. §3 lien `[50scenariomarc.txt](50scenariomarc.txt)` → `[50-scenarios-marc.txt](docs/idees/50-scenarios-marc.txt)`.
2. §« Prochaines étapes » : même correction de lien.
3. §6 « Voix off et son » : la phrase « les pistes des vidéos (`public/<slug>/`) le sont » (fausse et
   contraire à `.gitignore`) est remplacée par la politique réelle (audio généré jamais versionné,
   entrées figées seules commitées, renvoi vers ce document).

## 4. Vérifications exécutées (résultats exacts)

| Commande | Résultat |
| --- | --- |
| `node scripts/check/validate-scenarios.mjs` | `Validation OK — 0 avertissement(s).` (code de sortie 0) — mesuré avant **et** après les changements |
| `git ls-files '*.wav'` | 7 fichiers (avant : 249) |
| `git ls-files` | 689 fichiers (avant : 931) |
| `git status --short` | 293 lignes au relevé : **242 `D` d'index** (WAV retirés) + **1 `R`** (`git mv` du .txt) = les 243 lignes de task-4 ; les 50 autres lignes sont le travail concurrent des autres agents (29 `M`, 21 `??`) |
| Fichiers toujours sur le disque | `public/**` = 447 WAV, dont `public/marc-mini/ambience.wav` (14 994 044 o) : `Test-Path` = vrai |
| `git check-ignore` | `voice-samples/voix-morpheus.mp3` ignoré ; WAV des dossiers d'épisode ignorés ; bridge-demo et sfx-demo **non** ignorés (exceptions actives) |
| Taille `.git` | 3 703,0 Mo (`.git/lfs` : 3 398,4 Mo, 75 objets) |
| Taille `review/` | 1 755,2 Mo suivis, 49 fichiers dont 39 MP4 = 1 751,6 Mo (LFS) |

Contrôle de la preuve audio refait le 2026-11-10 : 242/242 fichiers retirés retrouvés dans
`narration.json`/`ambience.wav` de leur script ; 7 fichiers conservés = 4 bridge-demo + 1 sfx-demo
+ 2 résidus bombe.

## 5. Opérations manuelles NON exécutées (commandes exactes)

### 5.1 Purge d'historique des WAV — réécrit l'historique, à faire sur un clone

`git rm --cached` ne supprime **rien** de l'historique : les 280 Mo de WAV sont toujours dans
`.git` (c'est pour cela que `.git` reste à 3,7 Go). La purge est destructive pour l'historique
partagé ; elle se fait sur un clone jetable, puis republication forcée et re-clone de l'équipe.

```bash
# 1) clone miroir (ne JAMAIS lancer ceci sur le dépôt de travail partagé)
git clone --mirror <url-du-depot> whatif-remotion.git
cd whatif-remotion.git

# 2) liste des WAV générés présents dans tout l'historique (hors entrées figées)
git log --all --pretty=format: --name-only --diff-filter=A \
  | sort -u | grep -E '^public/[^/]+/[^/]+\.wav$' \
  | grep -v -E '^public/(sfx-demo|audio-first/bridge-demo)/' > ../wav-generes.txt
wc -l ../wav-generes.txt   # attendu : 242 aujourd'hui (les WAV retirés restent des ajouts historiques)

# 3) réécriture de toutes les branches et tags
git filter-repo --force --invert-paths --paths-from-file ../wav-generes.txt

# 4) republication (prévenir l'équipe : tous les clones doivent être refaits)
git push --force --mirror
cd .. && rm -rf whatif-remotion.git wav-generes.txt
```

Après la purge, sur chaque clone de travail :

```bash
git fetch --all --prune && git reset --hard origin/<branche>
git gc --prune=now            # ou : git reflog expire --expire=now --all && git gc --prune=now --aggressive
```

Ordre recommandé : faire 5.2 **dans la même passe `filter-repo` que 5.1**, c'est-à-dire ajouter
`--path review/` à la commande de l'étape 3 de 5.1 (les deux réécritures n'en font qu'une)

### 5.2 Sortie de `review/` du dépôt (1,75 Go de LFS)

Deux étages, à faire dans cet ordre.

**a) Arrêt du suivi courant** (non destructif, garde l'historique et les fichiers locaux) :

```bash
git rm -r --cached review
printf 'review/\n' >> .gitignore
git commit -m "chore: sortir review/ du suivi (MP4 LFS conservés hors dépôt)"
```

**b) Sortie complète, historique et LFS compris** (sur le clone miroir de 5.1, à faire avant la
purge des WAV ou dans la même passe) :

```bash
# dans le miroir, après le clone --mirror
git filter-repo --force --invert-paths --path review/
# puis, édition manuelle : retirer de .gitattributes la ligne
#   review/**/*.mp4 filter=lfs diff=lfs merge=lfs -text
git add .gitattributes && git commit -m "chore: retirer la règle LFS de review/"

# sur les clones de travail, une fois la republication faite :
git lfs prune --verify-remote   # supprime les objets LFS devenus non référencés (~3,4 Go dans .git/lfs)
```

Les MP4 doivent alors vivre hors Git (GitHub Releases, stockage objet, disque partagé) ; mettre à
jour le README (`review/` est cité aux §« rendus contrôlés » et `git lfs` dans les prérequis).

### 5.3 Création d'un `LICENSE` — décision du propriétaire, fichier NON créé

Le dépôt n'a pas de licence. **Ne pas créer le fichier à sa place** : le choix a des conséquences
légales (et la voix XTTS v2 est sous CPML « non commercial », voir `docs/legal/voix-et-licences.md`).
Une fois le choix fait :

```bash
# 1) décider : MIT (code permissif) ou CC BY-NC-SA 4.0 (cohérent avec la contrainte CPML des WAV)
# 2) écrire LICENSE à la racine avec le texte intégral de la licence retenue
git add LICENSE
git commit -m "docs: ajouter la licence du dépôt"
# 3) reporter la décision dans README.md (§ licence) et docs/legal/
```

## 6. Risques et points de vigilance

- **Suppressions non commitées** : les 242 `D` + 1 `R` sont seulement dans l'index. Un
  `git checkout -- .`, `git reset` ou `git stash` lancé par un autre agent pendant la relecture les
  annulerait. Les fichiers, eux, sont intacts sur le disque.
- **Validateur** : reste vert *dans ce dépôt* parce que les WAV sont sur le disque. Dans un clone
  frais, les WAV d'épisode seront absents → avertissements (pas erreurs), et tout rendu exige
  `npm run voice:<slug>` au préalable.
- **Règle `public/*/*.wav` large** : toute future entrée audio figée devra être ré-incluse par une
  négation commentée, comme `public/sfx-demo/`. À vérifier lors d'un ajout d'asset audio.
- **CRLF** : `.gitignore` a été écrit en LF ; Git normalise au prochain checkout (avertissement
  bénin, aucune conséquence sur le contenu).
- **Deux résidus** (`bombe-nucleaire/end.wav`, `question.wav`) restent suivis : décision propriétaire.
- **Travail concurrent** : `git status` contient aussi les modifications des autres agents ; le
  relevé de task-4 est isolé par les compteurs `D`/`R` ci-dessus.
- **LFS** : `filter-repo` réécrit aussi les pointeurs LFS des MP4 de `review/` ; ne pas oublier
  `git lfs prune` sur les clones, sinon `.git/lfs` reste à 3,4 Go.

## 7. Rejouer les contrôles

```bash
node scripts/check/validate-scenarios.mjs     # doit finir par : Validation OK — 0 avertissement(s).
git ls-files '*.wav'                          # 7 fichiers
git ls-files | wc -l                          # 689
git status --short | wc -l                    # 243 lignes de task-4 (en l'absence d'autres agents)
```
