import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3, Vector3} from 'three';
import {creerMarc} from '../src/blocs/figurine/personnages';
import {FACES, POSES} from '../src/blocs/figurine/kit';
import {marcStudio, modeles} from '../src/blocs/figurine/studio';

test('Marc conserve sa taille, ses appuis et les prises des accessoires après une course', () => {
  const marc = creerMarc();
  const mesurer = () => {
    marc.root.updateMatrixWorld(true);
    return [marc.mainG, marc.mainD].map((main) => main.getWorldPosition(new Vector3()).toArray());
  };
  const repos = mesurer();
  const boite = new Box3().setFromObject(marc.root, true);
  assert.ok(Math.abs(boite.min.y) < .01);
  assert.ok(boite.max.y > 5.2 && boite.max.y < 5.6);
  marc.poser(POSES.run(1));
  assert.notDeepEqual(mesurer(), repos);
  marc.poser({});
  assert.deepEqual(mesurer(), repos);
});

test('Les expressions sont exclusives et réutilisées, y compris après un retour en arrière', () => {
  const marc = creerMarc();
  const expressions = () => marc.k.head.children.filter((o) => o.name in FACES);
  for (const face of Object.keys(FACES)) {
    marc.poser({face});
    assert.deepEqual(expressions().filter((o) => o.visible).map((o) => o.name), [face]);
  }
  marc.poser({face: 'smile'});
  assert.equal(expressions().length, Object.keys(FACES).length);
});

test('Le ballon reste indépendant des autres poses de Marc', () => {
  for (const nom of modeles) {
    const {root} = marcStudio(nom);
    assert.equal(Boolean(root.getObjectByName('Ballon')), nom === 'Marc-basket');
  }
});
