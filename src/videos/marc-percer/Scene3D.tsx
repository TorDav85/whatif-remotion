import React, {useLayoutEffect, useRef} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {clamp01, smooth} from '../../core/animation';
import {Block, Cyl, Ball, seeded} from '../../assets/kit';
import {Person} from '../../assets/Person';
import {Bookshelf, Computer, Desk, FloorLamp, InteriorWindow, OfficeChair, PottedPlant, Rug, WallShelf} from '../../assets/interior';
import {Marc} from '../../shared/characters/Marc';
import {projectToScreen} from '../../shared/three/projection';
import {cutsOf, shotAt as shotAtOf, type Shot as ShotOf} from '../../shared/three/shots';

type V3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mix = (a: number, b: number, k: number) => a + (b - a) * clamp01(k);
const faceYaw = (from: V3, to: V3) => Math.atan2(-(to[0] - from[0]), -(to[2] - from[2]));

// ---------- Story clock (s). Mirrored in scripts/audio/marc-percer.py ----------
export const BLAME = 5.0;
export const BLAME_POPS = [5.9, 7.4, 8.9];
export const OPEN = 10.6;
export const SWIPE = 15.6;
export const FAST_SWIPES = [18.4, 19.3, 20.1, 20.8];
export const SIGNAL = 21.8;
export const GOOD_CURVE = 24.6;
export const BUY = 27.6;
export const BOTS_IN: [number, number] = [28.4, 30.2];
export const NOTHING = 31.2;
export const FAKE = 38.0;
export const BOTS_TURN = 38.6;
export const BANNED = 41.6;
export const BOTS_OUT = 42.8;
export const JULIEN = 43.8;
export const ADVICE = 46.4;
export const REDO = 48.8;
export const DOMINO_START = 49.4;
export const REVEAL = 53.2;
export const CLIMB = 56.0;
export const PUNCH = 62.0;
export const END = 71.0;
export const DURATION = 75;

export type World = 'room' | 'feed' | 'curve' | 'dominoes' | 'grid';
export const worldAt = (t: number): World =>
  t < OPEN ? 'room' : t < SIGNAL ? 'feed' : t < BUY ? 'curve' : t < REDO ? 'room' : t < CLIMB ? 'dominoes' : t < PUNCH ? 'grid' : 'room';
export const DIPS = [OPEN, SIGNAL, BUY, REDO, CLIMB, PUNCH];

/** Views shown on the HUD (fiction: the counts are invented for the story). */
export const viewsAt = (t: number) => (t < CLIMB + 0.5 ? 12 : Math.round(mix(12, 1_240_000, Math.pow(smooth(CLIMB + 0.5, PUNCH - 0.6, t), 2.2))));
/** Followers: Marc buys 10 000. */
export const followersAt = (t: number) => Math.round(37 + 10_000 * smooth(BOTS_IN[0], BOTS_IN[1], t));

const MODEL_H = 2.06;
const S = 1.8 / MODEL_H;
const SHIRT_JULIEN = '#3a6fb0';

// ---------- Office: Marc films himself ----------
const MARC_SPOT: V3 = [0, 0, 0.4];
const JULIEN_SPOT: V3 = [0.8, 0, 0.05];
const TRIPOD: V3 = [0, 0, -0.55];

const Tripod: React.FC<{lit: number}> = ({lit}) => (
  <group position={TRIPOD}>
    {[0, 2.1, 4.2].map((a) => (
      <Cyl key={a} p={[Math.sin(a) * 0.14, 0.62, Math.cos(a) * 0.14]} rad={0.012} h={1.26} r={[Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22]} c="#22252a" />
    ))}
    <Cyl p={[0, 1.38, 0]} rad={0.014} h={0.3} c="#22252a" />
    {/* Phone, screen turned towards Marc */}
    <Block p={[0, 1.56, 0]} s={[0.08, 0.16, 0.012]} c="#0e1013" />
    <Block p={[0, 1.56, 0.007]} s={[0.07, 0.145, 0.002]} c="#8fcfff" e="#6cb4ee" ei={0.9} />
    {/* Ring light */}
    <mesh position={[0, 1.56, 0.01]}>
      <torusGeometry args={[0.2, 0.018, 8, 40]} />
      <meshStandardMaterial color="#ffffff" emissive="#fff6e0" emissiveIntensity={1.4 * lit} />
    </mesh>
    <pointLight position={[0, 1.56, 0.25]} intensity={1.2 * lit} distance={2.2} color="#fff4e0" />
  </group>
);

