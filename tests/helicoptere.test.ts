// Physique et horloge de Helicoptere : ce qui doit rester vrai sans rendu.
// Le rendu ne peut pas être vérifié ici (sandbox) : on verrouille donc les valeurs et les fonctions
// pures qui décident de l'image (angle de rotor, poussée, battement, caméra).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTOROT, CYCLIC, DISSYM, DURATION, FPS, MASS_T, ROTOR_RADIUS, RPM, SPEED, SPEED_MARKS, TIP_SPEED, VISUAL_REV_PER_S,
  discTiltAt, heliAt, rotorAngleAt, rotorRateAt, thrustDir, viewAt,
} from '../src/videos/helicoptere/Scene3D';
import {HELI, bladeAzimuth, bladeTip} from '../src/assets/holo/Helicopter';

test('bout de pale : ω·r, et vitesse linéaire proportionnelle au rayon', () => {
  const omega = (RPM / 60) * 2 * Math.PI;
  assert.ok(Math.abs(TIP_SPEED - omega * ROTOR_RADIUS) < 1e-9, 'TIP_SPEED incohérent avec ω·r');
  assert.ok(TIP_SPEED > 200 && TIP_SPEED < 240, `${TIP_SPEED.toFixed(1)} m/s hors de l'ordre de grandeur attendu`);
  for (const mark of SPEED_MARKS) assert.ok(Math.abs(mark.v / mark.r - omega) < 1e-9, `vitesse incohérente à r = ${mark.r}`);
  assert.ok(SPEED_MARKS[0].v > SPEED_MARKS[1].v && SPEED_MARKS[1].v > SPEED_MARKS[2].v, 'les vitesses doivent décroître vers le moyeu');
});

test('angle de rotor : croissant, sans saut, ralenti en autorotation', () => {
  const dt = 1 / FPS;
  const perFrame = VISUAL_REV_PER_S * 2 * Math.PI * dt;
  let previous = rotorAngleAt(0);
  for (let f = 1; f <= DURATION * FPS; f++) {
    const angle = rotorAngleAt(f / FPS);
    const step = angle - previous;
    assert.ok(step > 0, `angle non croissant à l'image ${f}`);
    assert.ok(step < perFrame * 1.05 + 1e-6, `saut d'angle à l'image ${f} (${step.toFixed(3)} rad)`);
    previous = angle;
  }
  assert.ok(rotorRateAt(AUTOROT + 3) < rotorRateAt(AUTOROT - 1), 'le rotor doit ralentir quand le moteur est coupé');
});

test('poussée : normale au disque, vers l’avant quand le disque pique', () => {
  // −sin(0) vaut −0 : on normalise avant de comparer.
  const clean = (dir: number[]) => dir.map((x) => (Math.abs(x) < 1e-12 ? 0 : x));
  assert.deepEqual(clean(thrustDir(0, 0)), [0, 1, 0]);
  const forward = thrustDir(-0.34, 0);
  assert.ok(forward[2] < -0.2, `la poussée doit basculer vers −z (avant), z = ${forward[2]}`);
  for (const [x, z] of [[0, 0], [-0.34, 0], [0, 0.2], [-0.2, -0.15]]) {
    const dir = thrustDir(x, z);
    const norm = Math.hypot(dir[0], dir[1], dir[2]);
    assert.ok(Math.abs(norm - 1) < 1e-9, `norme ${norm} pour (${x}, ${z})`);
  }
});

test('horloge : disque à plat avant le cyclique, incliné après', () => {
  assert.equal(discTiltAt(0), 0);
  assert.equal(discTiltAt(CYCLIC - 0.1), 0);
  assert.ok(discTiltAt(CYCLIC + 2.2) < -0.3, `inclinaison ${discTiltAt(CYCLIC + 2.2)}`);
  assert.ok(Math.abs(discTiltAt(DURATION)) < 0.02, 'le disque doit revenir à plat à la fin');
});

test('vol : stationnaire puis descente en autorotation, moteur coupé', () => {
  const hover = heliAt(2);
  assert.equal(hover.engine, 1);
  assert.equal(hover.pos[1], 0);
  assert.ok(heliAt(AUTOROT + 0.6).engine === 0, 'le moteur doit être coupé après AUTOROT');
  const high = heliAt(AUTOROT).pos[1];
  const low = heliAt(DURATION - 0.5).pos[1];
  assert.ok(low < high - 1, `l'appareil doit descendre (${high.toFixed(2)} → ${low.toFixed(2)})`);
  assert.ok(heliAt(DURATION - 0.5).pos[2] < heliAt(0).pos[2], 'il doit avancer vers −z');
  assert.ok(heliAt(DISSYM).flapAmp > heliAt(0).flapAmp * 5, 'le battement doit être visible en vol translaté');
});

test('pales : trois azimuts à 120°, bout à R et 120° d’écart', () => {
  const a0 = bladeAzimuth(0, 0);
  const a1 = bladeAzimuth(1, 0);
  assert.ok(Math.abs(a1 - a0 - (2 * Math.PI) / 3) < 1e-9);
  const tip0 = bladeTip(0, 0, 0);
  assert.ok(Math.abs(Math.hypot(tip0[0], tip0[2] - HELI.hubZ) - HELI.rotorRadius) < 1e-9, 'le bout doit être à R du moyeu');
  assert.ok(Math.abs(tip0[1] - HELI.hubY) < 1e-9, 'à plat, le bout est à la hauteur du moyeu');
  // Le battement lève le bout et le rapproche de l'axe.
  const flapped = bladeTip(0, 0, 0.1);
  assert.ok(flapped[1] > tip0[1], 'une pale qui bat monte');
  assert.ok(Math.hypot(flapped[0], flapped[2] - HELI.hubZ) < HELI.rotorRadius, 'une pale qui bat se raccourcit en projection');
});

test('caméra : une vue finie et utile à chaque événement de l’histoire', () => {
  const events = [0, 2.4, 5.9, SPEED, DISSYM, CYCLIC, 33.1, AUTOROT, 41.0, DURATION - 0.05];
  for (const t of events) {
    const view = viewAt(t);
    for (const value of [view.pos.x, view.pos.y, view.pos.z, view.target.x, view.target.y, view.target.z, view.fov]) {
      assert.ok(Number.isFinite(value), `vue non finie à t = ${t}`);
    }
    const distance = view.pos.distanceTo(view.target);
    assert.ok(distance > 1 && distance < 600, `cadrage incohérent à t = ${t} (${distance.toFixed(1)} m)`);
    assert.ok(view.fov > 20 && view.fov < 70, `fov incohérent à t = ${t}`);
  }
});

test('masse et durée : la fiche de l’épisode reste cohérente', () => {
  assert.equal(MASS_T, 2.25);
  assert.equal(HELI.rotorRadius, ROTOR_RADIUS);
  assert.equal(DURATION, 45);
});
