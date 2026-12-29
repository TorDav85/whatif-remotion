# Consolidation 1.13 — dépouillage et remise à niveau (2026-11-10)

Passage d'une équipe de 4 agents + Lead sur le dépôt, après la revue du 10/11/2026
(`AMELIORATIONS.md`, section 1.13). Objectif : faire du catalogue la source unique des
compositions, supprimer les sources de vérité doubles, outiller la qualité, alléger le dépôt.
**Aucun changement visuel n'était autorisé** : le sandbox de cette session interdit tout rendu
(Chromium/esbuild ne peuvent pas démarrer), donc aucune vérification au pixel n'était possible.

## Résultat en une ligne

| | Avant | Après |
| --- | --- | --- |
| Épisodes au catalogue | 10 / 42 | **42 / 42** |
| Compositions déclarées à la main dans `Root.tsx` | 31 | **0** (14 littérales justifiées : `Couverture`, 12 aperçus, `AudioFirstBridge`) |
| Fichiers suivis par Git | 931 (2 035 Mo) | **687 (1 768 Mo)** |
| WAV générés commités en clair | 249 (270 Mo) | **7 (2,2 Mo)** |
| Fichiers de tests | 14 | **17** |
| Tests typés | non | **oui** (`npm run typecheck:tests`) |
| Linter / formateur | aucun | **ESLint + Prettier** (0 erreur / 97 avertissements) |
| Scripts npm | 148 | 152 (+`lint`, `format`, `format:check`, `typecheck:tests`) |
| Sources de vérité de l'horloge narrative | 2 copies non vérifiées | **2 copies vérifiées** (198 valeurs comparées) |

## 1. Catalogue : 42/42 et Root.tsx généré

`src/videos/catalog.json` passe de 10 à 42 entrées (champs : `entry`, `export`, `config`,
`ambience`, `audioKind`, `audioCommand`, `frame`, `output`, `manual`). `src/videos/registry.tsx`
est régénéré (41 compositions) et `src/Root.tsx` ne garde que 14 déclarations littérales
justifiées. `scripts/project/video.mjs` gère les deux familles d'audio : les 10 ambiances `.mjs`
sont régénérées comme avant, les 32 pipelines Python (`npm run voice:<slug>`) sont sautés
proprement au lieu de planter.

**Preuve de non-régression** (`metadata-proof`, état d'avant extrait de
`.cache/checkpoint/before-team-20261110-1857.zip`) : 63 compositions numériques communes avec
`id`/`fps`/`width`/`height`/`durationInFrames` **strictement identiques**, 0 modifiée, 0 disparue,
12 aperçus de la Bibliothèque identiques textuellement, +22 ids nouveaux (uniquement des variantes
`-V201`, cf. §1.1). Écart = 0. Idempotence vérifiée : `sync` deux fois ⇒ même SHA-256 du registre.

### 1.1 Bug latent découvert : 9 compositions `-V201` en double

`src/releases/v2-01/registry.tsx` listait 9 sources explicites puis `...videos` (le catalogue).
Tant que ces 9 épisodes n'étaient pas au catalogue, aucun doublon n'apparaissait. Dès que la
migration les y a mis, la release produisait **9 ids en double** (`MarcGeant-V201`, `Mini-V201`,
`AsteroideParis-V201`, `InternetOffV1-V201`, `ParisPolarV2-V201`, `ParisPolar-V201`, `BusCold-V201`,
`CafeCold-V201`, `CafeColdV2-V201`) : Remotion refuse deux compositions de même id, le Studio
n'aurait plus chargé. Correctif : les overrides explicites priment, `...videos.filter(...)`.
L'effet de bord assumé — `Videos-2-01` passe de 20 à 42 compositions — est documenté dans
`docs/structure.md`, avec la remarque que `src/releases/v2-01/camera-lock.json` ne fige que les
caméras des ids connus.

Garde-fous ajoutés : `scripts/check/catalog-parity.mjs` (200 l., branché en `npm run check:catalog`,
exécuté par `npm test` et par la CI) et `tests/catalog.test.ts`
(5 tests, qui verrouille les valeurs 42/42/42). Ils vérifient 1 dossier = 1 entrée, l'unicité des
slugs/ids/sorties, l'existence des fichiers, la parité du registre généré avec le catalogue,
l'absence d'id en double entre `Root.tsx`, `registry.tsx` et la release, et signalent en
**avertissement** (jamais en erreur) un dossier sans `.tsx` — c'est le cas de
`src/videos/char-leclerc/`, apparu pendant la session.

## 2. Contrats JSON typés et horloge narrative sous surveillance

