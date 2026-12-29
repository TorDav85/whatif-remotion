---
name: video-qwen
description: Produire une nouvelle vidéo « Et si… ? » en déléguant l'écriture des fichiers au modèle local Qwen 3.5 (Ollama) - Claude découpe l'épisode, écrit Scene3D et les briefs, Qwen écrit narration, HUD, textes, assemblage et script audio en lot, Claude relit, corrige, enregistre, vérifie et rend. Utiliser quand l'utilisateur veut une nouvelle vidéo « avec Qwen », « en local », « en déléguant » ou en économisant des jetons ; pour une vidéo entièrement écrite par Claude, utiliser nouvelle-video-marc.
---

# Nouvelle vidéo avec Qwen 3.5 en local

Même livrable que le skill `nouvelle-video-marc` (le lire : structure du dossier, voix, enregistrement,
pièges). Ici le travail est réparti : **Claude décide et relit, Qwen tape**. Mécanique de délégation,
contrôles et relecture : skill `delegation-qwen` ; modèles de briefs : `.claude/skills/delegation-qwen/briefs.md`.

## 0. Préparer
- `npm run qwen:doctor` (Ollama lancé, `qwen3.5:4b` présent).
- Fixer avec l'utilisateur : sujet, durée (80–85 s ou 40–45 s), décor (rue `CityBase`, intérieur, espace).
- Slug `marc-<sujet>` ; dossier `src/videos/marc-<sujet>/` ; briefs dans `.cache/qwen/marc-<sujet>/`.

## 1. Claude : la colonne vertébrale (pas délégable)
1. **Découpage** : 8 à 12 temps avec leur créneau `[début, fin]` et l'événement visuel de chacun.
2. **`Scene3D.tsx`** : horloge du récit en constantes exportées (instants, paliers, `CUTS`), fonctions
   exportées utiles aux calques (`tempAt(t)`, `coldAt(t)`…), décor, personnages, `SHOTS` (skill
   `camera-realisateur`). C'est le contrat que tous les autres fichiers importent : il doit compiler
   avant de lancer Qwen (`npx tsc --noEmit`).
3. `timing.json` (à la main, 5 lignes).
4. **Enregistrer tout de suite** pour pouvoir faire des planches pendant que Qwen travaille : une ligne dans
   `src/videos/catalog.json` (même forme que les voisines, une entrée par ligne), `npm run video:sync`
   (régénère `src/videos/registry.tsx` ; ne pas toucher `Root.tsx`), `voice:`/`render:` dans `package.json`.
   Composition provisoire `Marc<Sujet>.tsx` = `ThreeCanvas` + `Scene3D` seul ; Qwen la réécrit au lot 2.
5. Planche de la scène (`npm run stills -- Marc<Sujet> --frames …`, skill `verification-rendu`) et
   corrections de cadrage **pendant** le lot 1 : la scène n'est pas son affaire.

## 2. Qwen : un lot de fichiers
Écrire un brief par fichier (modèles de `briefs.md`), en recopiant les **noms exacts** des exports de
`Scene3D.tsx`, puis `.cache/qwen/marc-<sujet>/plan.json` dans cet ordre (chaque fichier peut servir de
contexte au suivant) :
```json
[
  {"out": "src/videos/marc-<sujet>/narration.json", "taskFile": ".cache/qwen/marc-<sujet>/narration.md",
   "context": ["src/videos/marc-congel/narration.json"]},
  {"out": "src/videos/marc-<sujet>/Hud.tsx", "taskFile": ".cache/qwen/marc-<sujet>/hud.md",
   "context": ["src/videos/marc-congel/Hud.tsx", "src/core/animation.ts", "src/shared/ui/tokens.ts", "src/videos/marc-<sujet>/Scene3D.tsx"]},
  {"out": "scripts/audio/marc-<sujet>.py", "taskFile": ".cache/qwen/marc-<sujet>/audio.md",
   "context": ["scripts/audio/marc-congel.py", "scripts/audio/episode.py"]},
  {"out": "src/videos/marc-<sujet>/publication.json", "taskFile": ".cache/qwen/marc-<sujet>/publication.md",
   "context": ["src/videos/marc-congel/publication.json"]}
]
```
Lancer en arrière-plan : `node scripts/qwen/delegate.mjs batch .cache/qwen/marc-<sujet>/plan.json`
(≈ 1–2 min par fichier avec le 4B ; bien plus avec `--think` ou le 9B). Pendant ce temps, relire ce
qui est déjà sorti ou préparer la suite ; ne pas sonder la sortie.

