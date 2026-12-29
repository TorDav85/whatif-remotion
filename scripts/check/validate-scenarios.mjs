// Validation des scénarios du catalogue avant rendu (audit 1.03-test2).
// Usage : node scripts/check/validate-scenarios.mjs [slug]
// Échoue (code 1) si un scénario est invalide ; les points à vérifier humainement sont des avertissements.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {
  timingSchema, narrationSchema, voiceSchema, publicationSchema, describeIssues,
} from '../../src/core/schemas.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'src/videos/catalog.json'), 'utf8'));
const only = process.argv[2];

let errors = 0;
let warnings = 0;
const err = (slug, msg) => { errors++; console.error(`  x ${slug} · ${msg}`); };
const warn = (slug, msg) => { warnings++; console.warn(`  ! ${slug} · ${msg}`); };
const num = (v) => Number.isFinite(v);

/** Duration of a PCM WAV from its header (fmt byte rate and data size), or null if unreadable. */
const wavSeconds = (file) => {
  try {
    const b = fs.readFileSync(file);
    if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') return null;
    let byteRate = 0;
    for (let o = 12; o + 8 <= b.length;) {
      const id = b.toString('ascii', o, o + 4);
      const size = b.readUInt32LE(o + 4);
      if (id === 'fmt ') byteRate = b.readUInt32LE(o + 16);
      if (id === 'data') return byteRate ? size / byteRate : null;
      o += 8 + size + (size % 2);
    }
  } catch {}
  return null;
};
/** Generated audio may be excluded from Git (see .gitignore): absent there is a warning, not an error. */
const ignored = (file) => spawnSync('git', ['check-ignore', '-q', file], {cwd: root}).status === 0;
const TOLERANCE = 0.05;

for (const item of catalog) {
  if (only && item.slug !== only) continue;
  const slug = item.slug;
  for (const key of ['entry', 'config', 'ambience']) {
    if (!item[key]) { err(slug, `catalogue : champ ${key} manquant`); continue; }
    if (!fs.existsSync(path.join(root, item[key]))) err(slug, `fichier manquant : ${item[key]}`);
  }
  let config;
  try {
    config = JSON.parse(fs.readFileSync(path.join(root, item.config), 'utf8'));
  } catch (e) {
    err(slug, `JSON illisible : ${e.message}`);
    continue;
  }
  // Format vidéo
  for (const key of ['fps', 'width', 'height', 'duration']) {
    if (!num(config[key]) || config[key] <= 0) err(slug, `${key} invalide (${config[key]})`);
  }
  if (num(config.width) && num(config.height) && (config.width % 2 || config.height % 2)) {
    warn(slug, 'dimensions impaires : le H.264 préfère des dimensions paires');
  }
  const duration = num(config.duration) ? config.duration : Infinity;
  // Audio
  const audio = config.audio ?? {};
  if (audio.music !== undefined && (typeof audio.music !== 'string' || !/^[\w.-]+\.wav$/.test(audio.music))) {
    err(slug, `audio.music invalide : ${audio.music}`);
  }
  if (audio.voice && (typeof audio.voiceDir !== 'string' || !/^[\w-]+$/.test(audio.voiceDir))) {
    err(slug, 'audio.voice actif sans voiceDir valide');
  }
  // Scènes : bornes dans la vidéo et ordre chronologique (to facultatif selon les scénarios)
  if (config.scenes !== undefined) {
    if (!Array.isArray(config.scenes) || config.scenes.length === 0) {
      err(slug, 'scenes doit être un tableau non vide');
    } else {
      let prev = -Infinity;
      config.scenes.forEach((s, i) => {
        if (typeof s.id !== 'string' || !s.id) err(slug, `scène ${i} : id manquant`);
        if (!num(s.from) || s.from < 0 || s.from > duration) err(slug, `scène ${s.id ?? i} : from invalide (${s.from})`);
        if (num(s.from) && s.from < prev) err(slug, `scène ${s.id ?? i} : ordre chronologique cassé`);
        if (num(s.from)) prev = s.from;
        if (s.to !== undefined && (!num(s.to) || !num(s.from) || s.to <= s.from || s.to > duration)) {
          err(slug, `scène ${s.id ?? i} : to invalide (${s.to})`);
        }
      });
    }
  }
  // Beats de narration : créneaux et longueur de texte (les beats sans t sont calculés ailleurs, ex. Chaleur)
  if (Array.isArray(config.beats)) {
    let prev = -Infinity;
    config.beats.forEach((b, i) => {
      if (!num(b.t)) return;
      if (b.t < 0 || b.t > duration) err(slug, `beat ${i} : t hors de la vidéo (${b.t})`);
      if (b.t < prev) err(slug, `beat ${i} : ordre chronologique cassé`);
      prev = b.t;
      if (b.end !== undefined && (!num(b.end) || b.end <= b.t)) err(slug, `beat ${i} : end invalide (${b.end})`);
      const text = b.voice !== undefined ? b.voice : b.caption;
      if (typeof text === 'string' && text.trim()) {
        const next = config.beats[i + 1];
        const slotEnd = num(b.end) ? b.end : (next && num(next.t) ? next.t : duration);
        const slot = slotEnd - b.t;
        if (slot > 0 && text.length / slot > 25) {
          warn(slug, `beat ${i} : ${text.length} caractères en ${slot.toFixed(1)} s — phrase probablement trop longue`);
        }
        if (audio.voice && audio.voiceDir) {
          const wav = path.join('public', audio.voiceDir, `beat-${i}.wav`);
          const seconds = wavSeconds(path.join(root, wav));
          if (seconds === null) (ignored(wav) ? warn : err)(slug, `voix activée mais ${wav} absent ou illisible`);
          else if (seconds > slot + TOLERANCE) err(slug, `beat ${i} : voix de ${seconds.toFixed(2)} s pour un créneau de ${slot.toFixed(2)} s (coupée au rendu)`);
        }
      }
    });
  }
  // Courbe de température (Chaleur) : temps strictement croissants
  if (Array.isArray(config.curve)) {
    config.curve.forEach((k, i) => {
      if (!num(k.t) || !num(k.c)) err(slug, `curve[${i}] : t/c invalides`);
      if (i > 0 && num(k.t) && k.t <= config.curve[i - 1].t) err(slug, `curve[${i}] : temps non strictement croissant`);
    });
  }
  // Affirmations marquées à vérifier avant publication
  const verify = JSON.stringify(config).match(/"verify"\s*:\s*true/g);
  if (verify) warn(slug, `${verify.length} affirmation(s) "verify": true à contrôler avant publication`);
}

