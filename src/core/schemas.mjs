/**
 * Contrats de forme (zod) des JSON d'épisode, partagés par les scripts Node et TypeScript.
 *
 * Quatre fichiers, un schéma chacun :
 *   - src/videos/<slug>/timing.json       : format vidéo + piste de voix générée
 *   - src/videos/<slug>/narration.json    : narration fixe (beats avec créneaux)
 *   - src/videos/<slug>/voice.json        : voix générée (fichiers WAV et horloge)
 *   - src/videos/<slug>/publication.json  : métadonnées de publication
 *
 * Les schémas valident la FORME (types, champs requis, bornes), pas la cohérence entre
 * fichiers : scripts/check/validate-scenarios.mjs garde ses contrôles sémantiques
 * (durées WAV, créneaux, chevauchements, ordre chronologique…).
 *
 * Les champs inconnus sont ignorés (compatibilité ascendante) ; les champs connus sont
 * typés par schemas.d.mts pour les consommateurs TypeScript.
 */
import {z} from 'zod';

const finite = () => z.number().finite();
const seconds = () => z.number().finite().min(0);
const positive = () => z.number().finite().positive();
const positiveInt = () => z.number().int().positive();

/** Un beat de timing.json : la voix générée, placée sur l'horloge de la vidéo. */
const timingBeat = z.object({
  id: z.string().min(1),
  text: z.string().optional(),
  caption: z.string().optional(),
  pause: seconds().optional(),
  start: seconds(),
  duration: positive(),
  end: finite(),
  audio: z.string().optional(),
  sha256: z.string().optional(),
  startAt: seconds().optional(),
});

/**
 * timing.json : le format de la composition Remotion et, pour les vidéos à narration
 * générée, la liste des beats avec leur horloge.
 */
export const timingSchema = z
  .object({
    fps: positive(),
    width: positiveInt(),
    height: positiveInt(),
    duration: positive(),
    voice: z.string().optional(),
    voiceReferenceSha256: z.string().optional(),
    pace: positive().optional(),
    lead: seconds().optional(),
    ambience: z.string().optional(),
    provisional: z.boolean().optional(),
    beats: z.array(timingBeat).optional(),
  })
  .superRefine((config, ctx) => {
    for (const [i, beat] of (config.beats ?? []).entries()) {
      if (beat.end > config.duration + 1e-6) {
        ctx.addIssue({
          code: 'custom',
          message: `beats[${i}].end : t hors de la durée de la vidéo (${beat.end} s > ${config.duration} s)`,
        });
      }
    }
  });

/** Un beat de narration.json : texte fixe et créneau réservé dans la vidéo. */
const narrationBeat = z.object({
  id: z.string().min(1),
  slot: z.tuple([seconds(), seconds()]).optional(),
  text: z.string(),
  source: z.string().optional(),
  seed: z.number().int().optional(),
  voice: z.string().optional(),
  end: finite().optional(),
  caption: z.string().optional(),
  pause: seconds().optional(),
  startAt: seconds().optional(),
});

/**
 * narration.json : narration fixe d'une vidéo. `duration` est optionnelle à la forme mais
 * doit valoir la durée de timing.json (vérifié par validate-scenarios) ; les créneaux des
 * beats, quand ils existent, restent dans la vidéo.
 */
export const narrationSchema = z
  .object({
    title: z.string().optional(),
    duration: positive().optional(),
    beats: z.array(narrationBeat),
  })
  .superRefine((narration, ctx) => {
    if (narration.duration === undefined) return;
    for (const [i, beat] of narration.beats.entries()) {
      const slot = beat.slot;
      if (!slot) continue;
      if (slot[1] < slot[0]) {
        ctx.addIssue({code: 'custom', message: `beats[${i}].slot : fin avant début (${slot[0]} → ${slot[1]} s)`});
      }
      if (slot[1] > narration.duration + 1e-6) {
        ctx.addIssue({
          code: 'custom',
          message: `beats[${i}].slot : t hors de la durée de la vidéo (${slot[1]} s > ${narration.duration} s)`,
        });
      }
    }
  });

/** Un beat de voice.json : un WAV généré et son horloge de pose. */
const voiceBeat = z.object({
  id: z.string().min(1),
  text: z.string(),
  start: seconds(),
  duration: positive(),
  end: finite(),
  speed: positive().optional(),
  seed: z.number().int().optional(),
  audio: z.string().min(1),
  sha256: z.string().min(1),
  signature: z.string().optional(),
  effect: z.string().nullable().optional(),
});

/** voice.json : ambiance et beats de voix générés d'une vidéo à narration fixe. */
export const voiceSchema = z.object({
  voice: z.string().min(1),
  ambience: z.string().min(1),
  beats: z.array(voiceBeat),
});

const publicationMetrics = z.record(z.string(), z.number().finite().nullable());

const publicationEntry = z.object({
  platform: z.string().min(1),
  url: z.string().nullable(),
  publishedAt: z.string().nullable(),
  metrics: publicationMetrics,
});

/** publication.json : métadonnées de publication, y compris pour une vidéo pas encore publiée. */
export const publicationSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1).optional(),
  composition: z.string().min(1).optional(),
  source: z.string().min(1).optional(),
  coverTime: seconds().optional(),
  description: z.string().optional(),
  hashtags: z.string().optional(),
  hookVariant: z.string().nullable().optional(),
  editVariant: z.string().optional(),
  durationSeconds: positive().nullable().optional(),
  publications: z.array(publicationEntry).optional(),
  dropOffs: z.array(z.unknown()).optional(),
  coverHighlight: z.array(z.string()).optional(),
  notice: z.string().optional(),
});

const TYPE_LABELS = {
  number: 'nombre',
  string: 'chaîne de caractères',
  boolean: 'booléen',
  array: 'tableau',
  object: 'objet',
  null: 'null',
};

/** Message français pour une issue zod (champ manquant, mauvais type, borne, règle métier). */
const issueMessage = (issue) => {
  const where = issue.path.length ? issue.path.join('.') : '(racine)';
  switch (issue.code) {
    case 'invalid_type':
      // zod signale un champ requis absent par « received undefined » (JSON n'a pas d'undefined).
      return issue.message.includes('received undefined')
        ? `${where} : champ requis`
        : `${where} : type attendu (${TYPE_LABELS[issue.expected] ?? issue.expected})`;
    case 'too_small':
      return `${where} : valeur trop petite (minimum ${issue.minimum})`;
    case 'too_big':
      return `${where} : valeur trop grande (maximum ${issue.maximum})`;
    case 'invalid_format':
      return `${where} : format invalide`;
    case 'unrecognized_keys':
      return `${where} : champ(s) inconnu(s) (${issue.keys.join(', ')})`;
    case 'custom':
      return issue.message;
    default:
      return `${where} : ${issue.message}`;
  }
};

/** Liste de messages français à partir de l'erreur zod d'un safeParse raté. */
export const describeIssues = (error) => error.issues.map(issueMessage);
