import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Garde-fou de l'horloge narrative.
 *
 * L'horloge des scènes 3D (src/videos/<slug>/Scene3D.tsx) est recopiée à la main dans le script
 * de bruitages (scripts/audio/<slug>.py), avec un commentaire « Mirrored in … ». Un écart de 0,1 s
 * désynchronise les bruitages de l'image et aucun autre test ne le voit passer.
 *
 * Ce test compare, pour les constantes de même nom et de même forme des deux côtés, chaque valeur
 * numérique. Il nomme la constante et les deux valeurs en cas d'écart, affiche la couverture
 * (paires comparées / ignorées) et exige au moins MIN_COVERAGE paires comparées.
 *
 * Les paires dont les formes ne sont pas comparables (marc-geant, marc-mini : tableaux de triplets
 * côté TS face à des tableaux de temps côté Python) sont déclarées ignorées, jamais silencieuses.
 */

const MIN_COVERAGE = 12;

/** Toutes les paires Scene3D.tsx ↔ scripts/audio/<slug>.py qui recopient la même horloge. */
const PAIRS = [
  'marc-branchies',
  'marc-congel',
  'marc-deux-lunes',
  'marc-four',
  'marc-geant',
  'marc-insomnie',
  'marc-invisible',
  'marc-mini',
  'marc-noir',
  'marc-noix',
  'marc-percer',
  'marc-salaire',
  'marc-salaire-2',
  'marc-salaire-3',
  'marc-soif',
  'porte-conteneurs',
  'poule-oeuf',
];

