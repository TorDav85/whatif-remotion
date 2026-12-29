/**
 * Ultra-large container ship (≈ 400 m × 61 m, like the 24 000 TEU class), generic, drawn as a hologram.
 * Metres, bow towards −z. Origin on the keel, midship, centreline: put the group at y = −draft to float it.
 * Pure helpers (hull width, waterline, load-line mark) are exported so a scene can place HUD and effects exactly.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {WireLines, WireMesh} from '../../shared/holo/WireframeScene';
import type {V3} from '../../shared/holo/geometry';
import {useDispose} from '../../shared/holo/materials';

export const SHIP = {
  length: 400,
  beam: 61.3,
  /** Keel to main deck. */
  depth: 33,
  /** Summer load line (maximum draught) used by the scene, metres above the keel. */
  loadLine: 16,
  bow: -200,
  stern: 200,
  bridgeZ: -75,
  funnelZ: 150,
  /** Container: 40 ft box. */
  box: {l: 12.2, w: 2.44, h: 2.59},
  rows: 24,
} as const;

const HALF = SHIP.beam / 2;
const BILGE = 5;

/** Plan-view width factor 0..1 along the ship (fine bow, transom stern). */
const planFactor = (z: number) => {
  if (z > 165) return 1 - 0.32 * ((z - 165) / 35) ** 2;
  if (z < -120) {
    const u = Math.min(1, (-120 - z) / 80);
    return Math.max(0, 1 - u ** 1.7) ** 0.65;
  }
  return 1;
};
/** How "V-shaped" the section is (0 midship, 1 at the bow tip). */
const fineness = (z: number) => (z < -100 ? Math.min(1, (-100 - z) / 100) : z > 150 ? 0.5 * Math.min(1, (z - 150) / 50) : 0);

/** Half-width (m) of the hull at station z and height y above the keel. */
export const hullHalfWidth = (z: number, y: number) => {
  const yy = Math.max(0, Math.min(SHIP.depth, y));
  const round = yy >= BILGE ? 1 : 1 - (BILGE / HALF) * (1 - Math.sqrt(1 - (1 - yy / BILGE) ** 2));
  const vee = (yy / SHIP.depth) ** 0.6;
  const f = fineness(z);
  return HALF * planFactor(z) * ((1 - f) * round + f * vee);
};

const NZ = 48;
const NT = 9;
const zAt = (i: number) => SHIP.stern + ((SHIP.bow - SHIP.stern) * i) / NZ;
/** Heights of the section points, denser near the bilge. */
const heights = (top: number) => Array.from({length: NT + 1}, (_, j) => top * (j / NT) ** 1.6);

/** Closed hull solid from the keel up to `top` metres (the whole hull, or only its immersed part). */
export const hullGeometry = (top: number = SHIP.depth) => {
  const ys = heights(top);
  const ring = (z: number): V3[] => {
    const stbd = ys.map((y) => [hullHalfWidth(z, y), y, z] as V3).reverse();
    const port = ys.map((y) => [-hullHalfWidth(z, y), y, z] as V3);
    return [...stbd, ...port];
  };
  const rings = Array.from({length: NZ + 1}, (_, i) => ring(zAt(i)));
  const m = rings[0].length;
  const pos: number[] = [];
  const tri = (a: V3, b: V3, c: V3) => pos.push(...a, ...b, ...c);
  for (let i = 0; i < NZ; i++) {
    for (let j = 0; j < m; j++) {
      const k = (j + 1) % m;
      const [a, b, c, d] = [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]];
      tri(a, b, c);
      tri(a, c, d);
    }
  }
  for (const [r, flip] of [[rings[0], false], [rings[NZ], true]] as [V3[], boolean][]) {
    const c = r.reduce((s, p) => [s[0] + p[0] / m, s[1] + p[1] / m, s[2] + p[2] / m] as V3, [0, 0, 0] as V3);
    for (let j = 0; j < m; j++) (flip ? tri(c, r[(j + 1) % m], r[j]) : tri(c, r[j], r[(j + 1) % m]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
};

/** Hologram "lines plan": transverse frames and longitudinal lines of the hull. */
export const hullLines = (top: number = SHIP.depth): V3[] => {
  const ys = heights(top);
  const seg: V3[] = [];
  for (let i = 0; i <= NZ; i += 2) {
    const z = zAt(i);
    const pts = [...ys.map((y) => [hullHalfWidth(z, y), y, z] as V3).reverse(), ...ys.map((y) => [-hullHalfWidth(z, y), y, z] as V3)];
    for (let j = 0; j + 1 < pts.length; j++) seg.push(pts[j], pts[j + 1]);
  }
  for (const y of ys.filter((_, j) => j % 2 === 1 || j === NT)) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < NZ; i++) seg.push([s * hullHalfWidth(zAt(i), y), y, zAt(i)], [s * hullHalfWidth(zAt(i + 1), y), y, zAt(i + 1)]);
    }
  }
  return seg;
};

/** Closed waterline loop at height y above the keel. */
export const waterlineLoop = (y: number): V3[] => {
  const seg: V3[] = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < NZ; i++) seg.push([s * hullHalfWidth(zAt(i), y), y, zAt(i)], [s * hullHalfWidth(zAt(i + 1), y), y, zAt(i + 1)]);
  }
  return seg;
};