## 3. Claude : relire chaque fichier (checklist de `delegation-qwen` §4)
- `narration.json` : créneaux = découpage, densité ≤ 2,6 mots/s, une seule question finale, sources ;
  retravailler le texte avec le skill `whatif-ghostwriter`, chiffres avec `verification-faits`.
- `Hud.tsx` : calculer 2–3 instants à la main ; constantes importées de `Scene3D`, pas recopiées.
- Script audio : `SLUG`, instants recopiés de `Scene3D.tsx`, `seed_base` unique.
- Corriger par `--edit` + brief ciblé, ou à la main après deux échecs.

## 4. Voix, puis le second lot
0. Libérer la carte : `ollama stop qwen3.5:4b` (XTTS et Qwen ne tiennent pas ensemble dans 6 Go).
1. Voix et ambiance : `node scripts/audio/python.mjs scripts/audio/marc-<sujet>.py --voice morpheus`
   puis transcription et corrections (skill `voix-xtts`), `npm run captions -- marc-<sujet>`.
   Cela produit `voice.json`, dont dépend la suite.
2. Second lot : `TextOverlay.tsx` (sous-titres depuis `captions.json` — donner sa forme dans le brief,
   pas le fichier en contexte : il fait plus de 1 000 lignes) puis `Marc<Sujet>.tsx` avec `--force`
   (remplace la composition provisoire ; contexte : `MarcCongel.tsx` + `Scene3D.tsx`, `Hud.tsx`,
   `TextOverlay.tsx` de l'épisode). Relire comme au §3.

## 5. Claude : enregistrer, vérifier, rendre
Déjà enregistré au §1 ; ajouter la scène à `SCENES` de `src/publication/Cover.tsx` pour la couverture.
Avant le rendu : `ollama stop qwen3.5:4b` (le lot 2 recharge le modèle, 3,6 Go gardés 10 min en VRAM).
Rendre par `npm run render:queue -- marc-<sujet>` (contrôle FFprobe inclus).
`Error: write EOF` dès les premières images, même sur une vidéo existante = ffmpeg ne peut pas écrire
dans `%TEMP%` (session d'agent en bac à sable) : relancer avec `TEMP` et `TMP` pointant vers `.cache/tmp`.
Puis skill `verification-rendu` : planche d'images, `npm run validate`,
`npm run editorial -- marc-<sujet>`, rendu en arrière-plan, `npm run audio:levels`.

## 6. Bilan à l'utilisateur
Pour chaque fichier : écrit par Qwen (modèle, rounds, durée — voir le résumé JSON et `.cache/qwen/`),
corrigé par Claude (quoi), ou écrit par Claude. Signaler ce qui n'a pas été vérifié.

## Repères
Essai `marc-gravite` (45 s, GTX 1660 Ti, `qwen3.5:4b`) — 6 fichiers délégués, tous `ok` au premier round :
| Fichier | Qwen | Après relecture Claude |
| --- | --- | --- |
| `publication.json`, `Marc<Sujet>.tsx` | 11 s, 49 s | gardés tels quels |
| `TextOverlay.tsx` | 75 s | 1 typo (« FOIS: ») |
| `Hud.tsx` | 98 s (contexte 12 k jetons) | rangée du bas mise à plat, signe « − » oublié |
| `scripts/audio/<slug>.py` | 36 s | 2 bogues d'exécution (import retiré, liste × nombre) |
| `narration.json` | 16 s | limites de mots ignorées : 6 répliques sur 9 réécrites |
Échec : `narration.json` avec `--think` (boucle, ≈ 4 min perdues). Voix : 3 reprises XTTS (seed, reformulation).
- Le 4B réussit bien les fichiers « gabarit » (HUD, assemblage, JSON) quand le brief donne l'algorithme ;
  il échoue sur ce qui demande de comprendre la scène 3D : ne pas lui confier Scene3D ni les plans.
- Un fichier qui rate deux fois avec le 4B : une tentative avec `--model qwen3.5:9b` en arrière-plan
  (≈ 7 jetons/s sur 6 Go de VRAM), sinon Claude l'écrit.