- `src/core/schemas.mjs` + `.d.mts` : schémas **zod** des quatre JSON d'épisode
  (`timing`, `narration`, `voice`, `publication`) avec messages en français. `zod@4.5.4` était
  transitive via `@remotion/studio` : désormais déclarée en devDependency par le Lead.
- `scripts/check/validate-scenarios.mjs` : tous les contrôles existants sont conservés
  (durées WAV, créneaux, chevauchements, ordre chronologique, `verify: true`, dimensions paires) ;
  la validation de forme et la garde `narration.duration === timing.json.duration` s'y ajoutent.
  Sortie identique : `Validation OK — 0 avertissement(s).`
- `tests/story-clock.test.ts` : les constantes recopiées entre `Scene3D.tsx` et
  `scripts/audio/<slug>.py` sont comparées. 17 paires réelles, **15 comparées (198 valeurs, 0
  divergence)**, 2 ignorées et déclarées (`marc-geant`, `marc-mini` : tableaux de triplets contre
  tableaux de temps), plus 2 homonymes de forme incomparable signalés. Démonstration d'échec faite
  hors dépôt (`CROW 30.8 → 30.9` ⇒ message nommant la constante et les deux valeurs).
- Les 4 `narration.json` qui n'avaient pas de `duration` (`bus-cold`, `cafe-cold`, `paris-polar`,
  `paris-polar-v2`) sont alignés sur leur `timing.json`. Aucun `Scene3D.tsx` ni `scripts/audio/*.py`
  modifié : les 34 fichiers ont un SHA-256 identique au checkpoint.

## 3. Outillage qualité

`eslint.config.mjs` (flat config, typescript-eslint + react-hooks), `.prettierrc.json`,
`.prettierignore`, `.editorconfig`, `tsconfig.test.json` (tests + src, strict, `noEmit`).
`@types/react-dom` installé, les deux shims écrits à la main
(`src/core/react-dom.d.ts`, `src/editor/react-dom.d.ts`) supprimés.

**Mesure inattendue, contraire à l'hypothèse de la revue** : `react-hooks/rules-of-hooks` relève
**0 violation** dans tout le dépôt (règle testée sur un fichier volontairement invalide). La dette
React réelle est de 16 `exhaustive-deps`. `npm run lint` : 0 erreur, 97 avertissements
(`no-unused-vars` 49, `no-explicit-any` 24, `exhaustive-deps` 16, `no-unused-expressions` 7,
`prefer-const` 1 ; `src/videos` 58, `src/assets` 17, `src/shared` 14). Trois règles `recommended`
dont toutes les violations préexistent dans `src/` sont en `warn` pour garder la CI verte ;
c'est commenté dans la config.

Les 3 erreurs de typage des tests (TS7016 ×2, TS7053) sont corrigées sans `as any`.
`npm test` couvre désormais `typecheck` + `typecheck:tests` + tests + validateur, et la CI gagne
les étapes « Typage des tests » et « Lint ».

Durées relevées (machine chargée par 4 agents ; « avant » = 19:05, « après » à vide plus tard) :

| Commande | Avant | Après |
| --- | --- | --- |
| `npx tsc --noEmit` | 46,2 s | 29,3 s (50,4 s sous charge) |
| `npx tsc -p tsconfig.test.json` | — | 31,1 s |
| `run-tests` (14 fichiers) | 100,8 s | 60,2 s (17 fichiers) |
| `node scripts/check/validate-scenarios.mjs` | 1,12 s | 1,08 s |
| `node scripts/check/editorial-report.mjs` | 0,25 s | 0,20 s |
| `npm run lint` | — | 13–17 s |
| `node_modules` | 18 384 fichiers / 1 201,5 Mo | 21 059 fichiers / 1 235,4 Mo |

## 4. Dépôt allégé

`.gitignore` réécrit avec une politique unique et commentée : audio **généré** ignoré
(`public/*.wav`, `public/*/*.wav`), entrées **figées** ré-incluses par négation explicite
(`public/sfx-demo/`, `public/audio-first/bridge-demo/`). 242 WAV retirés de l'index par
`git rm --cached` (index seulement, aucun fichier supprimé du disque) = **267,5 Mo** de moins dans
le suivi, chacun prouvé régénérable par un `scripts/audio/<slug>.py` (19 dossiers). 7 WAV restent
suivis (2,2 Mo) : les 4 de `bridge-demo`, `sfx-demo/transitions.wav`, et **2 résidus à trancher**
(`public/bombe-nucleaire/end.wav`, `question.wav` : absents de `narration.json`/`voice.json`, aucune
référence dans `src/`, non produits par le script actuel — conservés par prudence).
`50scenariomarc.txt` → `docs/idees/50-scenarios-marc.txt` (`git mv`), `QWEN.md` (0 octet) supprimé,
`voix-morpheus.mp3` déplacé dans `voice-samples/` (ignoré).

