import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {timingSchema, narrationSchema, voiceSchema, publicationSchema, describeIssues} from '../src/core/schemas.mjs';

/**
 * Contrats des JSON d'épisode : un fixture valide passe, un fixture invalide échoue avec un
 * message français qui nomme le champ, et tous les JSON réels du dépôt respectent la forme.
 */

const findRoot = (): string => {
  let dir = __dirname;
  for (let i = 0; i < 8; i++) {
    // catalog.json n'est ni compilé ni recopié dans .cache/team-tests : marqueur fiable de la racine.
    if (fs.existsSync(path.join(dir, 'src', 'videos', 'catalog.json'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error(`Racine du dépôt introuvable depuis ${__dirname}`);
};

const ROOT = findRoot();

/** Messages français d'un safeParse (tableau vide si la valeur est valide). */
const issuesOf = (schema: {safeParse: (input: unknown) => {success: boolean; error?: unknown}}, value: unknown): string[] => {
  const result = schema.safeParse(value) as {success: boolean; error?: Parameters<typeof describeIssues>[0]};
  return result.success || !result.error ? [] : describeIssues(result.error);
};

// ---------- timing.json ----------

const validTiming = {
  fps: 30,
  width: 1080,
  height: 1920,
  duration: 60,
  beats: [{id: 'hook', text: 'Et si…', start: 0.45, duration: 2.5, end: 2.95, audio: 'ep/hook.wav', sha256: 'abc'}],
};

test('timing.json : un fixture valide passe', () => {
  assert.equal(timingSchema.safeParse(validTiming).success, true);
  assert.deepEqual(timingSchema.parse(validTiming), validTiming);
});

test('timing.json : un champ requis manquant échoue avec un message français', () => {
  const {fps, ...withoutFps} = validTiming;
  assert.ok(fps > 0);
  const messages = issuesOf(timingSchema, withoutFps);
  assert.ok(
    messages.some((message) => message.includes('fps : champ requis')),
    messages.join(' | '),
  );
});

test('timing.json : un beat hors de la durée de la vidéo échoue', () => {
  const messages = issuesOf(timingSchema, {
    ...validTiming,
    beats: [{id: 'late', start: 55, duration: 15, end: 70}],
  });
  assert.ok(messages.includes('beats[0].end : t hors de la durée de la vidéo (70 s > 60 s)'), messages.join(' | '));
});

test('timing.json : un mauvais type est signalé en français', () => {
  const messages = issuesOf(timingSchema, {...validTiming, fps: '30'});
  assert.ok(messages.includes('fps : type attendu (nombre)'), messages.join(' | '));
});

// ---------- narration.json ----------

const validNarration = {
  title: 'Épisode',
  duration: 60,
  beats: [
    {id: 'hook', slot: [0.2, 4], text: "Et si Marc ne buvait plus d'eau ?", source: 'script', seed: 22000, voice: 'morpheus', end: 4},
    {id: 'cta', text: 'Abonne-toi.', caption: ''},
  ],
};

test('narration.json : un fixture valide passe', () => {
  assert.equal(narrationSchema.safeParse(validNarration).success, true);
});

test('narration.json : un beat sans id échoue (id requis)', () => {
  const messages = issuesOf(narrationSchema, {duration: 60, beats: [{slot: [0, 2], text: 'Sans identifiant.'}]});
  assert.ok(messages.includes('beats.0.id : champ requis'), messages.join(' | '));
});

test('narration.json : un créneau hors de la durée échoue', () => {
  const messages = issuesOf(narrationSchema, {
    duration: 60,
    beats: [{id: 'late', slot: [58, 65], text: 'Trop tard.'}],
  });
  assert.ok(messages.includes('beats[0].slot : t hors de la durée de la vidéo (65 s > 60 s)'), messages.join(' | '));
});

test('narration.json : un fixture vide de beats est refusé', () => {
  const messages = issuesOf(narrationSchema, {duration: 60, beats: 'aucun'});
  assert.ok(
    messages.some((message) => message.includes('beats : type attendu (tableau)')),
    messages.join(' | '),
  );
});

// ---------- voice.json ----------

const validVoice = {
  voice: 'morpheus',
  ambience: 'ep/ambience.wav',
  beats: [
    {
      id: 'hook',
      text: 'Et si…',
      start: 0.2,
      duration: 3.8,
      end: 4.0,
      speed: 1.1,
      seed: 22000,
      audio: 'ep/hook.wav',
      sha256: 'abc',
      effect: null,
    },
  ],
};

test('voice.json : un fixture valide passe', () => {
  assert.equal(voiceSchema.safeParse(validVoice).success, true);
});

test('voice.json : un beat sans fichier audio échoue', () => {
  const messages = issuesOf(voiceSchema, {...validVoice, beats: [{...validVoice.beats[0], audio: undefined}]});
  assert.ok(messages.includes('beats.0.audio : champ requis'), messages.join(' | '));
});

// ---------- publication.json ----------

const validPublication = {
  slug: 'ep',
  title: 'Et si Marc ne buvait plus d’eau ?',
  composition: 'MarcSoif',
  source: 'out/ep/ep.mp4',
  coverTime: 30,
  description: 'Résumé.',
  hashtags: '#etsi #whatif',
  hookVariant: null,
  editVariant: 'original',
  durationSeconds: 81,
  publications: [{platform: 'youtube-shorts', url: null, publishedAt: null, metrics: {views: null, likes: null}}],
  dropOffs: [],
  coverHighlight: ['Marc', 'eau'],
  notice: '',
};

test('publication.json : un fixture complet et un fixture minimal passent', () => {
  assert.equal(publicationSchema.safeParse(validPublication).success, true);
  const minimal = {slug: 'ep', hookVariant: null, editVariant: 'original', durationSeconds: null, publications: [], dropOffs: []};
  assert.equal(publicationSchema.safeParse(minimal).success, true);
});

test('publication.json : un slug manquant échoue', () => {
  const {slug, ...withoutSlug} = validPublication;
  assert.ok(slug.length > 0);
  const messages = issuesOf(publicationSchema, withoutSlug);
  assert.ok(messages.includes('slug : champ requis'), messages.join(' | '));
});

// ---------- données réelles du dépôt ----------

test('tous les JSON d’épisode du dépôt respectent les schémas', (t) => {
  const schemas = [
    ['timing.json', timingSchema],
    ['narration.json', narrationSchema],
    ['voice.json', voiceSchema],
    ['publication.json', publicationSchema],
  ] as const;
  const problems: string[] = [];
  let validated = 0;
  for (const dir of fs.readdirSync(path.join(ROOT, 'src', 'videos'))) {
    const base = path.join(ROOT, 'src', 'videos', dir);
    if (!fs.statSync(base).isDirectory()) continue;
    for (const [name, schema] of schemas) {
      const file = path.join(base, name);
      if (!fs.existsSync(file)) continue;
      validated++;
      const value: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
      for (const message of issuesOf(schema, value)) problems.push(`${dir}/${name} · ${message}`);
    }
  }
  t.diagnostic(`${validated} fichier(s) d'épisode validé(s), ${problems.length} problème(s)`);
  assert.ok(validated >= 50, `trop peu de fichiers validés (${validated}) : le balayage ne couvre rien`);
  assert.deepEqual(problems, []);
});

test('narration.json et timing.json annoncent la même durée de vidéo', () => {
  const problems: string[] = [];
  for (const dir of fs.readdirSync(path.join(ROOT, 'src', 'videos'))) {
    const base = path.join(ROOT, 'src', 'videos', dir);
    if (!fs.statSync(base).isDirectory()) continue;
    const narrationFile = path.join(base, 'narration.json');
    const timingFile = path.join(base, 'timing.json');
    if (!fs.existsSync(narrationFile) || !fs.existsSync(timingFile)) continue;
    const narration = JSON.parse(fs.readFileSync(narrationFile, 'utf8')) as {duration?: number};
    const timing = JSON.parse(fs.readFileSync(timingFile, 'utf8')) as {duration?: number};
    if (typeof timing.duration !== 'number') continue;
    if (narration.duration === undefined) problems.push(`${dir}/narration.json · duration manquante (timing.json : ${timing.duration} s)`);
    else if (Math.abs(narration.duration - timing.duration) > 1e-6) {
      problems.push(`${dir} · narration.duration (${narration.duration} s) ≠ timing.json (${timing.duration} s)`);
    }
  }
  assert.deepEqual(problems, []);
});
