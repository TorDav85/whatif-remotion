---
name: delegation-qwen
description: Déléguer l'écriture d'un fichier de code (HUD, TextOverlay, narration.json, composant, script audio, enregistrement) au modèle local Qwen 3.5 via Ollama avec scripts/qwen/delegate.mjs - brief borné, fichiers de contexte, contrôle tsc/lint/JSON automatique, corrections en boucle, puis relecture par Claude. Utiliser quand l'utilisateur demande de faire travailler Qwen, le modèle local, d'économiser des jetons ou de déléguer du code ; pas pour la caméra, les décors 3D complexes ni le code partagé.
---

# Déléguer du code à Qwen 3.5 en local

Claude reste l'architecte et le relecteur ; Qwen écrit **un fichier à la fois**, à partir d'un brief
précis. Un petit modèle compile souvent du premier coup mais se trompe sur la logique : rien de ce
qu'il écrit n'est accepté sans relecture.

## 0. Vérifier la machine
`npm run qwen:doctor` : démarre Ollama si besoin, liste les modèles `qwen3.5:*`, donne le conseil VRAM.
Sur la GTX 1660 Ti (6 Go) : `qwen3.5:4b` ≈ 55 jetons/s tout en GPU (défaut) ; `qwen3.5:9b` ≈ 7 jetons/s
car il déborde sur le CPU — à réserver aux fichiers où le 4B échoue deux fois, en arrière-plan.
Modèle absent : `ollama pull qwen3.5:4b`.

## 1. Choisir ce qui se délègue
| Bon candidat (un fichier, contrat clair) | Garder pour Claude |
| --- | --- |
| `Hud.tsx`, `TextOverlay.tsx`, cartes, compteurs, jauges | `Scene3D.tsx` (plans de caméra, décor, horloge du récit) |
| `narration.json`, `timing.json`, `publication.json` | code de `src/shared/`, `src/core/` (skill `refactor-sans-regression`) |
| `Marc<Sujet>.tsx` (assemblage des calques et des `Audio`) | `Root.tsx`, `package.json`, `catalog.json` (petites insertions : plus rapide à la main) |
| copie adaptée d'un script `scripts/audio/<slug>.py` | vérification des faits, choix éditoriaux |
| petit composant isolé, utilitaire pur avec tests | toute correction après deux échecs de Qwen |