Détail et commandes des opérations **non exécutées** : `docs/nettoyage-depot.md`.

## 5. Journal de vérification (re-exécuté par le Lead après l'arrêt des agents)

| Commande | Résultat |
| --- | --- |
| `npx tsc --noEmit` | exit 0 |
| `npx tsc -p tsconfig.test.json` | exit 0 |
| `node .cache/team/run-tests.mjs` | 16/17 fichiers OK — seul `editor-server.test.js` échoue (`spawn EPERM`, sandbox) |
| `node scripts/check/validate-scenarios.mjs` | `Validation OK — 0 avertissement(s).` |
| `node scripts/check/catalog-parity.mjs` (`npm run check:catalog`) | `Parité du catalogue OK — 42 dossiers, 42 entrées (41 générées + 1 manuelle), 42 compositions v2.01, 1 avertissement` |
| `npm run lint` | 0 erreur / 97 avertissements |
| `node scripts/check/editorial-report.mjs` | exit 0 |
| `node scripts/project/video.mjs list` | 42 entrées |

`.cache/team/run-tests.mjs` est un runner de secours (tsc → CommonJS → exécution in-process) écrit
pour ce sandbox, où `npm run test:city` (esbuild) et `node --test` ne peuvent pas démarrer. Il ne
remplace pas `npm test` : sur une machine normale, c'est `npm test` qui fait foi.

## 6. Ce qui n'a pas été fait, et pourquoi

1. **Aucune vérification au pixel.** Le sandbox refuse Chromium et esbuild (`spawn EPERM`).
   La non-régression est prouvée par les métadonnées de composition et par les SHA-256 des 34
   fichiers de scène/audio — pas par une image. **Avant toute publication, lancer sur une machine
   avec GPU :** `npm run stills -- <Composition> --frames …` sur 3-4 épisodes, puis
   `npm run compare:stills -- <autre-checkout> …`.
2. **Rattrapage Prettier non exécuté.** 288 fichiers ne sont pas au format (`format:check` échoue).
   Volontaire : reformater `src/videos/**` en parallèle du refactor rendrait la relecture
   impossible et un passage sur des nœuds texte JSX mérite une vérification visuelle. Commande prête :
   `npx prettier --write "src/**/*.{ts,tsx}" "scripts/**/*.mjs"`, puis relire une planche.
3. **Purge d'historique Git non exécutée.** `git filter-repo` réécrit l'historique partagé : elle
   demande une décision explicite du propriétaire. Les 267,5 Mo sont hors index mais toujours dans
   l'historique (`.git` = 3 703 Mo, dont `.git/lfs` 3 398 Mo pour `review/`). Commandes exactes dans
   `docs/nettoyage-depot.md`.
4. **`LICENSE` non créée** : décision juridique du propriétaire, à croiser avec la contrainte CPML
   des voix XTTS (`docs/legal/voix-et-licences.md`).
5. **19 vulnérabilités npm** signalées par l'installation (9 modérées, 10 hautes), non traitées :
   l'essentiel vient des chaînes Remotion/webpack. À traiter par un `npm audit` dédié.
6. **152 scripts npm** : les 50 `render:*` / 42 `voice:*` restent. Le catalogue permettrait de les
   remplacer par `npm run video -- render <slug>`, mais supprimer un script casse les habitudes et
   la doc : à faire en un lot séparé, avec mise à jour du README.
7. **Duplication des épisodes** : les 12 shells `MarcXxx.tsx` et les 169 couleurs en dur restent.
   L'extraction d'un `EpisodeShell` est mécaniquement simple mais **visuellement risquée** : à faire
   seulement après le point 1, avec comparaison pixel avant/après.

## 7. Retour arrière

- Sauvegarde complète de l'avant (`src`, `scripts`, `tests`, `package.json`, `tsconfig.json`,
  `.github`, `.gitignore`) : `.cache/checkpoint/before-team-20261110-1857.zip`.
- Rien n'a été commité. `git diff` montre le travail ; `git status` montre 244 suppressions
  d'index (242 WAV + 2 shims) et 1 renommage. **Attention :** `git reset` / `git checkout -- .`
  annulerait les 242 `D` de l'index — c'est réversible (`git add` des WAV) mais autant le savoir.
- Preuve de migration réutilisable : `.cache/team/metadata-proof.json`.
