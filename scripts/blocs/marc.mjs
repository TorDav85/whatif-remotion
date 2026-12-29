// Depuis la racine du dépôt : node scripts/blocs/marc.mjs
// Fige les poses du modèle animé pour le studio Blender et les lecteurs GLB.
import {mkdir, writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
import {Mesh, Vector3} from 'three';

const out = 'out/marc-vinyle';
await mkdir(out, {recursive: true});
await build({
  entryPoints: ['src/blocs/figurine/studio.ts'],
  bundle: true, platform: 'node', format: 'esm', packages: 'external', outfile: out + '/modele.mjs',
});
const {marcStudio, modeles} = await import('../../out/marc-vinyle/modele.mjs');

// GLTFExporter attend le FileReader du navigateur, y compris pour un GLB sans textures.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};

async function exporter(nom) {
  const marc = marcStudio(nom);
  const membres = [];
  marc.root.traverse((o) => {if (o.isSkinnedMesh) membres.push(o);});
  for (const m of membres) {
    const geo = m.geometry.clone(), pos = geo.attributes.position, v = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      m.getVertexPosition(i, v);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    geo.deleteAttribute('skinIndex');
    geo.deleteAttribute('skinWeight');
    const fixe = new Mesh(geo, m.material);
    fixe.name = m.name;
    m.parent.add(fixe);
    for (const objet of [...m.skeleton.bones[1].children]) fixe.attach(objet);
    m.removeFromParent();
  }
  marc.root.updateMatrixWorld(true);
  const glb = await new GLTFExporter().parseAsync(marc.root, {binary: true});
  await writeFile(out + '/' + nom + '.glb', new Uint8Array(glb));
}

for (const nom of modeles) await exporter(nom);
