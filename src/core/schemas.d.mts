/**
 * Typage des JSON d'épisode validés par schemas.mjs (même emplacement que temperature.d.mts).
 *
 * Les types décrivent la SORTIE des schémas zod : les champs inconnus sont retirés par la
 * validation, les champs listés sont ceux du contrat.
 */
import type {z} from 'zod';

export type TimingBeat = {
  id: string;
  text?: string;
  caption?: string;
  pause?: number;
  start: number;
  duration: number;
  end: number;
  audio?: string;
  sha256?: string;
  startAt?: number;
};

export type Timing = {
  fps: number;
  width: number;
  height: number;
  duration: number;
  voice?: string;
  voiceReferenceSha256?: string;
  pace?: number;
  lead?: number;
  ambience?: string;
  provisional?: boolean;
  beats?: TimingBeat[];
};

export type NarrationBeat = {
  id: string;
  slot?: [number, number];
  text: string;
  source?: string;
  seed?: number;
  voice?: string;
  end?: number;
  caption?: string;
  pause?: number;
  startAt?: number;
};

export type Narration = {
  title?: string;
  duration?: number;
  beats: NarrationBeat[];
};

export type VoiceBeat = {
  id: string;
  text: string;
  start: number;
  duration: number;
  end: number;
  speed?: number;
  seed?: number;
  audio: string;
  sha256: string;
  signature?: string;
  effect?: string | null;
};

export type Voice = {
  voice: string;
  ambience: string;
  beats: VoiceBeat[];
};

export type PublicationMetrics = Record<string, number | null>;

export type PublicationEntry = {
  platform: string;
  url: string | null;
  publishedAt: string | null;
  metrics: PublicationMetrics;
};

export type Publication = {
  slug: string;
  title?: string;
  composition?: string;
  source?: string;
  coverTime?: number;
  description?: string;
  hashtags?: string;
  hookVariant?: string | null;
  editVariant?: string;
  durationSeconds?: number | null;
  publications?: PublicationEntry[];
  dropOffs?: unknown[];
  coverHighlight?: string[];
  notice?: string;
};

/** Sous-ensemble de l'interface zod utilisée par les scripts (parse + safeParse typés). */
export type Schema<T> = {
  parse(input: unknown): T;
  safeParse(input: unknown): z.ZodSafeParseResult<T>;
};

export declare const timingSchema: Schema<Timing>;
export declare const narrationSchema: Schema<Narration>;
export declare const voiceSchema: Schema<Voice>;
export declare const publicationSchema: Schema<Publication>;

/** Messages français d'une erreur de validation (une ligne par problème). */
export declare function describeIssues(error: z.ZodError): string[];