const Office: React.FC = () => (
  <group>
    <hemisphereLight color="#fff4e4" groundColor="#3a3028" intensity={0.8} />
    <directionalLight color="#ffe9c8" intensity={1.3} position={[-2, 4, -5]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[10, 10]} /><meshStandardMaterial color="#9a7452" roughness={0.85} /></mesh>
    {Array.from({length: 26}, (_, i) => <Block key={i} p={[-5 + i * 0.4, 0.002, 0]} s={[0.01, 0.004, 10]} c="#7a5a40" />)}
    <mesh position={[0, 1.4, 2.2]} rotation={[0, Math.PI, 0]}><planeGeometry args={[10, 2.8]} /><meshStandardMaterial color="#5f7a8c" roughness={0.95} /></mesh>
    <mesh position={[-3, 1.4, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[10, 2.8]} /><meshStandardMaterial color="#d3c9b8" roughness={0.95} /></mesh>
    <mesh position={[3, 1.4, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[10, 2.8]} /><meshStandardMaterial color="#d3c9b8" roughness={0.95} /></mesh>
    <mesh position={[0, 1.4, -3.5]}><planeGeometry args={[10, 2.8]} /><meshStandardMaterial color="#d9cfbf" roughness={0.95} /></mesh>
    <mesh position={[0, 2.8, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[10, 10]} /><meshStandardMaterial color="#efe9de" roughness={1} /></mesh>
    <group position={[-1.9, 0, 2.0]}><Bookshelf width={1.1} /></group>
    <group position={[1.6, 1.35, 2.18]}><WallShelf /></group>
    <group position={[-2.55, 0, 0.3]} rotation={[0, -Math.PI / 2, 0]}>
      <Desk width={1.4} />
      <group position={[0, 0.75, 0.05]}><Computer on={1} screen="#e84a6a" /></group>
      <group position={[0, 0, -0.55]}><OfficeChair turn={0.4} /></group>
    </group>
    <group position={[0, 0, 0.5]}><Rug w={2.6} d={1.8} color="#2b3a55" border="#e8c45a" /></group>
    <group position={[2.4, 0, 1.6]}><FloorLamp lit={0.6} /></group>
    <group position={[2.98, 1.0, -1.2]} rotation={[0, -Math.PI / 2, 0]}><InteriorWindow curtain="#b8322a" light={0.7} /></group>
    <group position={[2.55, 0, -2.6]}><PottedPlant size={1.1} /></group>
  </group>
);

/** 10 000 bought followers: grey, faceless, and they never watch. */
const BOTS = (() => {
  const r = seeded(31);
  const out: {p: V3; delay: number}[] = [];
  [0.95, 1.35, 1.75].forEach((z, row) => {
    for (let x = -1.8; x <= 2.41; x += 0.52) {
      if (row === 0 && Math.abs(x) < 0.45) continue;
      out.push({p: [x + (r() - 0.5) * 0.12, 0, z + (r() - 0.5) * 0.1], delay: r()});
    }
  });
  return out;
})();
const Bots: React.FC<{t: number}> = ({t}) => {
  return (
    <group>
      {BOTS.map((b, i) => {
        const pop = smooth(BOTS_IN[0] + b.delay * 1.4, BOTS_IN[0] + b.delay * 1.4 + 0.25, t) * (1 - smooth(BOTS_OUT + b.delay * 0.6, BOTS_OUT + b.delay * 0.6 + 0.3, t));
        if (pop <= 0.01) return null;
        return (
          <group key={i} position={b.p} rotation={[0, mix(0, Math.PI, smooth(BOTS_TURN + b.delay * 0.5, BOTS_TURN + b.delay * 0.5 + 0.4, t)), 0]} scale={[pop, pop, pop]}>
            <Person shirt="#7d838c" pants="#5c626b" skin="#a3a8b0" hair="#6b7079" hairStyle="chauve" height={0.86} />
          </group>
        );
      })}
    </group>
  );
};

const marcArms = (t: number): {left?: V3; right?: V3} => {
  if (t >= BLAME && t < OPEN) {
    const up = smooth(BLAME, BLAME + 0.4, t) * (0.6 + 0.4 * Math.abs(Math.sin((t - BLAME) * 1.6)));
    return {left: [-0.5, mix(0.95, 1.95, up), -0.15], right: [0.5, mix(0.95, 1.95, up), -0.15]};
  }
  if (t >= BUY && t < BOTS_IN[0]) return {right: [0.25, 1.45, -0.35]};
  if (t >= NOTHING && t < FAKE) return {left: [-0.18, 1.78, -0.12]};
  if (t >= PUNCH + 0.6) {
    const up = smooth(PUNCH + 0.6, PUNCH + 1.0, t);
    return {right: [0.45, mix(0.95, 2.05, up), -0.2]};
  }
  return {};
};

const Room: React.FC<{t: number}> = ({t}) => {
  const julien = t >= JULIEN && t < REDO;
  const arms = marcArms(t);
  const marcYaw = julien ? mix(0, faceYaw(MARC_SPOT, JULIEN_SPOT), smooth(JULIEN + 0.8, JULIEN + 1.4, t)) : 0;
  const worried = t < BUY ? 0.7 : t < JULIEN ? 0.9 : t < PUNCH ? 0.3 : 0;
  return (
    <group>
      <Office />
      <Tripod lit={1} />
      <group position={MARC_SPOT} rotation={[0, marcYaw, 0]}>
        <group scale={S}>
          <Marc t={t} cold={worried * 0.35} smile={t >= PUNCH ? 1 : 0} leftHand={arms.left} rightHand={arms.right} />
        </group>
      </group>
      {t >= BUY && t < JULIEN && <Bots t={t} />}
      {julien && (
        <group position={JULIEN_SPOT} rotation={[0, faceYaw(JULIEN_SPOT, MARC_SPOT), 0]}>
          <Person shirt={SHIRT_JULIEN} pants="#2f343c" skin="#d9a27c" hair="#1e1712" />
        </group>
      )}
      {t >= PUNCH && (
        <group position={[1.15, 0, 0.9]} rotation={[0, faceYaw([1.15, 0, 0.9], MARC_SPOT), 0]}>
          <Person shirt={SHIRT_JULIEN} pants="#2f343c" skin="#d9a27c" hair="#1e1712" />
        </group>
      )}
    </group>
  );
};

// ---------- The feed: Marc's video on a phone, swiped away ----------
const PHONE_W = 0.9;
const PHONE_H = 1.8;
const SCREEN_W = 0.82;
const SCREEN_H = 1.66;
const CLIP = [
  new THREE.Plane(new THREE.Vector3(0, -1, 0), SCREEN_H / 2),
  new THREE.Plane(new THREE.Vector3(0, 1, 0), SCREEN_H / 2),
  new THREE.Plane(new THREE.Vector3(-1, 0, 0), SCREEN_W / 2),
  new THREE.Plane(new THREE.Vector3(1, 0, 0), SCREEN_W / 2),
];

/** Clips every mesh of its children to the phone screen. */
const Clipped: React.FC<{children: React.ReactNode}> = ({children}) => {
  const ref = useRef<THREE.Group>(null);
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    gl.localClippingEnabled = true;
    ref.current?.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = m.material as THREE.Material;
      if (mat.clippingPlanes !== CLIP) {
        mat.clippingPlanes = CLIP;
        mat.needsUpdate = true;
      }
    });
  });
  return <group ref={ref}>{children}</group>;
};

