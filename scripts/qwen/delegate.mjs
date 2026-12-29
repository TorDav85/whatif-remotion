#!/usr/bin/env node
// Délégation de code à un modèle Qwen 3.5 local (Ollama).
//
// Claude (ou vous) écrit un brief court et borné, donne les fichiers de contexte utiles, et Qwen
// écrit UN fichier complet. Le fichier est ensuite contrôlé (tsc / JSON / py_compile) ; en cas
// d'erreur, les messages sont renvoyés à Qwen pour correction, jusqu'à --rounds fois.
//
//   node scripts/qwen/delegate.mjs doctor
//   node scripts/qwen/delegate.mjs --out src/videos/x/Hud.tsx --task-file brief.md \
//        --context src/videos/marc-congel/Hud.tsx,src/shared/ui/tokens.ts
//
// Journal complet (prompt, réponses, erreurs, ancienne version du fichier) : .cache/qwen/<horodatage>/
// Code de sortie : 0 fichier écrit et contrôlé, 2 fichier écrit mais contrôle en échec, 1 erreur.

import fs from 'node:fs';
import path from 'node:path';
import {spawn, spawnSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const HOST = (process.env.OLLAMA_HOST || 'http://127.0.0.1:11434').replace(/\/$/, '').replace(/^(?!https?:)/, 'http://');
export const DEFAULT_MODEL = process.env.QWEN_MODEL || 'qwen3.5:4b';

// ---------------------------------------------------------------------------------------------
// Fonctions pures (testées dans scripts/check/qwen-delegate.test.mjs)

export const SYSTEM_PROMPT = `Tu es un développeur qui écrit du code pour le projet « Et si… ? » : des vidéos verticales
générées avec Remotion 4 + React 19 + Three.js (@react-three/fiber 9), en TypeScript strict.

Règles du projet :
- Format 1080×1920, 30 i/s. Le temps du récit est en secondes : t = frame / fps.
- Animation 100 % déterministe : jamais Math.random(), Date.now(), setTimeout, useState pour animer,
  ni requête réseau. Tout se calcule à partir de t (ou de frame). Aléa : une fonction de graine fixe.
- Interpolations : réutiliser les helpers montrés dans le contexte (ex. smooth(a, b, t) de src/core/animation).
- Textes affichés et commentaires en français ; noms de variables en anglais.
- N'importer que des modules qui apparaissent dans le contexte ou dans le brief, avec des chemins
  relatifs exacts. Ne pas inventer de dépendance npm.
- Zone sûre : rien d'important au-dessus de y = 300 ni à droite de x = 904 (boutons des applis).
- Garder le style des fichiers de référence : mêmes conventions d'export, mêmes polices (SERIF…),
  mêmes couleurs quand le brief ne dit rien.
- Déclarer et utiliser EXACTEMENT les constantes, exports et noms demandés par le brief (pas de valeurs
  recopiées en dur à leur place). Aucune variable ni fonction inutilisée, aucun code après un return.
- Commentaires rares, courts et factuels. Jamais de réflexion à voix haute dans le code
  (« let's assume », « actually », « placeholder », « TODO »…) : décide, puis écris le code final.

Format de réponse OBLIGATOIRE : un seul bloc de code délimité par \`\`\` contenant le fichier COMPLET
demandé, du premier import à la dernière ligne. Aucun texte avant ou après, pas de « … » ni de
« reste inchangé ».`;

const LANG = {'.ts': 'ts', '.tsx': 'tsx', '.js': 'js', '.mjs': 'js', '.json': 'json', '.py': 'python', '.md': 'md', '.css': 'css'};
export const langOf = (file) => LANG[path.extname(file).toLowerCase()] ?? '';

/** Mode de contrôle déduit de l'extension du fichier produit. */
export const checkFor = (file) => {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.ts' || ext === '.tsx') return 'tsc';
  if (ext === '.json') return 'json';
  if (ext === '.py') return 'py';
  if (ext === '.mjs' || ext === '.js') return 'node';
  return 'none';
};

/** Retire le raisonnement <think> et renvoie le plus long bloc de code ; à défaut le texte brut. */
export function extractCode(reply) {
  const text = String(reply).replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  const blocks = [...text.matchAll(/```[^\n`]*\n([\s\S]*?)```/g)].map((m) => m[1]);
  if (!blocks.length) {
    // Bloc ouvert mais jamais fermé (réponse coupée) : on prend la suite.
    const open = text.match(/```[^\n`]*\n([\s\S]*)$/);
    return (open ? open[1] : text).trimEnd() + '\n';
  }
  return blocks.reduce((a, b) => (b.length > a.length ? b : a)).trimEnd() + '\n';
}

/** Lignes d'erreur tsc qui concernent le fichier produit (chemins Windows ou POSIX). */
export function filterTscErrors(output, file) {
  const rel = path.relative(ROOT, path.resolve(ROOT, file)).split(path.sep).join('/').toLowerCase();
  const lines = String(output).split(/\r?\n/);
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const norm = lines[i].replace(/\\/g, '/').toLowerCase();
    if (norm.startsWith(rel + '(') || norm.startsWith(rel + ':')) {
      out.push(lines[i]);
      // Lignes de suite indentées (détail du message).
      while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) out.push(lines[++i]);
    }
  }
  return out;
}

/** Message utilisateur : brief + fichiers de contexte + version actuelle du fichier (mode --edit). */
export function buildUserPrompt({task, out, context = [], current = null, maxChars = 60000}) {
  let budget = maxChars;
  const parts = [`# Fichier à écrire : ${out}\n\n## Brief\n${task.trim()}\n`];
  if (current !== null) {
    parts.push(`## Version actuelle de ${out} (à modifier, renvoyer le fichier complet)\n\`\`\`${langOf(out)}\n${current}\n\`\`\`\n`);
    budget -= current.length;
  }
  for (const {file, text} of context) {
    let body = text;
    if (body.length > budget) body = budget > 2000 ? body.slice(0, budget) + '\n/* … tronqué … */' : null;
    if (body === null) {
      parts.push(`## Contexte : ${file} (omis, budget de contexte épuisé)\n`);
      continue;
    }
    budget -= body.length;
    parts.push(`## Contexte : ${file}\n\`\`\`${langOf(file)}\n${body}\n\`\`\`\n`);
  }
  parts.push(`Écris maintenant le fichier complet ${out}, dans un seul bloc de code.`);
  return parts.join('\n');
}

/** Codes tsc ajoutés par les options strictes du contrôle (inutilisé, inatteignable). */
const STRICT_CODES = /error TS(6133|6138|6192|6196|6198|6199|6205|7027|7028):/;

/** Règles du projet que tsc ne voit pas. Renvoie des messages d'erreur (vide = OK). */
export function lintCode(code, file) {
  const errors = [];
  const lines = String(code).split(/\r?\n/);
  const rules = [];
  if (/\.(tsx?|jsx?|mjs)$/.test(file) && /^src\//.test(file.replace(/\\/g, '/'))) {
    rules.push(
      [/\bMath\.random\s*\(/, 'Math.random() interdit : animation déterministe (graine fixe).'],
      [/\bDate\.now\s*\(|\bnew Date\s*\(/, "Date interdite : tout se calcule à partir de t ou de frame."],
      [/\bset(Timeout|Interval)\s*\(/, 'setTimeout/setInterval interdits dans une vidéo Remotion.'],
      [/\buse(State|Effect)\s*\(/, "useState/useEffect interdits pour animer : dériver l'état de t."],
      [/\bfetch\s*\(/, 'Aucune requête réseau dans une vidéo.'],
    );
  }
  rules.push(
    [/(let'?s assume|actually,|placeholder|re-?implement|TODO|FIXME|\.\.\. ?(reste|rest)|reste inchangé|unchanged)/i,
      'Commentaire de brouillon ou code incomplet : écrire la version finale, sans réflexion dans le code.'],
  );
  lines.forEach((line, i) => {
    for (const [re, msg] of rules) if (re.test(line)) errors.push(`${file}(${i + 1}): lint: ${msg} → ${line.trim().slice(0, 120)}`);
  });
  return errors;
}

export function fixPrompt(out, errors) {
  return `Le fichier ${out} ne passe pas le contrôle :\n\n\`\`\`\n${errors.join('\n').slice(0, 6000)}\n\`\`\`\n\n` +
    `Corrige ces erreurs sans rien changer d'autre. Une variable « déclarée mais jamais lue » veut dire que ` +
    `l'usage demandé par le brief manque : AJOUTE cet usage, ne supprime jamais une fonctionnalité du brief. ` +
    `Renvoie le fichier COMPLET dans un seul bloc de code.`;
}

export function parseArgs(argv) {
  const args = {_: []};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { args._.push(a); continue; }
    const [key, inline] = a.slice(2).split(/=(.*)/s);
    const flag = ['think', 'edit', 'force', 'dry-run', 'help'].includes(key);
    args[key] = flag ? true : inline ?? argv[++i];
  }
  return args;
}

// ---------------------------------------------------------------------------------------------
// Ollama

async function ollamaUp() {
  try {
    const r = await fetch(`${HOST}/api/tags`, {signal: AbortSignal.timeout(2500)});
    return r.ok ? (await r.json()).models ?? [] : null;
  } catch {
    return null;
  }
}

/** Démarre `ollama serve` détaché si le serveur ne répond pas. */
async function ensureOllama() {
  let models = await ollamaUp();
  if (models) return models;
  console.error('[qwen] Ollama ne répond pas, lancement de « ollama serve »…');
  try {
    spawn('ollama', ['serve'], {detached: true, stdio: 'ignore', windowsHide: true}).unref();
  } catch (e) {
    throw new Error(`Impossible de lancer ollama : ${e.message}. Installez Ollama (https://ollama.com).`);
  }
  for (let i = 0; i < 30 && !models; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    models = await ollamaUp();
  }
  if (!models) throw new Error(`Ollama ne répond toujours pas sur ${HOST}.`);
  return models;
}

/** Appel /api/chat en streaming (évite le délai d'en-têtes de fetch sur les générations longues). */
async function chat({model, messages, think, ctx, temperature, maxTokens}) {
  // Réglages recommandés par Qwen : sans raisonnement 0,7 / 0,8 / 20 ; avec raisonnement 0,6 / 0,95 / 20.
  // presence_penalty limite les boucles (un 4B qui recopie le même bloc des centaines de fois).
  const sampling = think
    ? {temperature: temperature ?? 0.6, top_p: 0.95, top_k: 20, presence_penalty: 0.5}
    : {temperature: temperature ?? 0.7, top_p: 0.8, top_k: 20, presence_penalty: 1.0};
  const res = await fetch(`${HOST}/api/chat`, {
    method: 'POST',
    headers: {'content-type': 'application/json'},
    body: JSON.stringify({
      model, messages, stream: true, think: Boolean(think), keep_alive: '10m',
      options: {num_ctx: ctx, num_predict: maxTokens, min_p: 0, ...sampling},
    }),
  });
  if (!res.ok) throw new Error(`Ollama ${res.status} : ${await res.text()}`);
  const decoder = new TextDecoder();
  let buffer = '', content = '', thinking = '', stats = {}, last = 0;
  const started = Date.now();
  for await (const chunk of res.body) {
    buffer += decoder.decode(chunk, {stream: true});
    let nl;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line) continue;
      const msg = JSON.parse(line);
      if (msg.error) throw new Error(`Ollama : ${msg.error}`);
      content += msg.message?.content ?? '';
      thinking += msg.message?.thinking ?? '';
      if (msg.done) stats = msg;
      if (Date.now() - last > 5000 && process.stderr.isTTY !== false) {
        last = Date.now();
        process.stderr.write(`[qwen] ${((Date.now() - started) / 1000).toFixed(0)} s, ${content.length + thinking.length} caractères…\n`);
      }
    }
  }
  const tps = stats.eval_duration ? stats.eval_count / (stats.eval_duration / 1e9) : 0;
  return {content, thinking, tokens: stats.eval_count ?? 0, promptTokens: stats.prompt_eval_count ?? 0, tps, truncated: stats.done_reason === 'length'};
}

// ---------------------------------------------------------------------------------------------
// Contrôles

function pythonExe() {
  const venv = process.env.WHATIF_VENV ? path.resolve(process.env.WHATIF_VENV) : path.join(ROOT, '.venv');
  const exe = path.join(venv, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  return fs.existsSync(exe) ? exe : 'python';
}

/**
 * Compilation + noms jamais définis (import oublié, faute de frappe) : py_compile ne voit pas ces
 * erreurs, qui ne sautent qu'à l'exécution. Bibliothèque standard seulement (pas de pyflakes dans .venv).
 */
const PY_NAMES = String.raw`
import ast, builtins, sys
path, label = sys.argv[1], sys.argv[2]
src = open(path, encoding='utf-8').read()
try:
    tree = ast.parse(src, path)
except SyntaxError as e:
    print(f'{label}({e.lineno}): SyntaxError: {e.msg}'); sys.exit(1)
defined = set(dir(builtins)) | {'__file__', '__name__', '__doc__'}
for node in ast.walk(tree):
    if isinstance(node, (ast.Import, ast.ImportFrom)):
        defined |= {(a.asname or a.name).split('.')[0] for a in node.names}
    elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
        defined.add(node.name)
    elif isinstance(node, ast.arg):
        defined.add(node.arg)
    elif isinstance(node, ast.Name) and isinstance(node.ctx, (ast.Store, ast.Del)):
        defined.add(node.id)
    elif isinstance(node, ast.ExceptHandler) and node.name:
        defined.add(node.name)
bad = sorted({(n.lineno, n.id) for n in ast.walk(tree) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load) and n.id not in defined})
for line, name in bad:
    print(f"{label}({line}): NameError: '{name}' n'est ni importé ni défini")
sys.exit(1 if bad else 0)
`;

/** Renvoie la liste des erreurs (vide = OK). */
function runCheck(mode, out) {
  const abs = path.resolve(ROOT, out);
  if (mode === 'none') return [];
  if (mode === 'json') {
    try { JSON.parse(fs.readFileSync(abs, 'utf8')); return []; } catch (e) { return [`JSON invalide : ${e.message}`]; }
  }
  if (mode === 'py') {
    const r = spawnSync(pythonExe(), ['-I', '-c', PY_NAMES, abs, out], {cwd: ROOT, encoding: 'utf8', env: {...process.env, PYTHONUTF8: '1'}});
    return r.status === 0 ? [] : (r.stdout || r.stderr).trim().split(/\r?\n/);
  }
  if (mode === 'node') {
    const r = spawnSync(process.execPath, ['--check', abs], {cwd: ROOT, encoding: 'utf8'});
    return r.status === 0 ? [] : r.stderr.trim().split(/\r?\n/);
  }
  if (mode === 'tsc') {
    const tsc = path.join(ROOT, 'node_modules/typescript/bin/tsc');
    // Options strictes en plus du tsconfig : elles attrapent le code mort et les brouillons de Qwen.
    const r = spawnSync(process.execPath, [tsc, '--noEmit', '--pretty', 'false', '-p', 'tsconfig.json',
      '--allowUnreachableCode', 'false', '--noUnusedLocals', '--noUnusedParameters'], {cwd: ROOT, encoding: 'utf8'});
    if (r.status === 0) return [];
    const all = r.stdout + r.stderr;
    const mine = filterTscErrors(all, out);
    // Erreurs ailleurs (un importeur cassé par une modification…) : signalées, sans relancer Qwen.
    const elsewhere = all.split(/\r?\n/).filter((l) => /error TS\d+:/.test(l) && !STRICT_CODES.test(l) && !mine.includes(l));
    if (elsewhere.length) console.error('[qwen] tsc échoue aussi hors du fichier produit :\n' + elsewhere.slice(0, 15).join('\n'));
    return mine;
  }
  throw new Error(`Contrôle inconnu : ${mode}`);
}

// ---------------------------------------------------------------------------------------------
// Commandes

async function doctor() {
  const models = await ensureOllama();
  console.log(`Ollama : OK (${HOST})`);
  const qwen = models.filter((m) => m.name.startsWith('qwen3.5'));
  if (!qwen.length) console.log('Aucun modèle qwen3.5. Installez-en un : ollama pull qwen3.5:4b');
  for (const m of qwen) console.log(`  ${m.name.padEnd(14)} ${(m.size / 1e9).toFixed(1)} Go  ${m.details?.quantization_level ?? ''}`);
  const smi = spawnSync('nvidia-smi', ['--query-gpu=name,memory.total', '--format=csv,noheader,nounits'], {encoding: 'utf8'});
  if (smi.status === 0) {
    const [name, mem] = smi.stdout.trim().split('\n')[0].split(',').map((s) => s.trim());
    const gb = Number(mem) / 1024;
    console.log(`GPU : ${name}, ${gb.toFixed(0)} Go`);
    const fit = gb >= 10 ? 'qwen3.5:9b (tient entièrement en VRAM)' : gb >= 5 ? 'qwen3.5:4b par défaut ; qwen3.5:9b déborde sur le CPU (≈ 8× plus lent)' : 'qwen3.5:2b ou 4b en partie sur CPU';
    console.log(`Conseil : ${fit}`);
  }
  console.log(`Modèle par défaut : ${DEFAULT_MODEL} (variable QWEN_MODEL ou --model)`);
}

function usage() {
  console.log(`Usage :
  node scripts/qwen/delegate.mjs doctor
  node scripts/qwen/delegate.mjs --out <fichier> (--task "<brief>" | --task-file <brief.md>) [options]
  node scripts/qwen/delegate.mjs batch <plan.json> [options par défaut]

Options :
  --context a,b,c     fichiers de contexte (références à imiter, modules à importer)
  --edit              le fichier --out existe : Qwen le modifie et renvoie la version complète
  --force             écraser un fichier existant sans --edit
  --model <tag>       défaut ${DEFAULT_MODEL} (QWEN_MODEL)
  --check <mode>      tsc | json | py | node | none (défaut : selon l'extension)
  --rounds <n>        corrections automatiques après un contrôle en échec (défaut 2)
  --think             active le raisonnement de Qwen 3.5 (plus lent, parfois meilleur)
  --ctx <n>           fenêtre de contexte (défaut 16384)
  --temperature <x>   défaut 0.7 (0.6 avec --think), réglages recommandés par Qwen
  --max-tokens <n>    plafond de la réponse (défaut 6000, 12000 avec --think) : coupe les boucles
  --max-context-chars <n>  budget des fichiers de contexte (défaut 60000)
  --dry-run           afficher le prompt sans appeler Qwen`);
}

async function delegate(args) {
  const out = args.out;
  const task = args['task-file'] ? fs.readFileSync(path.resolve(ROOT, args['task-file']), 'utf8') : args.task;
  if (!out || !task) { usage(); process.exit(1); }
  const abs = path.resolve(ROOT, out);
  if (!abs.startsWith(ROOT + path.sep)) throw new Error(`--out doit rester dans le dépôt : ${out}`);
  const exists = fs.existsSync(abs);
  if (exists && !args.edit && !args.force) throw new Error(`${out} existe déjà : ajoutez --edit (modifier) ou --force (écraser).`);
  if (args.edit && !exists) throw new Error(`--edit : ${out} n'existe pas.`);

  const context = String(args.context ?? '').split(',').map((s) => s.trim()).filter(Boolean).map((file) => {
    const p = path.resolve(ROOT, file);
    if (!fs.existsSync(p)) throw new Error(`Contexte introuvable : ${file}`);
    return {file: path.relative(ROOT, p).split(path.sep).join('/'), text: fs.readFileSync(p, 'utf8')};
  });
  const current = args.edit ? fs.readFileSync(abs, 'utf8') : null;
  const user = buildUserPrompt({task, out, context, current, maxChars: Number(args['max-context-chars'] ?? 60000)});
  const model = args.model ?? DEFAULT_MODEL;
  const mode = args.check ?? checkFor(out);
  const rounds = Number(args.rounds ?? 2);
  const ctx = Number(args.ctx ?? 16384);
  const temperature = args.temperature === undefined ? undefined : Number(args.temperature);
  const maxTokens = Number(args['max-tokens'] ?? (args.think ? 12000 : 6000));

  if (args['dry-run']) {
    console.log(`--- system ---\n${SYSTEM_PROMPT}\n--- user (${user.length} caractères) ---\n${user}`);
    return 0;
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const logDir = path.join(ROOT, '.cache/qwen', `${stamp}-${path.basename(out).replace(/[^\w.-]/g, '_')}`);
  fs.mkdirSync(logDir, {recursive: true});
  if (exists) fs.copyFileSync(abs, path.join(logDir, 'avant-' + path.basename(out)));
  fs.writeFileSync(path.join(logDir, 'prompt.md'), `# system\n${SYSTEM_PROMPT}\n\n# user\n${user}\n`);

  const models = await ensureOllama();
  if (!models.some((m) => m.name === model || m.name === `${model}:latest`)) {
    throw new Error(`Modèle ${model} absent. Lancez : ollama pull ${model}`);
  }

  const base = [{role: 'system', content: SYSTEM_PROMPT}, {role: 'user', content: user}];
  let messages = base;
  let think = Boolean(args.think);
  const started = Date.now();
  let errors = [], tokens = 0, round = 0;
  for (; round <= rounds; round++) {
    console.error(`[qwen] ${model} — ${round === 0 ? 'écriture' : `correction ${round}/${rounds}`} de ${out}…`);
    const reply = await chat({model, messages, think, ctx, temperature, maxTokens});
    tokens += reply.tokens;
    fs.writeFileSync(path.join(logDir, `reponse-${round}.md`), (reply.thinking ? `<think>\n${reply.thinking}\n</think>\n\n` : '') + reply.content);
    console.error(`[qwen] ${reply.tokens} jetons, ${reply.tps.toFixed(1)} jetons/s (prompt ${reply.promptTokens} jetons)`);
    if (reply.promptTokens >= ctx - 64) console.error(`[qwen] ATTENTION : prompt tronqué par la fenêtre (${ctx}). Augmentez --ctx ou réduisez --context.`);
    const code = extractCode(reply.content);
    fs.mkdirSync(path.dirname(abs), {recursive: true});
    fs.writeFileSync(abs, code);

    errors = [...lintCode(code, out), ...runCheck(mode, out)];
    if (reply.truncated) errors.unshift(`${out}: réponse coupée à ${maxTokens} jetons (boucle ou fichier trop long) : écrire un fichier plus court, sans répétition.`);
    if (!errors.length) break;
    // Un petit modèle qui boucle dans son raisonnement (ex. à compter des mots) recommencera : on le coupe.
    if (reply.truncated && think && reply.thinking.length > reply.content.length) {
      think = false;
      console.error('[qwen] le raisonnement a bouclé : rounds suivants sans --think');
    }
    fs.writeFileSync(path.join(logDir, `erreurs-${round}.txt`), errors.join('\n') + '\n');
    console.error(`[qwen] contrôle ${mode} : ${errors.length} ligne(s) d'erreur`);
    // Seule la dernière tentative reste dans la conversation : le contexte ne grossit pas à chaque round.
    // Une sortie partie en boucle n'est pas renvoyée : on repart du brief avec la consigne d'erreur.
    const attempt = reply.truncated ? [] : [{role: 'assistant', content: '```' + langOf(out) + '\n' + code + '```'}];
    messages = [...base, ...attempt, {role: 'user', content: fixPrompt(out, errors)}];
  }

  const summary = {
    out, model, check: mode, ok: errors.length === 0, rounds: Math.min(round, rounds),
    seconds: Math.round((Date.now() - started) / 1000), tokens, log: path.relative(ROOT, logDir).split(path.sep).join('/'),
    errors: errors.slice(0, 20),
  };
  console.log(JSON.stringify(summary, null, 2));
  return summary.ok ? 0 : 2;
}

/**
 * Lot séquentiel (le GPU ne fait tourner qu'un modèle à la fois) :
 * [{out, task | taskFile, context: [...], edit?, force?, model?, check?, rounds?, think?}, ...]
 * Les options passées en ligne de commande servent de valeurs par défaut.
 */
async function batch(file, defaults) {
  const plan = JSON.parse(fs.readFileSync(path.resolve(ROOT, file), 'utf8'));
  if (!Array.isArray(plan)) throw new Error('Le plan doit être un tableau JSON de tâches.');
  const results = [];
  for (const [i, item] of plan.entries()) {
    console.error(`\n[qwen] tâche ${i + 1}/${plan.length} : ${item.out}`);
    const args = {...defaults, ...item, 'task-file': item.taskFile, context: [].concat(item.context ?? []).join(',')};
    let code;
    try { code = await delegate(args); } catch (e) { console.error(`[qwen] ${e.message}`); code = 1; }
    results.push({out: item.out, code});
  }
  console.log(JSON.stringify({batch: file, results}, null, 2));
  return results.every((r) => r.code === 0) ? 0 : 2;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) { usage(); return 0; }
  if (args._[0] === 'doctor') { await doctor(); return 0; }
  if (args._[0] === 'batch') {
    if (!args._[1]) throw new Error('Usage : delegate.mjs batch <plan.json> [options par défaut]');
    const {_, ...defaults} = args;
    return batch(args._[1], defaults);
  }
  return delegate(args);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().then((code) => process.exit(code ?? 0), (e) => { console.error(`[qwen] ${e.message}`); process.exit(1); });
}
