# Blender MCP pour WhatIf

Ce serveur stdio ouvre un processus Blender 5.2 en arrière-plan pour chaque opération. Il fonctionne depuis n’importe quel répertoire de travail. Utiliser Node.js 20 ou plus récent. La variable facultative `BLENDER_BIN` permet d’indiquer le chemin de l’exécutable.

Depuis la racine du dépôt, lancer `node scripts/blender/mcp/server.mjs`. Dans un client MCP, choisir le transport stdio, la commande `node` et le chemin absolu de `server.mjs` comme unique argument.

| Outil | Arguments | Résultat |
|---|---|---|
| `blender_inspect_scene` | `blend` | Scène active, caméras, liste des objets mesh et géométrie avant modificateurs. Les totaux comptent chaque objet, y compris les instances partageant un maillage. |
| `blender_render_preview` | `blend`, `output` | PNG Workbench depuis la caméra active, avec un grand côté limité à 960 pixels. |
| `blender_export_glb` | `blend`, `output` | Fichier glTF binaire de la scène active. |

Fournir des chemins relatifs à la racine du projet. Le dossier de sortie doit exister et le nom de fichier doit être libre. Exemple pour un aperçu :

```json
{"blend":"assets/scene.blend","output":"out/apercu.png"}
```

Le serveur utilise un script Python fixe, démarre Blender avec les paramètres d’usine et la désactivation de l’exécution automatique des scripts, puis ouvre la scène avec `use_scripts=False`. Utiliser des scènes de confiance. Blender peut résoudre les textures et bibliothèques liées avec les droits du compte local. Chaque opération dispose de trois minutes.

## Vérification

Exécuter `node scripts/blender/mcp/smoke.mjs` pour créer une scène témoin dans un nouveau sous-dossier de `out/horizon`. Le test interroge le serveur en stdio, vérifie le cube et sa caméra, contrôle les signatures PNG et GLB et vérifie le refus d’un fichier de sortie existant et d’un chemin hors projet.
