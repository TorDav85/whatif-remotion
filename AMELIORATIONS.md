# Améliorations à effectuer — feuille de route

## `1.13` (10/11/2026) : dépouillage et remise à niveau technique

Passe d'équipe (4 agents + Lead) sur la dette structurelle. Détail, mesures et limites :
[consolidation-1.13.md](docs/consolidation-1.13.md). **Aucun changement visuel** : le sandbox de
la session interdisait tout rendu, la non-régression est prouvée par les métadonnées de composition
(63 ids identiques, écart 0) et les SHA-256 des fichiers de scène.

| Point | État | Où |
| --- | --- | --- |
| Catalogue unique : 10 épisodes sur 42 → tous (43/43), `Root.tsx` généré | Fait | `src/videos/catalog.json`, `scripts/check/catalog-parity.mjs` |
| Bug latent : 9 compositions `-V201` en double dès qu'un épisode entrait au catalogue | Corrigé | `src/releases/v2-01/registry.tsx`, `tests/catalog.test.ts` |
| Horloge narrative TS ↔ Python recopiée sans contrôle (17 paires) | Garde-fou : 15 paires, 198 valeurs | `tests/story-clock.test.ts` |
| JSON d'épisode non typés | Schémas zod + validation de forme | `src/core/schemas.mjs`, `npm run validate` |
| Aucun linter, aucun formateur | ESLint + Prettier (0 erreur, 97 avertissements) | `eslint.config.mjs`, `npm run lint` |
| `tests/` jamais typés | Fait : `npm run typecheck:tests`, 3 erreurs réelles corrigées | `tsconfig.test.json`, CI |
| 270 Mo de WAV générés commités | 242 fichiers hors index (−267,5 Mo), politique .gitignore unique | `docs/nettoyage-depot.md` |
| Fichiers encombrants à la racine | `50scenariomarc.txt` → `docs/idees/`, `QWEN.md` supprimé, `voix-morpheus.mp3` → `voice-samples/` | — |
| Rattrapage Prettier (288 fichiers) | **Non fait** : à lancer après une vérification pixel | §6 de la consolidation |
| Purge d'historique Git, `review/` (1,75 Go LFS), `LICENSE` | **Non fait** : décisions du propriétaire, commandes prêtes | `docs/nettoyage-depot.md` |
| `EpisodeShell` (12 shells `Marc*` identiques, 169 couleurs en dur) | **Reporté** : risqué sans comparaison pixel | §6 de la consolidation |

Priorité suivante inchangée : publier le pilote `MarcGeantCourt`, remplir `publication.json`, lire
la rétention. Sur les 30 vidéos, le rapport éditorial compte encore 15 épisodes en sous-titres
bloc, 21 sans appel à l'action et 29 « non publiée » : c'est là qu'est le gain, pas dans le code.

## `1.12` (03/11/2026) : feuille de route historique traitée

