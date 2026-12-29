import test from 'node:test';
import assert from 'node:assert/strict';
import {extractCode, filterTscErrors, buildUserPrompt, parseArgs, checkFor, fixPrompt, lintCode} from '../qwen/delegate.mjs';

test('lintCode refuse le non-déterminisme et les brouillons, seulement là où ils comptent', () => {
  const bad = 'const a = Math.random();\nconst [s] = useState(0);\n// Placeholder, let\'s assume\nconst ok = smooth(0, 1, t);';
  const errors = lintCode(bad, 'src/videos/x/Hud.tsx');
  assert.equal(errors.length, 3);
  assert.match(errors[0], /Hud\.tsx\(1\): lint: Math\.random/);
  assert.match(errors[2], /\(3\): lint: Commentaire de brouillon/);
  // Hors de src/ (script de rendu, outil) : Date et setTimeout restent permis.
  assert.deepEqual(lintCode('const d = new Date();', 'scripts/export/x.mjs'), []);
  assert.deepEqual(lintCode('const ok = smooth(0, 1, t);', 'src/videos/x/Hud.tsx'), []);
});

test('extractCode garde le plus long bloc, retire <think> et tolère un bloc non fermé', () => {
  assert.equal(extractCode('Voici :\n```tsx\nconst a = 1;\n```\nfin'), 'const a = 1;\n');
  assert.equal(extractCode('```ts\nx\n```\n```tsx\nconst long = 2;\n```'), 'const long = 2;\n');
  assert.equal(extractCode('<think>```ts\nfaux\n```</think>```ts\nvrai\n```'), 'vrai\n');
  assert.equal(extractCode('```ts\nconst coupé = 1;\n'), 'const coupé = 1;\n');
  assert.equal(extractCode('const brut = 3;'), 'const brut = 3;\n');
});

test('filterTscErrors ne garde que le fichier produit, chemins Windows compris', () => {
  const out = [
    'src\\videos\\x\\Hud.tsx(3,7): error TS2322: Type string is not assignable.',
    '  Détail indenté.',
    'src/videos/y/Other.tsx(1,1): error TS1005: autre fichier.',
    'src/videos/x/Hud.tsx(9,2): error TS2304: Cannot find name foo.',
  ].join('\n');
  assert.deepEqual(filterTscErrors(out, 'src/videos/x/Hud.tsx'), [
    'src\\videos\\x\\Hud.tsx(3,7): error TS2322: Type string is not assignable.',
    '  Détail indenté.',
    'src/videos/x/Hud.tsx(9,2): error TS2304: Cannot find name foo.',
  ]);
  assert.deepEqual(filterTscErrors(out, 'src/videos/x/Hud2.tsx'), []);
});

test('buildUserPrompt inclut brief, version actuelle et contexte, dans le budget', () => {
  const prompt = buildUserPrompt({
    task: 'Faire un HUD.', out: 'a/Hud.tsx', current: 'old', maxChars: 3000,
    context: [{file: 'ref.tsx', text: 'x'.repeat(100)}, {file: 'gros.ts', text: 'y'.repeat(10000)}],
  });
  assert.match(prompt, /Faire un HUD\./);
  assert.match(prompt, /Version actuelle de a\/Hud\.tsx/);
  assert.match(prompt, /```tsx\nx{100}\n```/);
  assert.match(prompt, /y{2000}\n\/\* … tronqué … \*\//);
  const tight = buildUserPrompt({task: 't', out: 'a.ts', maxChars: 1500, context: [{file: 'gros.ts', text: 'y'.repeat(10000)}]});
  assert.match(tight, /gros\.ts \(omis/);
});

test('parseArgs, checkFor et fixPrompt', () => {
  assert.deepEqual(parseArgs(['batch', 'p.json', '--model=qwen3.5:9b', '--edit', '--out', 'a.ts']),
    {_: ['batch', 'p.json'], model: 'qwen3.5:9b', edit: true, out: 'a.ts'});
  assert.equal(checkFor('a/b.tsx'), 'tsc');
  assert.equal(checkFor('a/narration.json'), 'json');
  assert.equal(checkFor('scripts/audio/x.py'), 'py');
  assert.equal(checkFor('notes.md'), 'none');
  assert.match(fixPrompt('a.ts', ['err 1']), /err 1[\s\S]*fichier COMPLET/);
});