/** Number of swipes done at time t (eased, so the cards slide). */
export const scrollAt = (t: number) =>
  [SWIPE, ...FAST_SWIPES].reduce((acc, at, i) => acc + smooth(at, at + (i === 0 ? 0.45 : 0.28), t), 0);

const CARD_COLORS = ['#e9dcc6', '#ffb347', '#7c5cff', '#3fc1a5', '#ff5c8a', '#4a9ad6'];
const Card: React.FC<{k: number; t: number}> = ({k, t}) => {
  const bg = CARD_COLORS[k];
  return (
    <group>
      <Block p={[0, 0, -0.045]} s={[SCREEN_W, SCREEN_H, 0.004]} c={bg} e={bg} ei={0.25} />
      {k === 0 && (
        <group>
          {/* Marc talking to camera in his office: the slow intro */}
          <Block p={[0, 0.25, -0.05]} s={[SCREEN_W, 0.9, 0.004]} c="#5f7a8c" />
          <Block p={[0.2, 0.45, -0.055]} s={[0.22, 0.06, 0.004]} c="#ff3b5c" e="#ff3b5c" ei={0.6} />
          <group position={[0, -0.82, -0.12]} scale={0.62}>
            <Marc t={t} leftHand={[-0.35, 1.25 + 0.08 * Math.sin(t * 5), -0.25]} />
          </group>
        </group>
      )}
      {k === 1 && (
        <group position={[0, -0.25, -0.15]}>
          {/* A cat */}
          <Ball p={[0, 0.0, 0]} rad={0.2} s={[1.2, 0.9, 1]} c="#f0a040" />
          <Ball p={[0, 0.25, -0.05]} rad={0.14} c="#f0a040" />
          {[-1, 1].map((s) => <mesh key={s} position={[s * 0.08, 0.38, -0.05]}><coneGeometry args={[0.04, 0.09, 4]} /><meshStandardMaterial color="#e08a30" flatShading /></mesh>)}
          {[-1, 1].map((s) => <Ball key={`e${s}`} p={[s * 0.05, 0.27, -0.18]} rad={0.022} c="#1a1a1a" detail={0} />)}
        </group>
      )}
      {k === 2 && (
        <group position={[0, 0, -0.2]} rotation={[0.4, t * 2, 0]}>
          {[0, 1, 2, 3].map((i) => <Block key={i} p={[Math.cos(i * 1.57) * 0.2, 0, Math.sin(i * 1.57) * 0.2]} s={[0.12, 0.12, 0.12]} c={['#ffe45c', '#ff5c8a', '#3fc1a5', '#ffffff'][i]} />)}
        </group>
      )}
      {k >= 3 && (
        <group position={[0, -0.1, -0.15]} rotation={[0.3, t * 1.5 + k, 0]}>
          <Ball p={[0, 0, 0]} rad={0.2} c={['#ffffff', '#ffe45c', '#1a1a1a'][k - 3]} detail={0} />
        </group>
      )}
    </group>
  );
};

