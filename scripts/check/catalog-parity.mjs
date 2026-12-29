// Parité du catalogue : src/videos/catalog.json doit être l'unique source des compositions
// d'épisodes. Contrôle exécutable sans Remotion (aucun rendu) :
//
//   node scripts/check/catalog-parity.mjs
//
// 1 dossier de video (un dossier de src/videos contenant au moins un .tsx) = 1 entree de
// catalogue ; slugs et ids uniques ; fichiers entry/config/ambience existants ; config avec
// fps/width/height/duration valides ; aucun id declare deux fois entre Root.tsx, registry.tsx
// et le registre de release v2.01.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const videosDir = path.join(root, 'src/videos');
const errors = [];
const warnings = [];
const err = (message) => {errors.push(message);};
const warn = (message) => {warnings.push(message);};
const readText = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const readJson = (file) => JSON.parse(readText(file));
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

const catalog = readJson('src/videos/catalog.json');
if (!Array.isArray(catalog)) {
  console.error('  x src/videos/catalog.json : un tableau est attendu');
  process.exit(1);
}

// 1. Dossiers de video : un .tsx à la racine du dossier. Les autres dossiers sont des travaux
// en cours (ex. char-leclerc, timing.json seul) : avertissement, jamais une erreur (la CI doit
// rester verte si quelqu'un commence un episode dans le Studio).
const dirs = fs.readdirSync(videosDir, {withFileTypes: true}).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
const videoDirs = [];
for (const name of dirs) {
  if (fs.readdirSync(path.join(videosDir, name)).some((file) => file.endsWith('.tsx'))) videoDirs.push(name);
  else warn(`dossier ignoré, aucun .tsx : ${name}`);
}

// 2. Entrées de catalogue : forme, unicité, fichiers, config, sortie, audio.
const allowedAudioKinds = new Set(['ambience', 'python', 'none']);
const entries = new Map();
const ids = new Map();
const outputs = new Map();
const entryPath = (file) => path.join(root, file);
const relativeVideos = (file) => {
  const resolved = path.resolve(root, file);
  const rel = path.relative(videosDir, resolved);
  if (!rel || rel.startsWith(`..${path.sep}`) || rel === '..' || path.isAbsolute(rel)) {
    err(`chemin hors de src/videos : ${file}`);
    return null;
  }
  return rel.replaceAll('\\', '/');
};
for (const item of catalog) {
  const slug = item?.slug;
  const label = typeof slug === 'string' ? slug : JSON.stringify(item).slice(0, 60);
  if (!isObject(item)) {err(`entrée invalide : ${label}`); continue;}
  if (typeof slug !== 'string' || !/^[a-z][a-z0-9-]*$/.test(slug)) err(`${label} : slug invalide`);
  if (typeof item.id !== 'string' || !/^[A-Za-z][A-Za-z0-9]*$/.test(item.id)) err(`${label} : id invalide (${item.id})`);
  if (typeof item.export !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(item.export)) err(`${label} : export invalide (${item.export})`);
  if (typeof item.title !== 'string' || !item.title.trim()) err(`${label} : titre manquant`);
  if (item.manual !== undefined && typeof item.manual !== 'boolean') err(`${label} : manual doit être un booléen`);
  if (entries.has(slug)) err(`slug en double : ${slug}`);
  entries.set(slug, item);
  if (ids.has(item.id)) err(`id de composition en double dans le catalogue : ${item.id} (${ids.get(item.id)} et ${slug})`);
  else ids.set(item.id, slug);

  for (const key of ['entry', 'config']) {
    if (typeof item[key] !== 'string' || !item[key]) {err(`${label} : champ ${key} manquant`); continue;}
    if (!fs.existsSync(entryPath(item[key]))) err(`${label} : fichier ${key} manquant : ${item[key]}`);
    if (key === 'entry' && relativeVideos(item[key]) === null) err(`${label} : entry hors de src/videos`);
    if (key === 'config' && relativeVideos(item[key]) === null) err(`${label} : config hors de src/videos`);
  }
  if (typeof item.ambience === 'string' && item.ambience) {
    if (!fs.existsSync(entryPath(item.ambience))) err(`${label} : fichier ambience manquant : ${item.ambience}`);
    const kind = item.audioKind ?? (item.ambience.endsWith('.mjs') ? 'ambience' : 'python');
    if (!allowedAudioKinds.has(kind)) err(`${label} : audioKind inconnu : ${kind}`);
    if (kind === 'ambience' && !item.ambience.endsWith('.mjs')) err(`${label} : audioKind "ambience" attend un .mjs`);
    if (kind === 'python' && !item.ambience.endsWith('.py')) err(`${label} : audioKind "python" attend un .py`);
  } else if (item.audioKind && item.audioKind !== 'none') {
    err(`${label} : audioKind "${item.audioKind}" sans champ ambience`);
  }
  if (typeof item.output !== 'string' || !item.output.startsWith('out/') || !item.output.endsWith('.mp4')) {
    err(`${label} : sortie invalide (${item.output}) — attendu out/…​.mp4`);
  } else if (outputs.has(item.output)) err(`sortie en double : ${item.output} (${outputs.get(item.output)} et ${slug})`);
  else outputs.set(item.output, slug);

  // L'export doit être réellement déclaré par le fichier entry.
  if (typeof item.entry === 'string' && fs.existsSync(entryPath(item.entry)) && typeof item.export === 'string') {
    const source = fs.readFileSync(entryPath(item.entry), 'utf8');
    if (!new RegExp(`export\\s+(?:const|function|class)\\s+${item.export}\\b`).test(source)) {
      err(`${label} : ${item.export} n'est pas exporté par ${item.entry}`);
    }
  }
  // Dimensions : le registre généré les lit dans ce JSON. La composition manuelle peut avoir un
  // config de timeline (audio-first), donc seules les entrées générées sont contrôlées ici.
  if (!item.manual && typeof item.config === 'string' && fs.existsSync(entryPath(item.config))) {
    let config;
    try {config = readJson(item.config);} catch (error) {err(`${label} : config illisible (${error.message})`); continue;}
    for (const key of ['fps', 'width', 'height', 'duration']) {
      if (!Number.isFinite(config[key]) || config[key] <= 0) err(`${label} : ${key} invalide dans ${item.config} (${config[key]})`);
    }
    if (Number.isFinite(config.width) && Number.isFinite(config.height) && (config.width % 2 || config.height % 2)) {
      warn(`${label} : dimensions impaires (${config.width}x${config.height})`);
    }
  }
}