// Forme des JSON d'épisode (contrats partagés src/core/schemas.mjs) : timing, narration, voice,
// publication. Les contrôles sémantiques existants (durées WAV, créneaux, chevauchements…) restent
// ci-dessous ; on ajoute ici la validation de forme et la cohérence narration.json ↔ timing.json.
const SHAPE_SCHEMAS = [
  ['timing.json', timingSchema],
  ['narration.json', narrationSchema],
  ['voice.json', voiceSchema],
  ['publication.json', publicationSchema],
];
for (const dir of fs.readdirSync(path.join(root, 'src/videos'))) {
  if (only && dir !== only) continue;
  const base = path.join(root, 'src/videos', dir);
  if (!fs.statSync(base).isDirectory()) continue;
  const parsed = {};
  for (const [name, schema] of SHAPE_SCHEMAS) {
    const file = path.join(base, name);
    if (!fs.existsSync(file)) continue;
    try {
      parsed[name] = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (e) {
      err(dir, `${name} illisible : ${e.message}`);
      continue;
    }
    const result = schema.safeParse(parsed[name]);
    if (!result.success) {
      for (const message of describeIssues(result.error)) err(dir, `forme ${name} invalide · ${message}`);
    }
  }
  const narration = parsed['narration.json'];
  const timing = parsed['timing.json'];
  if (narration !== undefined && timing !== undefined && num(timing.duration)) {
    if (!num(narration.duration)) err(dir, `narration.duration manquante (timing.json annonce ${timing.duration} s)`);
    else if (Math.abs(narration.duration - timing.duration) > 1e-6) {
      err(dir, `narration.duration (${narration.duration} s) ≠ timing.json (${timing.duration} s)`);
    }
  }
}

// Vidéos à narration fixe (narration.json + voice.json : série Marc, bus, café, polar…) :
// chaque piste doit exister et tenir dans son créneau sans chevaucher la suivante.
for (const dir of fs.readdirSync(path.join(root, 'src/videos'))) {
  if (only && dir !== only) continue;
  const base = path.join(root, 'src/videos', dir);
  const narrationFile = path.join(base, 'narration.json');
  const voiceFile = path.join(base, 'voice.json');
  if (!fs.existsSync(narrationFile) || !fs.existsSync(voiceFile)) continue;
  let narration;
  let voice;
  try {
    narration = JSON.parse(fs.readFileSync(narrationFile, 'utf8'));
    voice = JSON.parse(fs.readFileSync(voiceFile, 'utf8'));
  } catch {
    continue; // JSON illisible : déjà signalé par la validation de forme ci-dessus.
  }
  const slots = Object.fromEntries((narration.beats ?? []).filter((b) => Array.isArray(b.slot)).map((b) => [b.id, b.slot]));
  const files = [voice.ambience, ...(voice.beats ?? []).map((b) => b.audio)].filter(Boolean);
  const missing = files.filter((f) => wavSeconds(path.join(root, 'public', f)) === null);
  for (const f of missing) (ignored(path.join('public', f)) ? warn : err)(dir, `audio absent ou illisible : public/${f} (npm run voice:${dir})`);
  (voice.beats ?? []).forEach((b, i) => {
    const seconds = wavSeconds(path.join(root, 'public', b.audio));
    if (seconds === null) return;
    const slot = slots[b.id];
    if (slot && b.start + seconds > slot[1] + TOLERANCE) err(dir, `${b.id} : ${seconds.toFixed(2)} s dépasse son créneau (${slot[0]}–${slot[1]} s)`);
    const next = voice.beats[i + 1];
    if (next && b.start + seconds > next.start + TOLERANCE) err(dir, `${b.id} : chevauche ${next.id}`);
    if (slot && Math.abs(slot[0] - b.start) > TOLERANCE) warn(dir, `${b.id} : départ ${b.start} s ≠ créneau ${slot[0]} s (voice.json à régénérer ?)`);
  });
  if (narration.duration && voice.ambience) {
    const amb = wavSeconds(path.join(root, 'public', voice.ambience));
    if (amb !== null && amb + TOLERANCE < narration.duration) warn(dir, `ambiance de ${amb.toFixed(1)} s pour une vidéo de ${narration.duration} s`);
  }
}

if (errors === 0) console.log(`Validation OK${only ? ` (${only})` : ''} — ${warnings} avertissement(s).`);
else console.error(`Validation échouée : ${errors} erreur(s), ${warnings} avertissement(s).`);
process.exitCode = errors > 0 ? 1 : 0;
