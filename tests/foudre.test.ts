import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ATTACH, BOOM, DURATION, EXIT, FIX, PATH, SHOTS, STRIKE, blast, currentHead, flashAt, hookStrike, slowStrike, viewAt, wingStrike,
} from '../src/videos/foudre-avion/Scene3D';
import narration from '../src/videos/foudre-avion/narration.json';

test('foudre : le courant va du nez à la queue, une seule fois par frappe', () => {
  assert.equal(hookStrike(STRIKE - 0.01), 0);
  assert.equal(hookStrike(STRIKE + 0.1), 1);
  assert.equal(hookStrike(4), 0);
  assert.equal(currentHead(STRIKE + 0.1), 1);
  assert.equal(currentHead(ATTACH - 0.01), 0);
  let prev = 0;
  for (let t = ATTACH; t <= EXIT + 0.5; t += 0.05) {
    const h = currentHead(t);
    assert.ok(h >= prev - 1e-9 && h <= 1, `t=${t}`);
    prev = h;
  }
  assert.ok(currentHead(PATH) < 0.2);
  assert.equal(currentHead(EXIT), 1);
  assert.ok(slowStrike(ATTACH + 1) === 1 && slowStrike(BOOM) === 0);
});

test('foudre : l’éclair de 1963 et son souffle restent entre BOOM et FIX', () => {
  assert.equal(wingStrike(BOOM - 1), 0);
  assert.equal(wingStrike(BOOM), 1);
  assert.equal(blast(BOOM - 0.01), 0);
  assert.equal(blast(BOOM), 1);
  assert.equal(blast(FIX), 0);
  assert.equal(wingStrike(FIX), 0);
  for (let f = 0; f < DURATION * 30; f++) {
    const k = flashAt(f / 30);
    assert.ok(k >= 0 && k <= 0.5, `frame ${f}`);
  }
});

test('caméra et narration de la foudre', () => {
  const starts = SHOTS.map((s) => s.from);
  [...starts, DURATION].forEach((s, i, all) => i && assert.ok(s - all[i - 1] <= 8 && s > all[i - 1]));
  for (let f = 0; f < DURATION * 30; f += 5) {
    const v = viewAt(f / 30);
    assert.ok([v.pos.x, v.pos.y, v.pos.z, v.target.x, v.fov].every(Number.isFinite) && v.pos.y > 0.5, `frame ${f}`);
  }
  assert.ok(narration.duration >= 45);
  let prev = 0;
  for (const b of narration.beats) {
    assert.ok(b.slot[0] >= prev && b.slot[1] <= narration.duration, b.id);
    prev = b.slot[1];
  }
});

test('foudre : ni hasard, ni horloge, ni useFrame', () => {
  const banned = /Math\.random\(|Date\.now\(|performance\.now\(|useFrame\(|requestAnimationFrame\(/;
  for (const f of ['src/videos/foudre-avion/Scene3D.tsx', 'src/videos/foudre-avion/TextOverlay.tsx', 'src/videos/foudre-avion/FoudreAvion.tsx',
    'src/assets/holo/StormCloud.tsx']) {
    assert.ok(!banned.test(fs.readFileSync(path.join(f), 'utf8')), f);
  }
});
