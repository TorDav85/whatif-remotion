// Invariants du catalogue des vidéos : src/videos/catalog.json est l'unique source des
// compositions d'épisodes. Compilé en CommonJS et exécuté par .cache/team/run-tests.mjs
// (node:test in-process) : on ne lit ici que des JSON et des fichiers, jamais de .tsx.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

type CatalogEntry = {
  slug: string;
  title: string;
  id: string;
  entry: string;
  export: string;
  config: string;
  ambience?: string;
  audioKind?: 'ambience' | 'python' | 'none';
  audioCommand?: string;
  frame?: number;
  output: string;
  manual?: boolean;
};

// Le dossier émis est .cache/team-tests/tests : trois niveaux remontent à la racine du dépôt.
const published = path.resolve(__dirname, '..', '..', '..');
const root = fs.existsSync(path.join(published, 'src', 'videos', 'catalog.json')) ? published : process.cwd();
const videosDir = path.join(root, 'src', 'videos');
const readText = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
const readJson = (file: string): Record<string, unknown> => JSON.parse(readText(file));
const readCatalog = (): CatalogEntry[] => JSON.parse(readText('src/videos/catalog.json')) as CatalogEntry[];
const isVideoDir = (name: string) => fs.readdirSync(path.join(videosDir, name)).some((file) => file.endsWith('.tsx'));
// Nombre d'épisodes : seule valeur à mettre à jour en ajoutant ou retirant une vidéo.
const EPISODES = 43;
const catalog = readCatalog();
const generated = catalog.filter((item) => !item.manual);
const manual = catalog.filter((item) => item.manual);

test('catalogue : un dossier de video par entree, un dossier sans .tsx est ignoré', () => {
  const dirs = fs.readdirSync(videosDir, {withFileTypes: true})
    .filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  const videoDirs = dirs.filter(isVideoDir).sort();
  for (const dir of dirs.filter((dir) => !isVideoDir(dir))) console.log(`  dossier ignoré, aucun .tsx : ${dir}`);
  assert.equal(videoDirs.length, EPISODES, `${videoDirs.length} dossiers de video`);
  assert.equal(catalog.length, EPISODES, `${catalog.length} entrées de catalogue`);
  assert.deepEqual(catalog.map((item) => item.slug).sort(), videoDirs, 'les slugs du catalogue divergent des dossiers');
});

test('catalogue : slugs, ids et sorties uniques, fichiers et dimensions valides', () => {
  const slugs = new Set<string>();
  const ids = new Set<string>();
  const outputs = new Set<string>();
  for (const item of catalog) {
    assert.match(item.slug, /^[a-z][a-z0-9-]*$/, `slug invalide : ${item.slug}`);
    assert.match(item.id, /^[A-Za-z][A-Za-z0-9]*$/, `id invalide : ${item.id}`);
    assert.match(item.export, /^[A-Za-z_][A-Za-z0-9_]*$/, `export invalide : ${item.export}`);
    assert.ok(item.title.trim().length > 0, `${item.slug} sans titre`);
    assert.ok(!slugs.has(item.slug), `slug en double : ${item.slug}`);
    assert.ok(!ids.has(item.id), `id de composition en double : ${item.id}`);
    assert.ok(!outputs.has(item.output), `sortie en double : ${item.output}`);
    slugs.add(item.slug);
    ids.add(item.id);
    outputs.add(item.output);
    assert.match(item.output, /^out\/.+\.mp4$/, `${item.slug} : sortie invalide (${item.output})`);
    for (const key of ['entry', 'config'] as const) {
      assert.ok(fs.existsSync(path.join(root, item[key])), `${item.slug} : ${key} manquant (${item[key]})`);
    }
    assert.ok(fs.existsSync(path.join(root, item.entry)), `${item.slug} : entry manquant`);
    const source = readText(item.entry);
    assert.match(source, new RegExp(`export\\s+(?:const|function|class)\\s+${item.export}\\b`),
      `${item.slug} : ${item.export} n'est pas exporté par ${item.entry}`);
    if (item.ambience !== undefined) {
      assert.ok(fs.existsSync(path.join(root, item.ambience)), `${item.slug} : ambience manquante (${item.ambience})`);
      const kind = item.audioKind ?? (item.ambience.endsWith('.mjs') ? 'ambience' : 'python');
      assert.equal(kind, item.ambience.endsWith('.mjs') ? 'ambience' : 'python', `${item.slug} : audioKind incohérent`);
    }
    if (!item.manual) {
      const config = readJson(item.config);
      for (const key of ['fps', 'width', 'height', 'duration']) {
        const value = config[key];
        assert.ok(typeof value === 'number' && Number.isFinite(value) && value > 0,
          `${item.slug} : ${key} invalide dans ${item.config} (${String(value)})`);
      }
    }
  }
});