/** The thumb that swipes the video away. */
const thumbAt = (t: number): {y: number; z: number; show: number} => {
  const swipes = [SWIPE, ...FAST_SWIPES];
  let y = -1.25;
  let z = -0.35;
  let show = smooth(SWIPE - 0.6, SWIPE - 0.3, t);
  for (const at of swipes) {
    const k = smooth(at - 0.1, at + 0.3, t) - smooth(at + 0.3, at + 0.45, t);
    if (k > 0) {
      y = mix(-0.6, 0.45, smooth(at - 0.1, at + 0.3, t));
      z = -0.09;
    }
  }
  if (t > FAST_SWIPES[3] + 0.6) show = 1 - smooth(FAST_SWIPES[3] + 0.6, FAST_SWIPES[3] + 0.9, t);
  return {y, z, show};
};

const Feed: React.FC<{t: number}> = ({t}) => {
  const scroll = scrollAt(t);
  const thumb = thumbAt(t);
  return (
    <group>
      <color attach="background" args={['#120f22']} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[-1, 2, -3]} intensity={1.2} />
      {/* Floating icons behind the phone */}
      {Array.from({length: 14}, (_, i) => {
        const r = seeded(i + 50);
        const x = (r() - 0.5) * 4;
        const y = ((r() * 4 + t * 0.15) % 4) - 2;
        return <Ball key={i} p={[x, y, 1.2 + r() * 1.5]} rad={0.06 + r() * 0.05} c={['#ff3b5c', '#ffe45c', '#7c5cff'][i % 3]} e={['#ff3b5c', '#ffe45c', '#7c5cff'][i % 3]} ei={0.8} detail={0} />;
      })}
      <Block p={[0, 0, 0]} s={[PHONE_W, PHONE_H, 0.07]} c="#0b0c10" />
      <Block p={[0, 0, -0.036]} s={[SCREEN_W, SCREEN_H, 0.002]} c="#000000" />
      <Block p={[0, PHONE_H / 2 - 0.05, -0.04]} s={[0.18, 0.03, 0.004]} c="#050505" />
      <Clipped>
        {CARD_COLORS.map((_, k) => (
          <group key={k} position={[0, (scroll - k) * SCREEN_H, 0]}>
            {Math.abs(scroll - k) < 1.05 && <Card k={k} t={t} />}
          </group>
        ))}
      </Clipped>
      {thumb.show > 0 && (
        <group position={[0.18, thumb.y, thumb.z]} rotation={[0.3, 0, 0.35]} scale={thumb.show}>
          <Cyl p={[0, -0.25, 0]} rad={0.075} h={0.5} c="#e6ae84" />
          <Ball p={[0, 0.02, 0]} rad={0.08} c="#efbd96" />
          <Block p={[0, 0.03, -0.06]} s={[0.08, 0.06, 0.02]} c="#f5d6c6" />
        </group>
      )}
    </group>
  );
};