// 3. Un dossier de video = une entrée de catalogue, et réciproquement.
const catalogSlugs = new Set(entries.keys());
for (const dir of videoDirs) if (!catalogSlugs.has(dir)) err(`dossier sans entrée de catalogue : src/videos/${dir}`);
for (const slug of entries.keys()) if (!videoDirs.includes(slug)) err(`entrée de catalogue sans dossier de video : ${slug}`);

// 4. registry.tsx régénéré : mêmes ids, mêmes imports, même ordre que le catalogue non manuel.
const registryText = readText('src/videos/registry.tsx');
const componentImports = new Map();
for (const match of registryText.matchAll(/import \{(\w+) as Video(\d+)\} from '(\.\/[^']+)';/g)) {
  componentImports.set(Number(match[2]), {exportName: match[1], file: match[3]});
}
const configImports = new Map();
for (const match of registryText.matchAll(/import Config(\d+) from '(\.\/[^']+)';/g)) configImports.set(Number(match[1]), match[2]);
const generated = [...registryText.matchAll(/\{id: '([^']+)', component: Video(\d+), \.\.\.dimensions\(Config(\d+)\)\}/g)]
  .map((match) => ({id: match[1], component: Number(match[2]), config: Number(match[3])}));
const generatedIds = new Map();
for (const item of generated) {
  if (generatedIds.has(item.id)) err(`id généré en double dans registry.tsx : ${item.id}`);
  generatedIds.set(item.id, item);
}
const expected = catalog.filter((item) => !item.manual);
if (generated.length !== expected.length) err(`registry.tsx : ${generated.length} compositions générées au lieu de ${expected.length}`);
expected.forEach((item, index) => {
  const actual = generated[index];
  if (!actual) {err(`registry.tsx : composition ${item.id} absente`); return;}
  if (actual.id !== item.id) err(`registry.tsx : position ${index} = ${actual.id} au lieu de ${item.id} (npm run video:sync)`);
  const component = componentImports.get(actual.component);
  const config = configImports.get(actual.config);
  if (!component || !config) {err(`registry.tsx : imports incomplets pour ${item.id}`); return;}
  const expectedEntry = './' + relativeVideos(item.entry)?.replace(/\.tsx?$/, '');
  const expectedConfig = './' + relativeVideos(item.config);
  if (component.exportName !== item.export) err(`registry.tsx : ${item.id} importe ${component.exportName} au lieu de ${item.export}`);
  if (component.file !== expectedEntry) err(`registry.tsx : ${item.id} importe ${component.file} au lieu de ${expectedEntry}`);
  if (config !== expectedConfig) err(`registry.tsx : ${item.id} lit ${config} au lieu de ${expectedConfig}`);
});
for (const item of catalog) {
  if (!item.manual && !generatedIds.has(item.id)) err(`registry.tsx : composition manquante : ${item.id}`);
  if (item.manual && generatedIds.has(item.id)) err(`registry.tsx : composition manuelle présente dans le registre : ${item.id}`);
}

// 5. Root.tsx : les compositions manuelles justifiées + les maps, sans aucun id en double.
const rootText = readText('src/Root.tsx');
const mapCalls = [...rootText.matchAll(/\{videos\.map\(/g)].length;
if (mapCalls !== 1) err(`Root.tsx : {videos.map} attendu 1 fois, trouvé ${mapCalls}`);
if (!/import \{videos\} from '\.\/videos\/registry';/.test(rootText)) err("Root.tsx : import {videos} absent");
const literalIds = [...rootText.matchAll(/<Composition id="([^"]+)"/g)].map((match) => match[1]);
const literalSet = new Set(literalIds);
if (literalSet.size !== literalIds.length) err('Root.tsx : id de composition en double');
const bibliotheque = rootText.match(/<Folder name="Bibliotheque">([\s\S]*?)<\/Folder>/);
const previewIds = new Set(bibliotheque ? [...bibliotheque[1].matchAll(/<Composition id="([^"]+)"/g)].map((match) => match[1]) : []);
const manualIds = new Set(catalog.filter((item) => item.manual).map((item) => item.id));
const allowedManual = new Set([...manualIds, ...previewIds, 'Couverture']);
for (const id of literalIds) {
  if (!allowedManual.has(id)) err(`Root.tsx : ${id} déclaré à la main alors que le catalogue doit le générer`);
  if (generatedIds.has(id)) err(`id en double entre Root.tsx et registry.tsx : ${id}`);
}
for (const id of manualIds) {
  const count = literalIds.filter((literal) => literal === id).length;
  if (count !== 1) err(`Root.tsx : composition manuelle ${id} déclarée ${count} fois (1 attendue)`);
}
for (const item of catalog) {
  if (!item.manual && literalSet.has(item.id)) err(`Root.tsx : ${item.id} est encore déclaré à la main`);
}

// 6. Release v2.01 : les sources explicites doublonnent maintenant le catalogue ; le registre doit
// filtrer `videos` pour ne jamais produire deux compositions de même id.
const releaseText = readText('src/releases/v2-01/registry.tsx');
const explicitIds = [...releaseText.matchAll(/\{id: '([^']+)', component: Story\d+/g)].map((match) => match[1]);
const spreadsAllVideos = /\.\.\.videos,/.test(releaseText);
const releaseSources = [...explicitIds, ...(spreadsAllVideos ? expected.map((item) => item.id) : expected.filter((item) => !explicitIds.includes(item.id)).map((item) => item.id)), 'AudioFirstBridge'];
const releaseIds = releaseSources.map((id) => `${id}-V201`);
if (new Set(releaseIds).size !== releaseIds.length) {
  const duplicates = [...new Set(releaseIds.filter((id, index) => releaseIds.indexOf(id) !== index))];
  err(`release v2.01 : id de composition en double (${duplicates.join(', ')}) — filtrer ...videos par les sources explicites`);
}
for (const id of releaseIds) {
  if (generatedIds.has(id) || literalSet.has(id)) err(`id en double entre release v2.01 et Root : ${id}`);
}

// 7. Rapport.
for (const warning of warnings) console.warn(`  ! avertissement · ${warning}`);
for (const error of errors) console.error(`  x erreur · ${error}`);
const manualCount = catalog.filter((item) => item.manual).length;
if (errors.length) {
  console.error(`Parité du catalogue ÉCHEC : ${errors.length} erreur(s), ${warnings.length} avertissement(s).`);
  process.exitCode = 1;
} else {
  console.log(`Parité du catalogue OK — ${videoDirs.length} dossiers, ${catalog.length} entrées ` +
    `(${catalog.length - manualCount} générées + ${manualCount} manuelle), ${releaseIds.length} compositions v2.01, ` +
    `${warnings.length} avertissement(s).`);
}