test('registry.tsx : meme liste, meme ordre que le catalogue non manuel', () => {
  const text = readText('src/videos/registry.tsx');
  const items = [...text.matchAll(/\{id: '([^']+)', component: Video(\d+), \.\.\.dimensions\(Config(\d+)\)\}/g)]
    .map((match) => ({id: match[1], component: Number(match[2]), config: Number(match[3])}));
  const imports = new Map<number, {exportName: string; file: string}>();
  for (const match of text.matchAll(/import \{(\w+) as Video(\d+)\} from '(\.\/[^']+)';/g)) {
    imports.set(Number(match[2]), {exportName: match[1], file: match[3]});
  }
  const configs = new Map<number, string>();
  for (const match of text.matchAll(/import Config(\d+) from '(\.\/[^']+)';/g)) configs.set(Number(match[1]), match[2]);
  assert.equal(items.length, generated.length, `${items.length} compositions générées au lieu de ${generated.length}`);
  generated.forEach((entry, index) => {
    const item = items[index];
    assert.ok(item, `registry.tsx : ${entry.id} absent (position ${index})`);
    assert.equal(item.id, entry.id, `registry.tsx : position ${index} = ${item.id} au lieu de ${entry.id}`);
    const component = imports.get(item.component);
    const config = configs.get(item.config);
    assert.ok(component && config, `registry.tsx : imports manquants pour ${entry.id}`);
    assert.equal(component.exportName, entry.export, `registry.tsx : ${entry.id} importe ${component.exportName}`);
    assert.equal(config, './' + path.relative(videosDir, path.join(root, entry.config)).replaceAll('\\', '/'),
      `registry.tsx : ${entry.id} ne lit pas ${entry.config}`);
  });
  for (const entry of generated) assert.ok(items.some((item) => item.id === entry.id), `registry.tsx : ${entry.id} absent`);
  for (const entry of manual) assert.ok(!items.some((item) => item.id === entry.id), `registry.tsx : ${entry.id} est manuelle`);
});

test('Root.tsx : compositions generees retirees, manuelles justifiees, aucun id en double', () => {
  const text = readText('src/Root.tsx');
  assert.equal([...text.matchAll(/\{videos\.map\(/g)].length, 1, 'Root.tsx : {videos.map} attendu une fois');
  const literalIds = [...text.matchAll(/<Composition id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(literalIds).size, literalIds.length, 'Root.tsx : id de composition en double');
  const registryIds = new Set([...readText('src/videos/registry.tsx').matchAll(/\{id: '([^']+)'/g)].map((match) => match[1]));
  for (const id of literalIds) assert.ok(!registryIds.has(id), `id en double entre Root.tsx et registry.tsx : ${id}`);
  for (const entry of manual) {
    assert.equal(literalIds.filter((id) => id === entry.id).length, 1, `Root.tsx : ${entry.id} doit être déclaré une fois`);
  }
  for (const entry of generated) {
    assert.ok(!literalIds.includes(entry.id), `Root.tsx : ${entry.id} est encore déclaré à la main`);
  }
});

test('release v2.01 : un id unique par episode, aucun doublon avec Root/registry', () => {
  const text = readText('src/releases/v2-01/registry.tsx');
  const explicitIds = [...text.matchAll(/\{id: '([^']+)', component: Story\d+/g)].map((match) => match[1]);
  assert.equal(explicitIds.length, 9, 'release v2.01 : 9 overrides explicites attendus');
  const filtersCatalog = /\.\.\.videos\.filter\(/.test(text);
  assert.ok(filtersCatalog, 'release v2.01 : ...videos doit être filtré par les overrides explicites');
  const sources = [
    ...explicitIds,
    ...generated.filter((entry) => !explicitIds.includes(entry.id)).map((entry) => entry.id),
    'AudioFirstBridge',
  ];
  const releaseIds = sources.map((id) => `${id}-V201`);
  assert.equal(releaseIds.length, EPISODES, `${releaseIds.length} compositions v2.01 au lieu de ${EPISODES}`);
  assert.equal(new Set(releaseIds).size, releaseIds.length, 'release v2.01 : id de composition en double');
  const rootIds = [...readText('src/Root.tsx').matchAll(/<Composition id="([^"]+)"/g)].map((match) => match[1]);
  const registryIds = [...readText('src/videos/registry.tsx').matchAll(/\{id: '([^']+)'/g)].map((match) => match[1]);
  const union = [...rootIds, ...registryIds, ...releaseIds];
  assert.equal(new Set(union).size, union.length, `id de composition dupliqué entre Root, registry et release : ${
    union.filter((id, index) => union.indexOf(id) !== index).join(', ')}`);
  assert.equal(union.length, 14 + (EPISODES - 1) + EPISODES, `${union.length} compositions au total`);
});