/** Racine du dépôt. STORY_CLOCK_ROOT permet de rejouer le garde-fou sur une copie (démonstration). */
const findRoot = (): string => {
  const override = process.env.STORY_CLOCK_ROOT;
  if (override) return path.resolve(override);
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

type ClockValue = {kind: 'number' | 'sequence'; values: number[]};

type ClockConstant = {
  /** Valeurs numériques comparables, ou null quand la valeur est une expression (non comparable). */
  value: ClockValue | null;
};

type Mismatch = {slug: string; name: string; ts: number[]; py: number[]};

type PairReport = {
  slug: string;
  compared: string[];
  ignored: string[];
  mismatches: Mismatch[];
  /** Noms présents des deux côtés mais de forme incomparable. */
  incomparable: string[];
  /** Constantes littérales propres à un seul des deux fichiers (hors contrat de comparaison). */
  tsOnly: string[];
  pyOnly: string[];
};

const NUMERIC_LITERAL = /^-?\d+(?:\.\d+)?$/;

/** Nombre ou liste/tuple de nombres ; null pour une expression ou une valeur non numérique. */
const toLiteral = (raw: string): ClockValue | null => {
  const text = raw
    .replace(/;\s*$/, '')
    .trim()
    .replace(/\s+as\s+const$/, '')
    .trim();
  if (NUMERIC_LITERAL.test(text)) return {kind: 'number', values: [Number(text)]};
  const bracketed = (text.startsWith('[') && text.endsWith(']')) || (text.startsWith('(') && text.endsWith(')'));
  if (!bracketed) return null;
  const inner = text.slice(1, -1);
  if (/[A-Za-z_$]/.test(inner)) return null; // référence/expression, pas une liste littérale
  const parts = inner
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  if (!parts.length || !parts.every((part) => NUMERIC_LITERAL.test(part))) return null;
  return {kind: 'sequence', values: parts.map(Number)};
};

const bracketBalance = (text: string): number => {
  let depth = 0;
  for (const char of text) {
    if (char === '[' || char === '(' || char === '{') depth++;
    else if (char === ']' || char === ')' || char === '}') depth--;
  }
  return depth;
};

/** Constantes MAJUSCULES de l'horloge, en accumulant les valeurs multi-lignes (listes/tuples). */
const parseConstants = (source: string, pattern: RegExp, stripHashComment: boolean): Map<string, ClockConstant> => {
  const constants = new Map<string, ClockConstant>();
  const lines = source.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const match = pattern.exec(lines[i]);
    if (!match) continue;
    const name = match[1];
    let raw = match[2];
    let depth = bracketBalance(raw);
    for (let j = i; depth > 0 && j + 1 < lines.length; j++) {
      i = j + 1;
      raw += '\n' + lines[i];
      depth += bracketBalance(lines[i]);
    }
    if (stripHashComment) raw = raw.replace(/#.*$/gm, '');
    constants.set(name, {value: toLiteral(raw)});
  }
  return constants;
};

/** `export const NAME = valeur;` (l'annotation de type éventuelle est ignorée). */
const TS_CONSTANT = /^\s*export const ([A-Z][A-Z0-9_]*)\s*(?::[^=]+)?=\s*(.*)$/;
/** `NAME = valeur` de l'horloge en tête de script Python (colonnes 0 uniquement). */
const PY_CONSTANT = /^([A-Z][A-Z0-9_]*)\s*=\s*(.*)$/;

const formatValues = (values: number[]): string => (values.length === 1 ? String(values[0]) : `[${values.join(', ')}]`);

const sameValues = (a: number[], b: number[]): boolean => a.length === b.length && a.every((value, i) => Object.is(value, b[i]));

/** Compare une paire ; `read` abstrait la lecture pour pouvoir tester le comparateur en mémoire. */
const comparePair = (slug: string, read: (file: string) => string): PairReport => {
  const tsSource = read(`src/videos/${slug}/Scene3D.tsx`);
  const pySource = read(`scripts/audio/${slug}.py`);
  const ts = parseConstants(tsSource, TS_CONSTANT, false);
  const py = parseConstants(pySource, PY_CONSTANT, true);
  const report: PairReport = {slug, compared: [], ignored: [], mismatches: [], incomparable: [], tsOnly: [], pyOnly: []};

  for (const [name, tsConstant] of ts) {
    if (!py.has(name)) {
      if (tsConstant.value) report.tsOnly.push(name);
      continue;
    }
    const pyConstant = py.get(name) as ClockConstant;
    if (!tsConstant.value || !pyConstant.value) {
      report.ignored.push(`${name} (valeur non littérale des deux côtés ou d'un côté)`);
      continue;
    }
    if (tsConstant.value.kind !== pyConstant.value.kind) {
      report.incomparable.push(name);
      report.ignored.push(`${name} (forme TS ${tsConstant.value.kind} vs Python ${pyConstant.value.kind})`);
      continue;
    }
    if (sameValues(tsConstant.value.values, pyConstant.value.values)) report.compared.push(name);
    else {
      report.mismatches.push({slug, name, ts: tsConstant.value.values, py: pyConstant.value.values});
    }
  }
  for (const [name, pyConstant] of py) {
    if (!ts.has(name) && pyConstant.value) report.pyOnly.push(name);
  }
  return report;
};

const describeMismatch = (mismatch: Mismatch): string =>
  `${mismatch.slug} · ${mismatch.name} : TS ${formatValues(mismatch.ts)} ≠ Python ${formatValues(mismatch.py)}`;

const realRead = (file: string): string => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('horloge narrative : les constantes TS et Python des 17 paires concordent', (t) => {
  const reports = PAIRS.map((slug) => comparePair(slug, realRead));
  const covered = reports.filter((report) => report.compared.length > 0);
  const ignored = reports.filter((report) => report.compared.length === 0);
  const mismatches = reports.flatMap((report) => report.mismatches);

  t.diagnostic(`paires comparées : ${covered.length}/${reports.length} (minimum ${MIN_COVERAGE})`);
  for (const report of covered) {
    const ignoredNote = report.ignored.length ? ` · ignorées : ${report.ignored.join(', ')}` : '';
    t.diagnostic(`  ✓ ${report.slug} : ${report.compared.length} constante(s) comparée(s)${ignoredNote}`);
  }
  t.diagnostic(`paires ignorées : ${ignored.length || 'aucune'}`);
  for (const report of ignored) {
    const sides = `constantes TS : ${report.tsOnly.join(', ') || 'aucune'} · Python : ${report.pyOnly.join(', ') || 'aucune'}`;
    t.diagnostic(
      `  - ${report.slug} : ${report.incomparable.length ? `formes incomparables (${report.incomparable.join(', ')}) ; ` : ''}${sides}`,
    );
  }
  const total = covered.reduce((count, report) => count + report.compared.length, 0);
  t.diagnostic(`total : ${total} valeurs numériques identiques vérifiées`);

  assert.equal(mismatches.length, 0, `horloge narrative désynchronisée :\n${mismatches.map(describeMismatch).join('\n')}`);
  assert.ok(
    covered.length >= MIN_COVERAGE,
    `couverture insuffisante : ${covered.length}/${reports.length} paires comparées (minimum ${MIN_COVERAGE}) — paires ignorées : ${ignored.map((report) => report.slug).join(', ')}`,
  );
});

test('le garde-fou signale une constante divergente (démonstration)', () => {
  // Fixtures aux formes réelles : nombre, couple typé et liste.
  const tsSource = [
    'export const CROW = 30.8;',
    'export const SHRINK: [number, number] = [1.0, 3.4];',
    'export const DAYS = [4.6, 20.6];',
  ].join('\n');
  const pySource = ['CROW = 30.8', 'SHRINK = (1.0, 3.4)', 'DAYS = [4.6, 20.6]'].join('\n');
  const read = (file: string): string => (file.endsWith('.tsx') ? tsSource : pySource);

  // La copie saine ne signale rien.
  const healthy = comparePair('demo', read);
  assert.equal(healthy.mismatches.length, 0);
  assert.equal(healthy.compared.length, 3);

  // 0,1 s d'écart sur CROW : le comparateur doit nommer la constante et les deux valeurs.
  const alteredPy = pySource.replace('CROW = 30.8', 'CROW = 30.9');
  assert.notEqual(alteredPy, pySource);
  const report = comparePair('demo', (file: string) => (file.endsWith('.tsx') ? tsSource : alteredPy));
  assert.equal(report.mismatches.length, 1);
  assert.deepEqual(report.mismatches[0], {slug: 'demo', name: 'CROW', ts: [30.8], py: [30.9]});
  assert.equal(describeMismatch(report.mismatches[0]), 'demo · CROW : TS 30.8 ≠ Python 30.9');
});