## 2. Écrire le brief (`.cache/qwen/brief-<fichier>.md`)
Modèles prêts à remplir : [briefs.md](briefs.md). Un brief qui marche avec un 4B :
- **Signature exacte** de ce qui est exporté (`export const Hud: React.FC<{t: number}>`).
- **Toutes les constantes** avec leurs valeurs (instants en secondes, couleurs, textes à l'écran).
- **L'algorithme** en une phrase quand il y en a un (« entre deux paliers, `a + (b - a) * smooth(t0, t1, t)` »).
  Ne pas le laisser deviner : c'est là qu'il se trompe.
- Les imports autorisés, et le fichier de référence à imiter pour la mise en page.
- Ce qu'il ne faut PAS faire si un piège est connu (importer `./Scene3D`, recopier une valeur en dur…).

Contexte (`--context`) : 1 fichier de référence du même rôle + les modules qu'il doit importer
(`src/core/animation.ts`, `src/shared/ui/tokens.ts`, `Scene3D.tsx` de l'épisode pour ses constantes
exportées). Rester sous ~40 000 caractères : au-delà, un 4B perd le fil.

## 3. Lancer
```
node scripts/qwen/delegate.mjs --out src/videos/<slug>/Hud.tsx --task-file .cache/qwen/brief-hud.md \
  --context src/videos/marc-congel/Hud.tsx,src/core/animation.ts,src/shared/ui/tokens.ts
```
- Fichier existant : `--edit` (Qwen reçoit la version actuelle et renvoie le fichier complet) ou `--force`.
- Plusieurs fichiers : `node scripts/qwen/delegate.mjs batch .cache/qwen/plan.json` (tâches
  `{out, taskFile, context: [...], edit?, model?}` exécutées l'une après l'autre).
- Long (9B, `--think`, lot) : lancer en arrière-plan et attendre la notification, sans sonder.
- `--dry-run` montre le prompt exact sans appeler le modèle.

Le script contrôle selon l'extension : `.ts/.tsx` → `tsc` strict (code mort, variables inutilisées) +
lint du projet (pas de `Math.random`, `Date`, `useState`, `setTimeout`, ni commentaire de brouillon) ;
`.json` → parse ; `.py` → compilation + noms jamais définis (import oublié : à l'essai, Qwen avait retiré
`whoosh` de l'import donné par le brief — `py_compile` seul ne le voyait pas, le script aurait planté à la voix). En cas d'erreur, il renvoie les messages à Qwen (`--rounds 2`).
Sortie : résumé JSON (`ok`, `rounds`, `seconds`, `errors`, `log`) ; code 0 = OK, 2 = écrit mais en échec.
Journal complet (prompt, réponses, erreurs, ancienne version) : `.cache/qwen/<horodatage>-<fichier>/`.

## 4. Relire (obligatoire, même si `ok: true`)
Lire le fichier en entier et vérifier contre le brief :
- chaque constante du brief existe, avec la bonne valeur, et est **utilisée** (pas recopiée en dur) ;
- la logique temporelle : calculer à la main 2–3 instants (avant, pendant, après un palier) ;
- textes français exacts, accents, zone sûre (rien au-dessus de y = 300 ni à droite de x = 904) ;
- pas de fonction morte, de branche inutile, de commentaire de réflexion.

Défaut trouvé → `--edit` avec un brief de correction **ciblé** (« ligne N : remplacer X par Y, ne rien
toucher d'autre »). Deux échecs sur le même point → corriger soi-même : c'est moins cher.
Une image fixe vaut mieux qu'une lecture pour un calque visuel : skill `verification-rendu`.

## 5. Rendre compte
Dire à l'utilisateur quels fichiers viennent de Qwen (modèle, rounds, durée) et ce que Claude a
corrigé derrière lui. Ne jamais présenter un fichier de Qwen non relu comme terminé.

## Pièges rencontrés
- Le 4B peut boucler et recopier le même bloc des centaines de fois : le script plafonne à 6000 jetons
  (`--max-tokens`) et applique les réglages anti-répétition de Qwen ; une réponse coupée est signalée.
- `tsc` passe alors que la logique est fausse (ex. `return smooth(0, 20, t)` laissé avant le vrai code) :
  d'où le tsc strict et la relecture.
- Il invente des constantes « standard » à la place de celles du brief : les nommer toutes. Il recopie
  aussi les valeurs de la référence (ex. fondu `START + 0.6 → START + 1.2` de marc-congel) au lieu du brief.
- Face à « variable inutilisée », il a tendance à supprimer la fonctionnalité (l'effet « pop » a disparu
  à l'essai) : le message de correction lui interdit, mais vérifier que chaque effet du brief est là.
- Sur un brief de correction en 5 points, il en applique souvent 4 : cocher chaque point à la relecture,
  et corriger soi-même le point restant plutôt que relancer.
- Ce qui marche le mieux : donner l'expression exacte (`v0 + (v1 - v0) * smooth(t0, t1, t)`,
  `toLocaleString('fr-FR', …)`) — il la recopie fidèlement.
- `--think` sur le 4B : le raisonnement peut boucler sur une contrainte chiffrée (« 13 mots max ») jusqu'au
  plafond. Le script repasse alors sans raisonnement pour les rounds suivants ; mieux vaut ne pas l'activer.
- `batch` ne réécrit pas un fichier existant : relancer un lot avec `--force` (option par défaut du lot).
- Chaque round renvoie le brief + la dernière tentative seulement ; si trois rounds n'y arrivent pas,
  le brief est flou — le réécrire plutôt qu'augmenter `--rounds`.