| Point (audit 1.03-test2) | État | Où |
| --- | --- | --- |
| P0 — clone neuf, `1.03-test1` | Fait : chaîne complète verte, branche supprimée | docs/versions/1.12.md |
| P1.4 — dépendances croisées | Fait (sauf versions d'une même histoire, par règle) | docs/structure.md |
| P1.5 — commandes historiques | Fait : via `video.mjs` | package.json |
| P1.6 — validateur audio | Fait : WAV présents, durée ≤ créneau, pas de chevauchement | `npm run validate` |
| P1.7 — reproductibilité | Fait : `npm run compare:stills` | écart 0 sur 40 images |
| P2.8 — affirmations « verify » | Fait : 12 sources ou calculs | JSON des scénarios |
| P2.10 — licence XTTS | Documenté : **usage commercial non couvert** | docs/legal/voix-et-licences.md |
| P3.11 — mesures | Fait : référence du 03/11/2026 | docs/benchmarks/ |
| P4.13 — CI | Fait : GitHub Actions | .github/workflows/ci.yml |
| P4.14 — protéger `main` | Reste à appliquer dans les réglages GitHub | docs/versions/1.12.md |
| 15 — `Actor`, `SHOTS`/`CUTS` partagés | Fait | src/shared/ |
| 16 — `internet-off` au catalogue | Clos en 1.13 : les 42 épisodes y sont | `src/videos/catalog.json` |
| 17 — bulles ancrées | Fait | InternetOffV1 |
| 18 — cadrage du plan à 72 s | Non revu dans 1.12 | — |
| 19 — Whisper GPU | Fait | scripts/audio/whisper_device.py |
| 20 — `.venv` déplacé | Fait : `npm run venv:check` | scripts/project/venv-check.mjs |

Priorité suivante : celles de 1.11 ci-dessous (publier le pilote, mesurer la rétention), puis le choix
d'une voix compatible avec la monétisation.


## État actuel : `1.11` (03/11/2026)

La priorité n'est plus d'ajouter du détail 3D mais d'améliorer la **rétention** : accroche immédiate,
moins de textes concurrents, une histoire qui avance par problèmes et conséquences. Point de départ :
la review de la branche `1.10` (rétention, sous-titres, CTA, transitions, mix, mesure des publications).

### Fait dans 1.11

| Recommandation de la review | Réponse dans 1.11 | Vérification |
| --- | --- | --- |
| CTA presque continus (`marc-geant`) | Pilote `MarcGeantCourt` : une seule question finale, lue par la voix | `npm run editorial` : 7 % de la durée contre 94 % pour `marc-geant` |
| Sous-titres en bloc | `CaptionTrack` + `npm run captions` : groupes de 6 mots / 32 caractères max., calés sur la voix | Rapport éditorial, planche du pilote |
| Histoire par énumération | Narration du pilote en problème → conséquence → escalade (corps qui ne suit pas, loi carré-cube, séisme, air rare) | Lecture du `narration.json` |
| Fondus noirs à chaque coupe | `transitions.ts` : coupe franche par défaut, fondu seulement aux 2 changements d'échelle | `editorial.json` du pilote |
| Mix à volumes fixes | `npm run audio:levels` : écart entre répliques, atténuation sous la voix, LUFS et crête du MP4 | `out/audio-levels/<slug>.json` |
| Couches empilées | `OverlayPolicy` : modes `story` / `science` / `climax` / `end` | Code du pilote |
| Mesurer le bon problème | `publication.json` par vidéo, métriques par plateforme (jamais fusionnées) | Rapport éditorial (« Non publiée ») |
| README et feuille de route mélangeant les versions | README et ce document recentrés sur 1.11 ; la suite de ce fichier est l'historique de 1.03-test2 | — |

### Prochaines étapes (dans l'ordre)

1. Publier `MarcGeantCourt` (et l'original pour comparaison), remplir `publication.json`, noter les points de décrochage.
   Vérification : courbe de rétention lue, au moins une hypothèse du tableau de la review confirmée ou écartée.
2. Tester les deux autres accroches (danger annoncé, question scientifique) sur le même concept, une variable à la fois.
3. Si le pilote tient, appliquer ses règles (CaptionTrack, une question, habillage par mode) aux autres épisodes Marc,
   un par un, en gardant les originaux.
4. Ajouter les champs `source` manquants signalés par `npm run editorial`.
5. Vérifier la licence XTTS (CPML) et le consentement des voix avant toute publication monétisée.

### Limites connues

- Le GPU (GTX 1660 Ti, 6 Go) refuse parfois de charger XTTS quand Windows manque de mémoire virtuelle :
  `CUDA_VISIBLE_DEVICES=-1` force le calcul sur le processeur (plus lent, même voix).
- Les transcriptions Whisper confondent certains homophones (« ses os » / « ses eaux ») : contrôle à l'oreille conseillé.

---

## Historique : audit de 1.03-test2

Audit du dépôt `whatif-remotion` réalisé le 28/10/2026 (revue statique, sans exécution
locale). Ce document compare toutes les versions et liste les améliorations restantes,
par ordre de priorité, avec pour chacune un critère de vérification.

## 1. État des versions

| Branche | Commit | Contenu | Verdict |
| --- | --- | --- | --- |
| `main` | `0f8cb9b` | Structure initiale : 3 vidéos (trou noir, nature, chaleur), scripts Piper | Référence historique, structure dépassée |
| `1.01` | `063acae` | Ajoute Nature V2, Gravité, bibliothèque d'objets extérieurs + 42 objets d'intérieur | Réservoir de fonctionnalités, absorbé par 1.02 |
| `1.02` | `9b47c25` | Réorganisation `src/videos/`, catalogue, copie de bases, XTTS multi-profils, 24 objets ville | Meilleure base — sert de fondation à 1.03-test2 |
| `1.03-test1` | `0f8cb9b` | Identique à `main` (même commit) | Branche trompeuse : ne contient aucune évolution |
| `1.03-test2` | `1.02` + correctifs | 1.02 consolidée par l'audit + ce document | Version à faire vivre et à valider en local |

Décision retenue : repartir de `1.02` plutôt que de `main`/`1.03-test1`, car elle seule
apporte le catalogue, la séparation `videos/` / `assets/` / `core/` / `shared/` et la
chaîne vocale par profils. `main` ne doit être mis à jour qu'après validation locale.

## 2. Déjà corrigé dans 1.03-test2

- Validation des scénarios avant rendu (`npm run validate`, automatique avant `still`/`render`/`prepare`).
- Cache d'ambiance par empreinte SHA-1 : un scénario modifié régénère son WAV.
- Échec explicite sur scène inconnue dans `WhatIf.tsx` (plus de filtrage silencieux).
- `sampleNum` générique : suppression du `as any`.

### Ajouté le 29/10/2026 (validation locale et nouvelle vidéo)

- Validation locale exécutée : `npm run validate`, `typecheck` et `test:project` passent
  (4 avertissements `"verify": true` restants, voir P2.8).
- Dossier déplacé vérifié : chemins relatifs, XTTS chargé depuis `.cache/` sur GPU.
- Nouvelle vidéo `InternetOffV1` avec voix vérifiée par transcription (Whisper) et
  ambiance mesurée par phase (plus de nappe de bruit continue).
- Audio généré exclu de Git (`public/<slug>/`), reconstruit par `npm run voice:*`.

## 3. P0 — À faire en premier (validation locale)

1. Cloner la branche `1.03-test2` dans un dossier neuf, puis :
   `npm ci`, `npm run validate`, `npm run typecheck`, `npm run test:project`.
   Vérification : les quatre commandes passent sans fichiers locaux préexistants.
2. `npm run video -- still whatif` puis `npm run video -- still heat`.
   Vérification : images conformes aux rendus précédents (aucun changement visuel attendu).
3. Décider du sort de `1.03-test1` (suppression ou renommage) : elle pointe sur `main`
   alors que son nom suggère la version la plus récente.
   Vérification : `git branch -a` ne laisse aucune ambiguïté sur la branche de travail.

## 4. P1 — Robustesse du code

4. Extraire les dépendances croisées entre vidéos : kit de `heat`, tour Eiffel de
   `paris-v2`, contours géographiques de `paris-v3` → vers `src/assets/` ou `src/shared/`.
   Vérification : `npm run video -- copy <slug> test-x` suivi d'un `still` réussi,
   sans import pointant vers le dossier d'une autre vidéo.
5. Unifier les commandes historiques (`render:v3`, `still:nature2`…) en alias de
   `scripts/project/video.mjs`, afin qu'elles profitent du cache par empreinte.
   Vérification : modifier un scénario puis lancer une ancienne commande régénère l'ambiance.
6. Étendre le validateur : présence des WAV vocaux quand `audio.voice` est actif,
   et durée de chaque piste par rapport à son créneau.
   Vérification : activer la voix sans pistes générées produit une erreur claire.
7. Test de reproductibilité : rendre deux fois la même frame de chaque composition et
   comparer les images.
   Vérification : images identiques à l'octet près dans le même environnement.

## 5. P2 — Contenu et voix

8. Vérifier avec sources les affirmations `"verify": true` avant publication :
   plomb à 300 °C dans un beat alors que sa fusion est à 327 °C ; record de 56,7 °C
   (Death Valley, contesté) ; acier à 550 °C ; « 1/10 du Soleil » ; « ≈ 70 jours » ;
   « New York est un second soleil » ; colonne d'air ≈ 14 km ; réseau électrique ≈ 48 h ;
   toits ≈ 50 ans ; pont ≈ 100 ans ; sommet de la tour ≈ 300 ans.
   Vérification : chaque affirmation porte une source ou est reformulée en ordre de grandeur.
9. Tester la narration sur les dix bases : `npm run video -- voice-plan <slug>` pour
   chacune, puis écoute des phrases accélérées (limite 2×).
   Vérification : aucune phrase ne dépasse son créneau ; les reformulations privilégient
   le raccourcissement à l'accélération.
10. Licence XTTS : confirmer les conditions (CPML, usage non commercial ou licence
    commerciale) avant toute publication monétisée, et documenter le consentement des
    voix clonées (profils conservés hors Git).

## 6. P3 — Performance et design

11. Mesurer avant d'optimiser : temps de rendu d'un extrait fixe, mémoire maximale,
    par composition, et consigner les résultats.
    Vérification : tableau avant/après pour chaque optimisation ; aucune optimisation sans mesure.
12. Revue visuelle sur captures à taille mobile : lisibilité des sous-titres, concurrence
    HUD/sujet, continuité des caméras, intensité des flashs.
    Vérification : captures relues vidéo par vidéo ; corriger une vidéo pilote puis généraliser.

## 7. P4 — Automatisation

13. Intégration continue (GitHub Actions) : `npm ci` → `validate` → `typecheck` →
    `test:project` → stills des compositions, sur chaque poussée.
    Vérification : une modification invalide est bloquée avant fusion.
14. Protéger `main` : fusion uniquement par pull request après passage des contrôles,
    puis publier `1.03-test2` (ou sa successeure) comme nouvelle `main` quand P0 est validé.

## 8. Constats issus d'InternetOffV1

15. Remonter `Actor` (visage, téléphone, poses) et le système `SHOTS`/`CUTS` dans
    `src/shared/`. Vérification : une deuxième vidéo les importe sans copier de code.
16. Inscrire `internet-off` dans `catalog.json`. Vérification : `npm run video -- still internet-off`
    et `npm run validate` le couvrent.
17. Bulles de dialogue ancrées sur les têtes (projection caméra → écran).
    Vérification : à chaque image, la bulle reste au-dessus du personnage qui parle.
18. Cadrage du plan à 72 s (tête coupée en haut). Vérification : planche des plans relue sans coupe.
19. Whisper sur GPU : CTranslate2 ne trouve pas `cublas64_12.dll` ; la vérification tourne
    sur CPU. Vérification : `faster-whisper` en `device='cuda'` sans erreur.
20. Recréer le `.venv` après déplacement du dossier (`pip.exe` pointe sur l'ancien chemin).
    Vérification : `.\.venv\Scripts\pip.exe --version` fonctionne.

## 9. Ordre recommandé

P0 (validation locale) → P1.4 (dépendances) → P1.6 (voix) → P2.8 (contenu) → P3/P4.
Ne pas créer de nouvelle variante graphique avant la fin du P0 : chaque nouvelle base
copie l'état du code, défauts compris.