// ---------- Who stays? Retention bars ----------
export const BARS = 14;
const BAR_W = 0.1;
/** The camera looks towards +z, so screen-right is -x: time runs from +x to -x. */
export const barX = (i: number) => -(i - (BARS - 1) / 2) * 0.12;
const marcRetention = (i: number) => 0.1 + 0.9 * Math.exp(-i * 1.3);
const goodRetention = (i: number) => 0.95 - 0.028 * i;
const Curve: React.FC<{t: number}> = ({t}) => (
  <group>
    <color attach="background" args={['#0a0818']} />
    <ambientLight intensity={0.7} />
    <directionalLight position={[-1, 3, -4]} intensity={1.2} />
    <Block p={[0, -0.005, 0]} s={[1.9, 0.01, 0.4]} c="#3a3560" />
    <Block p={[0.92, 0.6, 0.05]} s={[0.01, 1.2, 0.01]} c="#8a84b8" />
    {Array.from({length: BARS}, (_, i) => {
      const grow = smooth(SIGNAL + 0.3 + i * 0.12, SIGNAL + 0.6 + i * 0.12, t);
      const h = Math.max(0.002, marcRetention(i) * 1.1 * grow);
      const g = smooth(GOOD_CURVE + i * 0.09, GOOD_CURVE + 0.3 + i * 0.09, t);
      const hg = Math.max(0.002, goodRetention(i) * 1.1 * g);
      return (
        <group key={i}>
          {g > 0 && <Block p={[barX(i), hg / 2, 0.08]} s={[BAR_W, hg, BAR_W]} c="#ffd23f" e="#ffb300" ei={0.35} />}
          <Block p={[barX(i), h / 2, -0.05]} s={[BAR_W, h, BAR_W]} c="#ff4d5e" e="#ff2040" ei={0.35} />
        </group>
      );
    })}
  </group>
);

// ---------- Redo: the dominoes fall in the very first second ----------
const TABLE_Y = 0.76;
const DOMINO = {w: 0.09, h: 0.18, d: 0.025, gap: 0.11};
const DOMINOES = (() => {
  const pathAt = (u: number): [number, number] => [-1.3 + 2.6 * u, 0.25 * Math.sin(u * Math.PI * 2.2)];
  const pts: [number, number][] = [];
  const fine = 600;
  let acc = 0;
  let prev = pathAt(0);
  pts.push(prev);
  for (let j = 1; j <= fine; j++) {
    const p = pathAt(j / fine);
    acc += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    if (acc >= DOMINO.gap) {
      pts.push(p);
      acc = 0;
    }
    prev = p;
  }
  return pts.map((p, i) => {
    const q = pts[Math.min(pts.length - 1, i + 1)];
    const o = pts[Math.max(0, i - 1)];
    return {x: p[0], z: p[1], yaw: Math.atan2(q[0] - o[0], q[1] - o[1])};
  });
})();
const STEP = 0.075;
export const DOMINO_END = DOMINO_START + DOMINOES.length * STEP + 0.3;
const COLORS = ['#ff4d5e', '#ffd23f', '#3fc1a5', '#7c5cff', '#4a9ad6'];
const leanOf = (i: number, t: number) => {
  const at = DOMINO_START + i * STEP;
  const rest = i === DOMINOES.length - 1 ? 1.5 : Math.asin(DOMINO.gap / DOMINO.h) * 0.98;
  return rest * smooth(at, at + 0.14, t);
};
/** Position of the falling front (for the tracking camera). */
const frontAt = (t: number): V3 => {
  const f = Math.max(0, Math.min(DOMINOES.length - 1, (t - DOMINO_START) / STEP));
  const a = DOMINOES[Math.floor(f)];
  const b = DOMINOES[Math.min(DOMINOES.length - 1, Math.floor(f) + 1)];
  const k = f - Math.floor(f);
  return [mix(a.x, b.x, k), TABLE_Y, mix(a.z, b.z, k)];
};

