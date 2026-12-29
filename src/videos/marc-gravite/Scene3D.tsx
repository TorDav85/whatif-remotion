import React, {useLayoutEffect, useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {clamp01, smooth} from '../../core/animation';
import {Block, Cyl, seeded} from '../../assets/kit';
import {Person} from '../../assets/Person';
import {CityBase} from '../../assets/city/CityBase';
import {Lamppost} from '../../assets/street/Lamppost';
import {useGlowTexture} from '../../shared/three/common';
import {SkyDome} from '../../shared/three/SkyDome';
import {lonLatUV, useEarthTextures, hotspotVector} from '../../shared/three/EarthGlobe';
import {Marc} from '../../shared/characters/Marc';
import {cutsOf, shotAt as shotAtOf, type Shot as ShotOf} from '../../shared/three/shots';

type V3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mix = (a: number, b: number, k: number) => a + (b - a) * clamp01(k);

// ---------- Story clock (s). Mirrored in scripts/audio/marc-gravite.py ----------
export const DURATION = 45;
/** Marc lets go of the lamppost. */
export const LET_GO = 5.0;
/** The HUD fades out here (end card follows). */
export const HUD_END = 42.2;
/** Cloud layer crossed (about 2 km). */
export const CLOUDS = 13.05;
/** The airliner passes level with Marc. */
export const PLANE = 29.6;
/** Which set is on screen. */
export const SKY_FROM = 9.8;
export const SPACE_FROM = 37.2;
export type World = 'street' | 'sky' | 'space';
export const worldAt = (t: number): World => (t < SKY_FROM ? 'street' : t < SPACE_FROM ? 'sky' : 'space');

// ---------- Physics model (sources: see narration.json) ----------
// Falling "up" at 1 g, braked by the air like a skydiver (terminal speed ≈ 55 m/s ≈ 200 km/h at
// sea level): h(τ) = vt²/g · ln cosh(g τ / vt). Above 10 km the thin air brakes less, then not at all.
// The video compresses time: KEYS gives, for a video instant, the real elapsed time and the altitude.
/** [video s, real s since letting go, altitude m]. */
export const KEYS: [number, number, number][] = [
  [LET_GO, 0, 0],
  [9.2, 10, 344], // h(10 s) = 308 · ln cosh(1,78) ≈ 344 m : the Eiffel Tower (330 m)
  [14.0, 60, 3080], // h(60 s) ≈ 3,1 km
  [19.4, 105, 5550], // ≈ 5,5 km : half of the atmosphere's mass below (p ≈ 505 hPa)
  [24.8, 165, 8850], // ≈ 8,85 km : Everest (8 849 m)
  [29.6, 185, 10000], // airliners cruise at 10–12 km
  [35.2, 275, 19000], // Armstrong limit ≈ 18–19 km (water boils at 37 °C)
  [40.6, 385, 100000], // Kármán line, 100 km : space
  [DURATION, 420, 150000],
];
const VT = 55;
const G = 9.81;
const dragFall = (tau: number) => ((VT * VT) / G) * Math.log(Math.cosh((G * tau) / VT));

/** Index of the KEYS segment containing video time t. */
const seg = (t: number) => {
  let i = 0;
  while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++;
  return i;
};
/** Real seconds since Marc let go (0 before). */
export const realTimeAt = (t: number) => {
  if (t <= LET_GO) return 0;
  const i = seg(t);
  const [t0, r0] = KEYS[i];
  const [t1, r1] = KEYS[i + 1];
  return mix(r0, r1, (t - t0) / (t1 - t0));
};
/** Altitude of Marc above the street, in metres (0 before letting go). */
export const altitudeAt = (t: number) => {
  if (t <= LET_GO) return 0;
  const i = seg(t);
  if (i === 0) return dragFall(realTimeAt(t));
  const [t0, , h0] = KEYS[i];
  const [t1, , h1] = KEYS[i + 1];
  // Geometric between keys: the climb looks steady on screen while the numbers explode.
  return h0 * Math.pow(h1 / h0, clamp01((t - t0) / (t1 - t0)));
};

/** Piecewise-linear lookup in a [x, y] table. */
const lerpTable = (table: [number, number][], x: number) => {
  if (x <= table[0][0]) return table[0][1];
  for (let i = 0; i < table.length - 1; i++) {
    const [x0, y0] = table[i];
    const [x1, y1] = table[i + 1];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return table[table.length - 1][1];
};
/** International Standard Atmosphere (km → °C), with the street at 15 °C. */
const ISA_T: [number, number][] = [[0, 15], [11, -56.5], [20, -56.5], [32, -44.5], [47, -2.5], [51, -2.5], [71, -58.5], [86, -86.3], [100, -78]];
/** Standard pressure as a % of sea level (km → log10 %), interpolated in log space. */
const ISA_P: [number, number][] = [[0, 100], [3.08, 69.4], [5.5, 49.9], [8.85, 31.1], [10, 26.1], [11, 22.4], [19, 6.4], [20, 5.4], [32, 0.86], [47, 0.11], [71, 0.0039], [86, 0.00037], [100, 0.00003]]
  .map(([h, p]) => [h, Math.log10(p)] as [number, number]);
export const temperatureAt = (t: number) => lerpTable(ISA_T, altitudeAt(t) / 1000);
/** Air pressure around Marc, % of the pressure in the street. */
export const airAt = (t: number) => Math.pow(10, lerpTable(ISA_P, altitudeAt(t) / 1000));

/** 0..1 how frozen Marc is. */
const frostAt = (t: number) => 0.85 * smooth(20.8, 33.0, t) + 0.15 * smooth(SPACE_FROM, SPACE_FROM + 2, t);

// ---------- Street (CityBase metres; the avenue runs along z, Eiffel Tower toward -z) ----------
const POLE: V3 = [-6.2, 0.15, -2.0];
const GRIP_Y = 2.5;
const MODEL_H = 2.06;
const S = 1.8 / MODEL_H;
/** Marc's model, rotated so that his chest is at the group origin. */
const CHEST = 1.3;
const JULIEN: V3 = [-8.3, 0.15, -0.4];

/** Upside down, holding the pole: the sky is "down" for him. */
const Q_HANG = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI));
/** Skydiver: back to the ground, belly to the sky, head toward +z. */
const Q_FALL = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));