/** Load-line (Plimsoll) mark on the starboard side at midship: ring, bar through it, deck line above. */
export const plimsollMark = (y: number = SHIP.loadLine, z = 0): V3[] => {
  const x = HALF + 0.3;
  const r = 3;
  const seg: V3[] = [];
  for (let i = 0; i < 32; i++) {
    const a0 = (i / 32) * Math.PI * 2;
    const a1 = ((i + 1) / 32) * Math.PI * 2;
    seg.push([x, y + r * Math.sin(a0), z + r * Math.cos(a0)], [x, y + r * Math.sin(a1), z + r * Math.cos(a1)]);
  }
  seg.push([x, y, z - 5.5], [x, y, z + 5.5]);
  seg.push([x, SHIP.depth - 1, z - 6], [x, SHIP.depth - 1, z + 6]);
  // Small load-line ladder in front of the ring.
  seg.push([x, y - 2, z - 9], [x, y + 2, z - 9]);
  for (const dy of [-2, 0, 2]) seg.push([x, y + dy, z - 9], [x, y + dy, z - 12]);
  return seg;
};

/** Container bays along the deck (z centre of each bay), skipping the bridge and the funnel. */
export const BAYS: number[] = (() => {
  const out: number[] = [];
  for (let z = SHIP.bow + 22; z <= SHIP.stern - 14; z += 13) {
    if (Math.abs(z - SHIP.bridgeZ) < 12 || Math.abs(z - SHIP.funnelZ) < 12) continue;
    out.push(z);
  }
  return out;
})();
/** Rows that fit across the deck at bay z (narrower towards the bow). */
const rowsAt = (z: number) => Math.max(4, Math.min(SHIP.rows, Math.floor((2 * hullHalfWidth(z, SHIP.depth) - 3) / SHIP.box.w)));

/** Stacks of containers on deck: `tiers[i]` boxes high on bay i. Fill solid + lines between boxes. */
const stacks = (tiers: number[]) => {
  const pos: number[] = [];
  const lines: V3[] = [];
  const {l, w, h} = SHIP.box;
  tiers.forEach((n, i) => {
    if (n <= 0 || i >= BAYS.length) return;
    const z = BAYS[i];
    const rows = rowsAt(z);
    const x1 = (rows * w) / 2;
    const y0 = SHIP.depth;
    const y1 = y0 + n * h;
    const box = new THREE.BoxGeometry(2 * x1, y1 - y0, l).translate(0, (y0 + y1) / 2, z).toNonIndexed();
    pos.push(...(box.getAttribute('position').array as Float32Array));
    box.dispose();
    for (const zz of [z - l / 2, z + l / 2]) {
      for (let r = 0; r <= rows; r++) lines.push([-x1 + r * w, y0, zz], [-x1 + r * w, y1, zz]);
      for (let k = 0; k <= n; k++) lines.push([-x1, y0 + k * h, zz], [x1, y0 + k * h, zz]);
    }
    for (let k = 0; k <= n; k++) for (const s of [-1, 1]) lines.push([s * x1, y0 + k * h, z - l / 2], [s * x1, y0 + k * h, z + l / 2]);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return {g, lines};
};

/** Full deck load (tiers per bay): lower at the bow, highest around the bridge. */
export const FULL_LOAD: number[] = BAYS.map((z) => (z < -150 ? 6 : z < -110 ? 8 : z > 170 ? 7 : 9));

const BRIDGE = new THREE.BoxGeometry(SHIP.beam, 30, 12).translate(0, SHIP.depth + 15, SHIP.bridgeZ);
const FUNNEL = new THREE.BoxGeometry(12, 24, 16).translate(0, SHIP.depth + 12, SHIP.funnelZ);

export const ContainerShip: React.FC<{
  color: string; containerColor: string; opacity?: number; fill?: number; tiers?: number[]; containerOpacity?: number;
}> = ({color, containerColor, opacity = 1, fill = 0.08, tiers = FULL_LOAD, containerOpacity = 1}) => {
  const hull = useDispose(useMemo(() => hullGeometry(), []));
  const lines = useMemo(() => hullLines(), []);
  const key = tiers.join(',');
  const load = useMemo(() => stacks(tiers), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useDispose(load.g);
  return (
    <group>
      <WireMesh geometry={hull} color={color} opacity={opacity} fill={fill} threshold={35} />
      <WireLines segments={lines} color={color} opacity={0.45 * opacity} />
      <WireMesh geometry={BRIDGE} color={color} opacity={opacity} fill={fill * 1.5} />
      <WireMesh geometry={FUNNEL} color={color} opacity={opacity} fill={fill * 1.5} />
      {load.lines.length > 0 && (
        <>
          <WireMesh geometry={load.g} color={containerColor} opacity={0.8 * containerOpacity * opacity} fill={0.012} threshold={30} />
          <WireLines segments={load.lines} color={containerColor} opacity={0.22 * containerOpacity * opacity} />
        </>
      )}
    </group>
  );
};