const Dominoes: React.FC<{t: number}> = ({t}) => (
  <group>
    <Office />
    <Block p={[0, TABLE_Y - 0.03, 0]} s={[3.0, 0.06, 1.0]} c="#e8dcc4" />
    {[[-1.4, -0.4], [1.4, -0.4], [-1.4, 0.4], [1.4, 0.4]].map(([x, z]) => <Block key={`${x}${z}`} p={[x, (TABLE_Y - 0.06) / 2, z]} s={[0.06, TABLE_Y - 0.06, 0.06]} c="#3a3f47" />)}
    {DOMINOES.map((d, i) => (
      <group key={i} position={[d.x, TABLE_Y, d.z]} rotation={[0, d.yaw, 0]}>
        <group position={[0, 0, DOMINO.d / 2]} rotation={[leanOf(i, t), 0, 0]}>
          <Block p={[0, DOMINO.h / 2, -DOMINO.d / 2]} s={[DOMINO.w, DOMINO.h, DOMINO.d]} c={COLORS[i % COLORS.length]} />
        </group>
      </group>
    ))}
    {/* Marc behind the table, then he smiles */}
    <group position={[0.1, 0, 0.95]} scale={S}>
      <Marc t={t} smile={smooth(DOMINO_END, DOMINO_END + 0.4, t)} />
    </group>
    <Tripod lit={1} />
  </group>
);

// ---------- Climb: the video is shown to more and more people ----------
const GRID_N = 11;
const PHONES = Array.from({length: GRID_N * GRID_N}, (_, i) => {
  const gx = (i % GRID_N) - (GRID_N - 1) / 2;
  const gy = Math.floor(i / GRID_N) - (GRID_N - 1) / 2;
  return {x: gx * 0.42, y: gy * 0.7, ring: Math.max(Math.abs(gx), Math.abs(gy)), jitter: seeded(i + 7)()};
});
const Grid: React.FC<{t: number}> = ({t}) => (
  <group>
    <color attach="background" args={['#07060f']} />
    <ambientLight intensity={0.6} />
    {PHONES.map((p, i) => {
      const at = CLIMB + 0.4 + p.ring * 0.75 + p.jitter * 0.3;
      const lit = smooth(at, at + 0.25, t);
      const c = COLORS[i % COLORS.length];
      return (
        <group key={i} position={[p.x, p.y, 0]}>
          <Block p={[0, 0, 0]} s={[0.3, 0.58, 0.03]} c="#15161c" />
          <Block p={[0, 0, -0.017]} s={[0.27, 0.53, 0.004]} c={lit > 0 ? c : '#1e2030'} e={c} ei={1.1 * lit} />
        </group>
      );
    })}
  </group>
);

// ---------- Camera ----------
const Rig: React.FC<{pos: THREE.Vector3; target: THREE.Vector3; fov: number}> = ({pos, target, fov}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.copy(pos);
    camera.up.set(0, 1, 0);
    camera.fov = fov;
    camera.near = 0.01;
    camera.far = 3000;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  });
  return null;
};

type View = {pos: THREE.Vector3; target: THREE.Vector3; fov: number};
type Shot = ShotOf<View>;

