# Marc au micro-ondes · Le café de Julien

Julien règle le micro-ondes sur trente secondes. Marc tourne avec le plateau, rougit et sent ses clés crépiter. À une seconde de la fin, il ouvre la porte. Une fois dehors, il regarde la tasse que Julien tient toujours à la main.

> « Ton café… tu comptais le mettre quand ? »

Le montage dure 48 secondes, à 30 images par seconde en 1080 × 1920. Il s’agit d’une fiction comique. Les couleurs de Marc, le rythme de chauffe et les étincelles sont des effets de mise en scène. L’épisode ne simule pas les effets d’une exposition réelle. La [fiche de la FDA sur les micro-ondes](https://www.fda.gov/radiation-emitting-products/resources-you-radiation-emitting-products/microwave-ovens) explique la réflexion sur les parois, l’échauffement et l’arrêt de l’émission à l’ouverture de la porte.

## Montage

| Temps | Plan |
| --- | --- |
| 0 à 7,7 s | Marc dans la machine, fermeture de la porte, minuterie et bouton rouge. |
| 7,7 à 16,45 s | Le plateau tourne. Les ondes traversent la cavité. |
| 16,45 à 26 s | Les molécules d’eau s’agitent. Marc s’évente. |
| 26 à 33,64 s | Rapprochement sur le trousseau, puis étincelles. |
| 33,64 à 39 s | Marc pousse la porte. La minuterie s’arrête à une seconde. |
| 39 à 48 s | Marc sort, se tourne vers Julien et découvre le café froid. |

## Fichiers modifiables

- Les onze répliques et les intentions de plans sont dans [narration.json](narration.json). Les voix rendues sont décrites dans [voice.json](voice.json).
- La scène Blender contient la cuisine, la machine et la charnière. Le modèle GLB de production a été exporté avec [Blender MCP](../../../scripts/blender/mcp/README.md).
- [Machine.tsx](Machine.tsx) anime la porte et le plateau. [Cast.tsx](Cast.tsx) anime les personnages, la tasse et les clés. [Scene3D.tsx](Scene3D.tsx) pilote les caméras, les ondes et les molécules. [Graphics.tsx](Graphics.tsx) contient les sous-titres.
- Le fichier [clock.ts](clock.ts) fixe les temps de départ et d’arrêt. Si le montage change, ajuster également les bruitages dans [le script audio](../../../scripts/audio/marc-micro-ondes-v2.py).

## Rendu

Exécuter `npm run render:marc-micro-ondes-v2` pour créer le MP4. Pour la couverture, utiliser `npx remotion still src/videos/marc-micro-ondes-v2/cover.tsx CouvertureMarc out/marc-micro-ondes-v2/couverture.png`.

La bande-son et les prises de voix sont fournies dans l’archive. Seule la synthèse de nouvelles répliques demande l’environnement XTTS et le profil vocal local Morpheus. Lancer alors `npm run voice:marc-micro-ondes-v2` et recaler les sous-titres selon les durées mesurées.

Le générateur Blender [marc-micro-ondes-v2.py](../../../scripts/blender/marc-micro-ondes-v2.py) reconstruit le décor dans `out/marc-micro-ondes-v2/micro-ondes.blend`. Conserver les retouches manuelles dans une autre scène avant de relancer le générateur. L’export GLB pour le montage se trouve dans `public/marc-micro-ondes-v2/micro-ondes.glb`.