type MarcPose = {q: THREE.Quaternion; right?: V3; left?: V3; cold: number; frost: number; smile: number};
const marcPose = (t: number): MarcPose => {
  const frost = frostAt(t);
  const cold = clamp01(smooth(15.8, 18, t) * (1 - frost));
  if (t < LET_GO) {
    // Both hands on the pole, which is "above" him in his own frame.
    return {q: Q_HANG, right: [-0.06, 2.12, -0.2], left: [0.06, 2.0, -0.2], cold: 0.8, frost: 0, smile: 0};
  }
  const turn = smooth(LET_GO + 0.4, LET_GO + 2.6, t);
  const q = Q_HANG.clone().slerp(Q_FALL, turn);
  // Arms spread like a skydiver, slowly flapping until the cold freezes them.
  const flap = 0.08 * Math.sin(t * 5) * (1 - frost);
  return {q, right: [0.78, 1.72 + flap, -0.12], left: [-0.78, 1.72 - flap, -0.12], cold, frost, smile: 0};
};

const MarcFigure: React.FC<{t: number}> = ({t}) => {
  const m = marcPose(t);
  return (
    <group quaternion={m.q}>
      <group scale={S} position={[0, -CHEST * S, 0]}>
        <Marc t={t} cold={m.cold} frost={m.frost} smile={m.smile} rightHand={m.right} leftHand={m.left} />
      </group>
    </group>
  );
};

/** Where Marc's chest is in the street. */
const marcStreet = (t: number): THREE.Vector3 => {
  const hang = V(POLE[0] + 0.05, POLE[1] + GRIP_Y + (2.06 - CHEST) * S, POLE[2] + 0.2);
  return hang.add(V(0.4 * smooth(LET_GO, LET_GO + 2, t), altitudeAt(t), 0));
};

