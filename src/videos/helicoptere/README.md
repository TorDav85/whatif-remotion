# Et si le moteur de l'hélicoptère s'arrêtait ?

Épisode « style hologramme », 45 s, 1080 × 1920 à 30 i/s. Composition `Helicoptere`, slug
`helicoptere`, sortie `out/helicoptere/helicoptere-45s.mp4`.

## Histoire (horloge en secondes)

| t | Séquence | Ce qui est montré |
| --- | --- | --- |
| 0 | accroche | l'appareil en vol stationnaire, 2,25 t affichées |
| 5,9 | le rotor | trois pales = trois ailes ; flux d'air vers le bas, poussée vers le haut |
| 12,7 | vitesse en bout de pale | vue de dessus : même vitesse angulaire, 221 m/s au bout, presque rien au moyeu |
| 19,5 | dissymétrie | la pale qui avance porte plus, celle qui recule moins ; elles battent à chaque tour |
| 26,3 | cyclique | le disque s'incline, la poussée bascule, l'appareil avance |
| 33,1 | anti-couple | le rotor de queue annule le couple du rotor principal |
| 40,0 | autorotation | moteur coupé, le rotor tourne encore, poussé par l'air qui monte |

Les constantes sont exportées en tête de `Scene3D.tsx` et recopiées en tête de
`scripts/audio/helicoptere.py` ; `tests/story-clock.test.ts` vérifie que les deux copies concordent.

## Faits et sources

Chaque réplique de `narration.json` porte un champ `source` (contrôlé par `npm run editorial`) :

- masse maximale au décollage 2 250 kg et rotor Ø 10,69 m — fiche Airbus Helicopters H125
  ([tableau des caractéristiques](https://www.airbushelicopters.ca/wp-content/uploads/2011/11/EMS4.pdf)) ;
- portance = déviation de l'écoulement, pale = aile en rotation, dissymétrie de portance,
  cyclique, couple de réaction, autorotation — FAA *Helicopter Flying Handbook* FAA-H-8083-21B,
  ch. 3, 4 et 11 ([glossaire sourcé](https://faahelisafety.org/glossary)) ;
- 221 m/s en bout de pale : calcul, ω·r = (394/60)·2π·5,345, soit Mach ≈ 0,65.

## Régénérer

```powershell
npm run voice:helicoptere     # XTTS (voix morpheus) + ambiance procédurale + captions Whisper
npm run render:helicoptere    # MP4 1080x1920, AAC 192 kb/s
```

L'ambiance synthétise le « whup-whup » à la fréquence de passage de pale réelle (394 tr/min ×
3 pales ≈ 19,7 Hz), un sifflement de turbine, le bourdonnement du rotor de queue, puis le
ralentissement du rotor en autorotation. Le rotor à l'image tourne volontairement moins vite
(2,6 tr/s) : à 6,57 tr/s, 30 i/s crénellerait le mouvement. Les valeurs réelles sont au HUD.

`captions.json` est déjà calé mot à mot sur la voix par Whisper (`faster-whisper`, 30 segments,
0 segment dégénéré, couverture conforme à la durée de chaque prise). Le texte vient de
`narration.json` : Whisper ne fournit que les temps, il ne réécrit pas les phrases. Après une
régénération de la voix : `npm run captions -- helicoptere`.

## Vérifier avant publication

```powershell
npm test                                   # typage + tests + validateur + parité du catalogue
npm run stills -- Helicoptere --count 16   # planche à relire (tête dans le cadre, lisibilité)
npm run editorial -- helicoptere           # CTA, sous-titres, chiffres sans source
```

`tests/helicoptere.test.ts` verrouille ce qui ne se voit pas sur une image : ω·r, continuité de
l'angle de rotor (aucun saut), direction de la poussée quand le disque pique, descente en
autorotation, écartement des pales et cadrage fini à chaque événement.

## Limite connue

L'épisode a été écrit et vérifié par typage, tests, validateur, parité **et par images clés**
(`out/stills/Helicoptere/planche.png`, `out/helicoptere/apercu.png`) : trois passes de cadrage et de
silhouette ont été faites sur ces images. **Le MP4 n'a pas pu être rendu sur la machine de rédaction** :
les processus internes de Remotion (pre-stitcher, onglets Chromium) ne peuvent y ouvrir leurs tubes
(`write EOF`), alors qu'une image isolée passe. Lancer le rendu sur une machine normale :

```powershell
npm run voice:helicoptere     # déjà fait : public/helicoptere/ + voice.json + captions.json
npm run render:helicoptere
```

Piste de sécurité si un take de voix semble tronqué : `scripts/audio/episode.py` signale désormais
les prises où XTTS a répété (`RÉPÉTITION <id> brut X s -> détouré Y s`) — le détourage de silence
masquait le problème, il faut changer la `seed` de la réplique dans `narration.json`.
