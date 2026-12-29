import type * as THREE from 'three';

export type Membre = [avant: number, cote: number, pli: number];
export type Pose = Partial<{
  x: number; y: number; z: number; yaw: number; tilt: number; side: number; lean: number; twist: number; roll: number;
  /** écrasement (< 1) ou étirement (> 1) */ sq: number;
  /** false : le pied le plus bas reste posé sur y */ air: boolean;
  armL: Membre; armR: Membre; legL: Membre; legR: Membre; head: Membre; face: string;
}>;
export type Tenue = {
  skin?: string; shirt: string; stripe?: string; pants: string; shoes?: string; sole?: string; collar?: string;
  hair?: [style: 'short' | 'swoop' | 'bob' | 'long' | 'pony' | 'buns' | 'curly' | 'spiky', couleur: string];
  hat?: [modele: 'beanie' | 'cap' | 'band', couleur: string, pompon?: string];
  hoodie?: boolean; string?: string; badge?: ['bolt' | 'star' | 'heart', string]; pack?: string; sleeveBand?: string;
  skirt?: string; glasses?: string; dungarees?: string;
  face?: { plaster?: boolean; freckles?: boolean; blush?: boolean; brow?: string };
};
export type Figurine = {
  spec: Tenue; root: THREE.Group; squash: THREE.Group; tilt: THREE.Group; trunk: THREE.Group; neck: THREE.Group; head: THREE.Group;
  armL: THREE.Group; armR: THREE.Group; elbowL: THREE.Group | THREE.Bone; elbowR: THREE.Group | THREE.Bone; legL: THREE.Group; legR: THREE.Group;
  kneeL: THREE.Bone; kneeR: THREE.Bone; faceMat: THREE.MeshStandardMaterial; expression?: (nom: string) => void;
};
type Visage = { eyes: 'dot' | 'wide' | 'happy' | 'closed' | 'shut' | 'x'; brow: number; lift: number; mouth: string; look?: [number, number] };
type Bloc = { r?: number; n?: number; prof?: [number, number][]; shade?: number; seg?: number; y0?: number };
type Matiere = string | THREE.Material;

export const D: number;
export function clamp(x: number, a?: number, b?: number): number;
export function lerp(a: number, b: number, k: number): number;
export function smooth(a: number, b: number, x: number): number;
export function easeOut(x: number): number;
export function easeIn(x: number): number;
export function back(x: number): number;
export function wobble(a: number, f?: number, d?: number): number;
export function rng(seed: number): () => number;
export function track(t: number, cles: [number, number][]): number;
export function track(t: number, cles: [number, number[]][]): number[];
export function once<T>(cle: string, fabrique: () => T): T;
export function shaded<G extends THREE.BufferGeometry>(geo: G, k?: number): G;
export function block(l: number, h: number, p: number, o?: Bloc): THREE.BufferGeometry;
export function ball(r: number, o?: { shade?: number }): THREE.BufferGeometry;
export function tube(r: number, h: number, o?: { top?: number; seg?: number; shade?: number }): THREE.BufferGeometry;
export function lathe(cle: string, pts: [number, number][], seg?: number, shade?: number): THREE.BufferGeometry;
export function plastic(couleur: string, o?: { map?: THREE.Texture; rough?: number }): THREE.MeshStandardMaterial;
export function glowing(couleur: string, k?: number): THREE.MeshBasicMaterial;
/** ajoute une pièce au parent ; rotations en degrés */
export function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: Matiere, x?: number, y?: number, z?: number, rx?: number, ry?: number, rz?: number): THREE.Mesh;
export function group(parent: THREE.Object3D | null, x?: number, y?: number, z?: number): THREE.Group;
export function paint(l: number, h: number, dessin: (g: CanvasRenderingContext2D, l: number, h: number) => void): THREE.CanvasTexture;
export const FACES: Record<string, Visage>;
export const HEAD: { r: number; h: number };
export function faceTexture(nom: string, o?: Tenue['face']): THREE.CanvasTexture;
export function hairCap(cle: string, ligne: (a: number, s: number) => number, o?: { out?: number; dome?: number; lump?: (th: number, s: number) => number; pw?: number }): THREE.BufferGeometry;
export function makeKid(t: Tenue): Figurine;
export function setFace(k: Figurine, nom: string): void;
export function pose(k: Figurine, p: Pose): void;
export function mix(a: Pose, b: Pose, k: number): Pose;
export const REST: Required<Pose>;
export const POSES: {
  stand(t: number, s?: number): Pose; sit(t: number, s?: number): Pose; run(phase: number): Pose; hop(k: number, m?: number): Pose;
  leap(k: number): Pose; crouch(): Pose; land(): Pose; cheer(t: number, s?: number): Pose; yell(t: number, s?: number): Pose;
  panic(t: number, s?: number): Pose; point(t: number, s?: number): Pose; balance(t: number, s?: number): Pose; flail(t: number, s?: number): Pose; shrug(): Pose;
};
type Accessoire = (parent: THREE.Object3D, ...a: never[]) => THREE.Group;
export const PROPS: {
  desk(p: THREE.Object3D, x: number, z: number, yaw?: number, o?: { paper?: boolean; pencil?: string }): THREE.Group;
  chair(p: THREE.Object3D, x: number, z: number, yaw?: number, couleur?: string): THREE.Group;
  door(p: THREE.Object3D, x: number, z: number): THREE.Group;
  clock(p: THREE.Object3D, x: number, y: number, z: number, h?: number, m?: number): THREE.Group;
  poster(p: THREE.Object3D, x: number, y: number, z: number, yaw: number, dessin: (g: CanvasRenderingContext2D, l: number, h: number) => void, l?: number, h?: number): THREE.Group;
} & Record<string, Accessoire>;