const Street: React.FC<{t: number; view: View}> = ({t, view}) => {
  const p = marcStreet(t);
  const look = smooth(LET_GO + 0.3, LET_GO + 1.2, t);
  return (
    <CityBase time={t} seed={7} lit={0} traffic crowd={false} fogFar={1800} focus={view.pos.z - 20} skyTop="#5b8fd1" skyBottom="#e3e8ea">
      <Lamppost position={POLE} height={4.4} />
      <group position={p.toArray()}>
        <MarcFigure t={t} />
      </group>
      {/* Julien, arms up, watching his friend go */}
      <group position={JULIEN} rotation={[0, -0.9 + 0.3 * look, 0]}>
        <Person shirt="#3a6fb0" pants="#2f343c" skin="#d9a27c" hair="#1e1712" pose={t > LET_GO + 0.6 ? 'bras-leves' : 'debout'} phase={0} bend={-0.15 * look} />
      </group>
    </CityBase>
  );
};

// ---------- Sky: Marc stays at the origin, the world falls away under him ----------
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, seed: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, seeded(seed));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

/** 8 km of Paris seen from above: blocks, avenues, the Seine. */
const CITY_W = 8000;
const useCityTex = () =>
  useMemo(
    () =>
      canvasTex(1024, 1024, (g, r) => {
        g.fillStyle = '#7d7a72';
        g.fillRect(0, 0, 1024, 1024);
        for (let y = 0; y < 1024; y += 14) {
          for (let x = 0; x < 1024; x += 14) {
            const v = 150 + r() * 60;
            g.fillStyle = r() < 0.07 ? `rgb(${70 + r() * 20},${105 + r() * 25},${60 + r() * 15})` : `rgb(${v},${v - 8},${v - 26})`;
            g.fillRect(x + 1.5, y + 1.5, 11, 11);
          }
        }
        g.strokeStyle = '#5d5b57';
        g.lineWidth = 3;
        for (let i = 0; i < 9; i++) {
          g.beginPath();
          g.moveTo(512, 512);
          const a = (i / 9) * Math.PI * 2 + r() * 0.3;
          g.lineTo(512 + Math.cos(a) * 800, 512 + Math.sin(a) * 800);
          g.stroke();
        }
        g.strokeStyle = '#3f5f78';
        g.lineWidth = 16;
        g.beginPath();
        g.moveTo(-20, 300);
        g.bezierCurveTo(300, 420, 420, 700, 700, 560);
        g.bezierCurveTo(860, 480, 900, 760, 1050, 820);
        g.stroke();
      }, 101),
    [],
  );

/** 300 km of the Paris basin: fields, forests, towns, the river. `fade`: transparent toward the edges. */
const REGION_W = 300000;
const useRegionTex = (fade = false) =>
  useMemo(
    () =>
      canvasTex(1024, 1024, (g, r) => {
        drawRegion(g, r);
        if (fade) {
          const gr = g.createRadialGradient(512, 512, 300, 512, 512, 512);
          gr.addColorStop(0, 'rgba(0,0,0,1)');
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.globalCompositeOperation = 'destination-in';
          g.fillStyle = gr;
          g.fillRect(0, 0, 1024, 1024);
        }
      }, 202),
    [fade],
  );

