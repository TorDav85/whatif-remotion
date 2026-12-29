# Modèles de briefs pour Qwen 3.5

Remplacer les `<…>`. Chaque brief tient en une vingtaine de lignes : signature, constantes, algorithme,
mise en page, interdits. Contexte conseillé indiqué sous chaque modèle.

## Hud.tsx
```
HUD de l'épisode « <titre> ».

Exporte `export const HUD_TOP = 300;` et `export const Hud: React.FC<{t: number}>` (t en secondes).
Importe depuis './Scene3D' UNIQUEMENT : <CONSTANTE_1>, <CONSTANTE_2> (déjà exportées, ne pas les redéfinir).
Constantes locales :
- `<PALIERS>: [number, number][] = [[<s>, <valeur>], …]` : instant → valeur affichée.
- `<ETATS>: [number, string][] = [[<s>, '<TEXTE 🙂>'], …]`.
Algorithme :
- opacité = smooth(<début>, <début> + 0.6, t) * (1 - smooth(<fin> - 0.6, <fin>, t)) ; return null si ≤ 0.
- valeur : avant le 1er palier = sa valeur ; entre deux paliers [t0, v0] et [t1, v1] :
  v0 + (v1 - v0) * smooth(t0, t1, t) ; après le dernier = sa valeur.
- état courant = dernier élément de <ETATS> dont l'instant ≤ t.
- « pop » : scale = 1 + 0.18 * max sur les paliers franchis de (1 - min(1, (t - instant) / 0.8)).
Mise en page : identique à la référence (position top HUD_TOP, left 56, right 176, SERIF, or #F6E05E,
textShadow). Libellé « <LIBELLÉ> », grand nombre <format : fr-FR, n décimales, unité>, puis « ÉTAT ».
```
Contexte : `src/videos/marc-congel/Hud.tsx`, `src/core/animation.ts`, `src/shared/ui/tokens.ts`,
`src/videos/<slug>/Scene3D.tsx` (pour les constantes importées).

## TextOverlay.tsx
```
Calque texte de « <titre> ». Exporte `END = <s>` (début de la carte de fin),
`export const TextOverlay: React.FC<{t: number}>` et `export const EndCard: React.FC<{t: number}>`.
Sous-titres : un par beat de voice.json (import voice from './voice.json'), visible de beat.start à
beat.end avec fondu 0,25 s ; mots-clés en or selon KEYWORDS = /^(<mot1>|<mot2>|…)/i.
Accroche 0–4,5 s : « <TEXTE D'ACCROCHE> » en haut (top 420), grand, Arial Black.
Mention « scénario fictif » en bas à gauche, petite, de 0 à 4,5 s.
Mots sonores : [[<s>, '<BOUM !>'], …] affichés 1,2 s, rotation -8°, scale 0,6 → 1 en 0,25 s.
Carte de fin à partir de END : « <question finale ?> » centrée + « Abonne-toi pour le prochain Et si… ».
Reprendre fadeAlpha, Caption, SANS, SHADOW de la référence.
```
Contexte : `src/videos/marc-congel/TextOverlay.tsx`, `src/core/animation.ts`, `src/videos/<slug>/voice.json`
(s'il n'existe pas encore : un `voice.json` d'un autre épisode, même forme).

## narration.json
```
Narration de « Et si <sujet> ? », <80–85> s, voix off française, ton du fichier de référence.
Forme exacte : {"duration": <85>, "beats": [{"id": "hook", "slot": [0.2, 4.6], "text": "…"}, …]}.
Temps imposés (id, créneau, ce qui se passe à l'écran) :
- hook [0.2, 4.6] : la question « Et si … ? » + le problème.
- <id> [<a>, <b>] : <événement visuel>.
- …
Règle : ≈ 2,6 mots par seconde de créneau au maximum ; une seule question finale dans le dernier beat.
Chiffres : ajouter "source": "<référence>" sur chaque beat qui en contient (sinon l'écrire "à vérifier").
```
Contexte : `src/videos/marc-congel/narration.json`. Relecture du texte : skill `whatif-ghostwriter` ;
chiffres : skill `verification-faits`. **Pas de `--think` avec le 4B** : à l'essai, il a passé 12 000 jetons
à recompter les mots d'une phrase sans jamais écrire le JSON. Le compte des mots se vérifie à la relecture.

## Marc<Sujet>.tsx (assemblage)
```
Composition principale de « <titre> ». Exporte `export const Marc<Sujet>: React.FC`.
Structure identique à la référence : ThreeCanvas avec <Scene3D t={t} />, fondus au noir sur CUTS
(importé de './Scene3D'), puis <Hud t={t} />, <TextOverlay t={t} />, <EndCard t={t} />,
Audio de voice.ambience (volume 0.9) et une Sequence + Audio par beat de voice.json.
Effets propres à l'épisode : <ex. filtre qui suit chaleurAt(t) importé de './Scene3D' : saturate(…)>.
Aucun autre import que ceux de la référence et ces fichiers de l'épisode.
```
Contexte : `src/videos/marc-congel/MarcCongel.tsx`, et la liste des exports de `Scene3D.tsx` de l'épisode.

## scripts/audio/marc-<sujet>.py
```
Copie adaptée de la référence pour l'épisode <slug>. Changer : SLUG = '<slug>' ; les constantes
d'événements (recopiées de src/videos/<slug>/Scene3D.tsx) : <NOM = valeur, …> ; dans ambience() :
<musique : …>, <bruitages : instant → son de episode.py (pluck, thud…)> ; dans l'appel final run(...) :
seed_base=<XX000> (unique). Ne rien changer à l'API de episode.py : n'utiliser que les fonctions importées.
```
Contexte : `scripts/audio/marc-congel.py` (suffit ; `episode.py` en plus coûte cher en contexte).
Contrôle automatique : compilation + noms non définis, pas les types — relire chaque appel (à l'essai :
`pluck(chord * 4)` sur une **liste** d'accords au lieu d'une note), puis écouter (skill `voix-xtts`).

## Brief de correction (`--edit`)
```
Corrections ciblées, ne rien modifier d'autre :
1. <fonction/ligne> : <ce qui est faux> → <ce qu'il faut exactement>.
2. …
Renvoie le fichier complet.
```