export const SHOTS: Shot[] = [
  // Hook: Marc in front of his ring light, 12 views.
  {from: 0, view: (t, k) => ({pos: V(mix(-0.9, -0.75, k), 1.6, mix(-2.2, -1.9, k)), target: V(0, 1.25, 0.4), fov: 46})},
  // He blames everything: wide office.
  {from: BLAME, view: (t, k) => ({pos: V(mix(1.9, 1.6, k), mix(2.2, 2.1, k), mix(-2.6, -2.3, k)), target: V(0, 1.1, 0.5), fov: 50})},
  // His video on a phone.
  {from: OPEN, view: (t, k) => ({pos: V(0, 0.05, mix(-3.5, -3.2, k)), target: V(0, -0.25, 0), fov: 42})},
  // Swiped away, then the feed rushes on.
  {from: SWIPE - 0.3, view: (t, k) => ({pos: V(mix(0.15, -0.1, k), 0.05, mix(-3.1, -3.4, k)), target: V(0, -0.25, 0), fov: 42})},
  // Who stays until the end?
  {from: SIGNAL, view: (t, k) => ({pos: V(mix(-0.2, 0.1, k), 0.55, mix(-4.3, -4.1, k)), target: V(0, 0.16, 0), fov: 44})},
  // Marc gets an idea.
  {from: BUY, view: (t, k) => ({pos: V(-0.75, 1.55, mix(-1.05, -0.9, k)), target: V(0, 1.4, 0.4), fov: 48})},
  // The bought followers appear.
  {from: BOTS_IN[0] - 0.2, view: (t, k) => ({pos: V(mix(0.5, 0.3, k), mix(2.1, 2.35, k), mix(-2.6, -3.0, k)), target: V(0.2, 0.95, 1.1), fov: 52})},
  // Nothing changes: close on Marc.
  {from: NOTHING, view: (t, k) => ({pos: V(mix(-1.25, -1.1, k), 1.62, mix(-1.2, -1.05, k)), target: V(0, 1.35, 0.4), fov: 46})},
  // They never watch: side view of the crowd.
  {from: FAKE, view: (t, k) => ({pos: V(mix(2.5, 2.3, k), mix(2.2, 2.35, k), mix(-1.9, -2.1, k)), target: V(0.1, 0.95, 1.2), fov: 52})},
  // Julien looks at the video.
  {from: JULIEN, view: (t, k) => ({pos: V(mix(1.8, 1.65, k), 1.6, mix(-1.6, -1.4, k)), target: V(0.35, 1.3, 0.25), fov: 46})},
  // "Start with the end": over Marc's shoulder on Julien.
  {from: ADVICE - 0.4, view: (t, k) => ({pos: V(-0.42, 1.72, mix(0.2, 0.3, k)), target: V(JULIEN_SPOT[0], 1.55, JULIEN_SPOT[2]), fov: 44})},
  // Dominoes: low tracking along the falling front.
  {from: REDO, view: (t) => {
    const f = frontAt(t);
    return {pos: V(f[0] - 0.45, f[1] + 0.32, f[2] - 0.75), target: V(f[0] + 0.1, f[1] + 0.06, f[2]), fov: 50};
  }},
  // Reveal: Marc smiles behind the fallen line.
  {from: REVEAL, view: (t, k) => ({pos: V(mix(0.8, 0.5, k), mix(1.3, 1.45, k), mix(-1.9, -2.2, k)), target: V(0.1, 1.05, 0.5), fov: 50})},
  // More and more phones light up.
  {from: CLIMB, view: (t, k) => ({pos: V(0, 0, mix(-1.4, -6.8, k)), target: V(0, 0, 0), fov: 46})},
  // Punch: Marc and Julien, a happy end.
  {from: PUNCH, view: (t, k) => ({pos: V(mix(0.8, 0.55, k), 1.55, mix(-1.9, -1.5, k)), target: V(0.35, 1.3, 0.55), fov: 46})},
];
export const CUTS = cutsOf(SHOTS);
export const viewAt = (t: number): View => shotAtOf(SHOTS, t, DURATION);

/** Screen position (px) of a 3D point at time t, for HTML labels that follow the scene. */
export const screenAt = (t: number, p: V3) => projectToScreen(viewAt(t), p, 1080, 1920);

/** Cover framing: Marc in the upper half, ring light around his face. */
const COVER_VIEW: View = {pos: V(-0.7, 1.55, -1.6), target: V(0, 1.05, 0.4), fov: 46};

export const Scene3D: React.FC<{t: number; cover?: boolean}> = ({t, cover}) => {
  const world = worldAt(t);
  const view = cover && world === 'room' ? COVER_VIEW : viewAt(t);
  return (
    <>
      <Rig pos={view.pos} target={view.target} fov={view.fov} />
      {world === 'room' && <Room t={t} />}
      {world === 'feed' && <Feed t={t} />}
      {world === 'curve' && <Curve t={t} />}
      {world === 'dominoes' && <Dominoes t={t} />}
      {world === 'grid' && <Grid t={t} />}
    </>
  );
};