function drawRegion(g: CanvasRenderingContext2D, r: () => number) {
        g.fillStyle = '#8a9a5e';
        g.fillRect(0, 0, 1024, 1024);
        const fields = ['#9fae68', '#b8b070', '#7f9150', '#a7a26a', '#6f8448', '#c2b77c'];
        for (let i = 0; i < 2600; i++) {
          g.fillStyle = fields[Math.floor(r() * fields.length)];
          g.fillRect(r() * 1024, r() * 1024, 6 + r() * 14, 6 + r() * 14);
        }
        for (let i = 0; i < 60; i++) {
          g.fillStyle = 'rgba(52,78,44,0.85)';
          g.beginPath();
          g.ellipse(r() * 1024, r() * 1024, 8 + r() * 30, 6 + r() * 20, r() * 3, 0, Math.PI * 2);
          g.fill();
        }
        for (let i = 0; i < 40; i++) {
          g.fillStyle = 'rgba(150,145,138,0.9)';
          g.beginPath();
          g.arc(r() * 1024, r() * 1024, 1.5 + r() * 3, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = '#8e8a82';
        g.beginPath();
        g.arc(512, 512, 18, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#46667e';
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(0, 420);
        g.bezierCurveTo(300, 470, 420, 530, 512, 512);
        g.bezierCurveTo(640, 490, 760, 640, 1024, 700);
        g.stroke();
}

/** Distance at which the ground is drawn: real until 1,5 km, then scaled to keep its angular size. */
const groundDistance = (alt: number) => Math.min(alt, 1500);

/** Sky colours by altitude (km). */
const SKY_TOP: [number, string][] = [[0, '#5b8fd1'], [6, '#3f74c2'], [11, '#1d4598'], [20, '#0a1a48'], [40, '#02040c']];
const SKY_LOW: [number, string][] = [[0, '#e3e8ea'], [6, '#c9d9ea'], [11, '#9cb9df'], [20, '#5b7fbf'], [40, '#2a3f78']];
const colorAt = (table: [number, string][], km: number) => {
  let i = 0;
  while (i < table.length - 2 && km > table[i + 1][0]) i++;
  const [a, ca] = table[i];
  const [b, cb] = table[i + 1];
  return new THREE.Color(ca).lerp(new THREE.Color(cb), clamp01((km - a) / (b - a)));
};

const STAR_GEO = (() => {
  const r = seeded(77);
  const pts = new Float32Array(1200 * 3);
  for (let i = 0; i < 1200; i++) {
    const u = r() * 2 - 1;
    const a = r() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    pts.set([s * Math.cos(a), Math.abs(u) * 0.9 + 0.1, s * Math.sin(a)], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  return g;
})();
const Stars: React.FC<{alpha: number; radius: number}> = ({alpha, radius}) =>
  alpha <= 0.01 ? null : (
    <points geometry={STAR_GEO} scale={radius}>
      <pointsMaterial color="#ffffff" size={2.2} sizeAttenuation={false} transparent opacity={alpha} fog={false} depthWrite={false} />
    </points>
  );

/** Cloud puffs of the 2 km layer (real metres around Marc). */
const CLOUD_ALT = 2000;
const PUFFS = (() => {
  const r = seeded(55);
  return Array.from({length: 70}, () => ({x: (r() - 0.5) * 1800, z: (r() - 0.5) * 1800, y: (r() - 0.5) * 60, s: 120 + r() * 220}));
})();

/** A plain block airliner (metres), nose toward +x. */
const Airliner: React.FC = () => (
  <group>
    <group rotation={[0, 0, Math.PI / 2]}>
      <Cyl p={[0, 0, 0]} rad={2.8} h={60} c="#f2f3f5" />
      <Cyl p={[0, 32, 0]} rad={1.4} h={4} c="#e7e8eb" />
    </group>
    <Block p={[2, -0.8, 0]} s={[9, 0.5, 60]} r={[0, 0.5, 0]} c="#d8dade" />
    <Block p={[-27, 5, 0]} s={[6, 9, 0.5]} r={[0, 0, -0.4]} c="#2b5a8a" />
    <Block p={[-27, 1, 0]} s={[4, 0.4, 18]} r={[0, 0.4, 0]} c="#d8dade" />
    {[-11, 11].map((z) => <Cyl key={z} p={[6, -2.4, z]} rad={1.2} h={4.5} r={[0, 0, Math.PI / 2]} c="#b9bcc2" />)}
    {Array.from({length: 18}, (_, i) => <Block key={i} p={[20 - i * 2.6, 0.9, 2.78]} s={[0.6, 0.5, 0.05]} c="#2a3038" />)}
  </group>
);

const Sky: React.FC<{t: number}> = ({t}) => {
  const glow = useGlowTexture();
  const city = useCityTex();
  const region = useRegionTex();
  const alt = altitudeAt(t);
  const km = alt / 1000;
  const d = groundDistance(alt);
  const k = d / alt;
  const top = colorAt(SKY_TOP, km);
  const low = colorAt(SKY_LOW, km);
  const fogFar = d * mix(5, 2.2, km / 18);
  const cloudY = CLOUD_ALT - alt;
  // The real vertical gap closes far too fast for the eye: shown at a tenth.
  const planeY = (10000 - alt) * 0.1;
  return (
    <>
      <group scale={[30, 30, 30]}>
        <SkyDome top={top} bottom={low} />
      </group>
      <fog attach="fog" args={[low.getStyle(), d * 0.25, fogFar]} />
      <hemisphereLight color="#dbe8f6" groundColor="#6e6a5c" intensity={1.0} />
      <directionalLight color="#fff1d8" intensity={1.8} position={[30, 50, 20]} />
      <ambientLight intensity={0.25} />
      <Stars alpha={smooth(14, 22, km)} radius={2500} />
      {/* Ground, drawn at d but with the angular size it has from altitude alt */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -d * 1.002, 0]} scale={REGION_W * k}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={region} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0.3]} position={[0, -d, 0]} scale={CITY_W * k}>
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial map={city} roughness={1} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {Math.abs(cloudY) < 1400 &&
        PUFFS.map((c, i) => (
          <sprite key={i} position={[c.x, cloudY + c.y, c.z]} scale={[c.s, c.s * 0.55, 1]}>
            <spriteMaterial map={glow} color="#ffffff" transparent opacity={0.85} depthWrite={false} />
          </sprite>
        ))}
      {Math.abs(t - PLANE) < 3 && (
        <group position={[60 * (t - PLANE), planeY, -95]}>
          <Airliner />
        </group>
      )}
      <MarcFigure t={t} />
    </>
  );
};

// ---------- Space: the curved Earth, drawn behind everything at a scaled distance ----------
const R_EARTH = 6371000;
const PARIS = lonLatUV(2.35, 48.85);
/** The 300 km region bent onto the sphere (real metres; the top of the cap at y = 0). */
const useCapGeometry = () =>
  useMemo(() => {
    const g = new THREE.PlaneGeometry(REGION_W, REGION_W, 96, 96);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      p.setY(i, Math.sqrt(R_EARTH * R_EARTH - x * x - z * z) - R_EARTH);
    }
    g.computeVertexNormals();
    return g;
  }, []);

const Space: React.FC<{t: number}> = ({t}) => {
  const {map, clouds} = useEarthTextures(PARIS.hu, PARIS.hv);
  const cap = useCapGeometry();
  const capTex = useRegionTex(true);
  const alt = altitudeAt(t);
  const d = groundDistance(alt);
  const k = d / alt;
  // Turn the globe so that Paris is straight below Marc.
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(hotspotVector(PARIS.hu, PARIS.hv), new THREE.Vector3(0, 1, 0)), []);
  const r = R_EARTH * k;
  const drift = t - SPACE_FROM;
  return (
    <>
      <color attach="background" args={['#02030a']} />
      <Stars alpha={1} radius={2500} />
      <ambientLight intensity={0.25} />
      <directionalLight color="#fff6e6" intensity={2.4} position={[40, 25, 30]} />
      <group position={[0, -(r + d), 0]} quaternion={q}>
        <mesh renderOrder={-2}>
          <sphereGeometry args={[r, 128, 96]} />
          <meshStandardMaterial map={map} color="#a9c39c" depthWrite={false} />
        </mesh>
        <mesh renderOrder={-1} scale={1.002}>
          <sphereGeometry args={[r, 96, 64]} />
          <meshStandardMaterial map={clouds} transparent depthWrite={false} />
        </mesh>
      </group>
      {/* Detailed region under Marc, fading into the globe */}
      <mesh geometry={cap} position={[0, -d, 0]} scale={k} renderOrder={-1}>
        <meshStandardMaterial map={capTex} transparent roughness={1} depthWrite={false} />
      </mesh>
      {/* Atmosphere (≈ 70 km): a blue haze over the Earth, thickest on the limb (transparent: drawn after Marc, behind him) */}
      <mesh position={[0, -(r + d), 0]} scale={1 + 70000 / R_EARTH}>
        <sphereGeometry args={[r, 96, 64]} />
        <meshBasicMaterial color="#6fa8ff" transparent opacity={0.35 * smooth(45000, 70000, alt)} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <group rotation={[0.08 * drift, 0.12 * drift, 0.05 * drift]}>
        <MarcFigure t={t} />
      </group>
    </>
  );
};

