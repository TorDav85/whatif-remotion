// Types for the plain-ESM helpers that tests/ imports from scripts/.
//
// The scripts are never type-checked (tsconfig.json only includes src) and ship no
// declaration files, so importing them from a strict test config reports TS7016.
// Relative module names cannot be used in ambient `declare module` blocks, hence the
// wildcard patterns: they match the relative specifiers used by the tests.
//
// Pour un nouveau helper importé depuis tests/ : ajoutez sa signature ici (source de
// vérité : le .mjs lui-même). Ne déclarez pas `any` en bloc pour tout un dossier.
declare module '*/shot-frames.mjs' {
  /** Middle frame of every saved director shot of a city layout. */
  export const shotFrames: (
    layout: {camera?: {shots?: {name: string; duration: number}[]}} | null | undefined,
    fps: number,
  ) => {frame: number; label: string | undefined}[];
}

declare module '*/release-camera-lock.mjs' {
  /** SHA-256 fingerprint of every camera-related fragment of the scenes under root/src. */
  export const cameraSignature: (root: string) => Record<string, string>;
  /** Throws when a signature differs from the prepared baseline. */
  export const assertCamerasLocked: (root: string, baseline: Record<string, string>) => {files: number; unchanged: boolean};
}