// ---------- Camera ----------
const Rig: React.FC<{pos: THREE.Vector3; target: THREE.Vector3; fov: number; far: number}> = ({pos, target, fov, far}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.copy(pos);
    camera.up.set(0, 1, 0);
    camera.fov = fov;
    camera.near = 0.05;
    camera.far = far;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  });
  return null;
};

type View = {pos: THREE.Vector3; target: THREE.Vector3; fov: number; shake?: number};
type Shot = ShotOf<View>;

export const SHOTS: Shot[] = [
  // Hook: low under the lamppost, Marc upside down against the sky.
  {from: 0, view: (t, k) => ({pos: V(mix(-4.0, -4.3, k), 1.15, mix(1.6, 1.2, k)), target: V(-6.3, 3.3, -2.0), fov: 52})},
  // He lets go: the camera stays on the pavement and tilts up after him.
  {from: 4.8, view: (t) => {
    const m = marcStreet(t);
    return {pos: V(-4.2, 1.3, 1.4), target: m, fov: mix(52, 22, smooth(5.3, 7.4, t))};
  }},
  // Above the rooftops: the avenue and the Eiffel Tower below him.
  {from: 7.4, view: (t, k) => {
    const m = marcStreet(t);
    return {pos: m.clone().add(V(0.6, mix(2.2, 2.8, k), mix(4.2, 5.0, k))), target: m.clone().add(V(0, -7, -14)), fov: 55};
  }},
  // Sky: from above, his face, the city far below; clouds rush up.
  {from: SKY_FROM, view: (t, k) => ({pos: V(mix(0.6, 0.3, k), mix(3.6, 4.6, k), mix(-2.2, -1.8, k)), target: V(0, -0.3, 0.2), fov: 55,
    shake: 0.4 * Math.max(0, 1 - Math.abs(t - CLOUDS) / 1.5)})},
  // Half of the air below: close on his face, short of breath.
  {from: 15.8, view: (t, k) => ({pos: V(mix(0.35, 0.25, k), mix(1.3, 1.15, k), mix(-0.3, -0.2, k)), target: V(0, 0.05, 0.45), fov: 45})},
  // Higher than Everest: wide side view, the haze of the ground.
  {from: 21.2, view: (t, k) => ({pos: V(mix(4.0, 5.5, k), mix(1.1, 1.6, k), mix(2.0, 2.8, k)), target: V(0, -1.6, 0), fov: 50})},
  // The airliner crosses in front of him.
  {from: 26.6, view: (t, k) => ({pos: V(0.3, -1.2, mix(4.2, 4.8, k)), target: V(0, 1.5, -95), fov: 50})},
  // Armstrong limit: frozen, the sky turns black.
  {from: 31.8, view: (t, k) => ({pos: V(mix(0.5, 0.35, k), mix(1.7, 1.45, k), mix(-0.7, -0.5, k)), target: V(0, 0, 0.35), fov: 46})},
  // Space: the curve of the Earth under him.
  {from: SPACE_FROM, view: (t, k) => ({pos: V(mix(2.4, 3.0, k), mix(0.5, 0.7, k), mix(2.6, 3.2, k)), target: V(0, -0.35, 0), fov: 50})},
  // Pull back: a speck above the Earth.
  {from: 42.0, view: (t, k) => ({pos: V(mix(3.0, 8, k), mix(0.7, 2.5, k), mix(3.2, 10, k)), target: V(0, mix(-0.35, -1.5, k), 0), fov: 50})},
];
export const CUTS = cutsOf(SHOTS);

const shotAt = (t: number): View => shotAtOf(SHOTS, t, DURATION);

export const Scene3D: React.FC<{t: number}> = ({t}) => {
  const base = shotAt(t);
  const s = base.shake ?? 0;
  const view = s > 0 ? {...base, pos: base.pos.clone().add(V(Math.sin(t * 61) * 0.06 * s, Math.sin(t * 47) * 0.05 * s, 0))} : base;
  const world = worldAt(t);
  return (
    <>
      <Rig pos={view.pos} target={view.target} fov={view.fov} far={world === 'street' ? 3000 : 12000} />
      {world === 'street' && <Street t={t} view={view} />}
      {world === 'sky' && <Sky t={t} />}
      {world === 'space' && <Space t={t} />}
    </>
  );
};
