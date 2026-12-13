#!/usr/bin/env node
/**
 * Rendu incrémental par couches pour éviter OOM sur 1660 Ti
 * Rend chaque élément séparément puis composite avec FFmpeg
 */

import { execSync } from 'child_process';
import { mkdirSync, existsSync } from 'fs';
import path from 'path';

const COMPOSITION = process.argv[2] || 'MarcDeuxLunes';
const OUTPUT_DIR = `out/layers/${COMPOSITION.toLowerCase()}`;
const FINAL_OUTPUT = `out/${COMPOSITION.toLowerCase()}/final.mp4`;

// Créer les dossiers
mkdirSync(OUTPUT_DIR, { recursive: true });
mkdirSync(path.dirname(FINAL_OUTPUT), { recursive: true });

console.log(`🎬 Rendu incrémental: ${COMPOSITION}`);
console.log(`📁 Sortie: ${OUTPUT_DIR}/\n`);

const layers = [
  {
    name: 'background',
    comp: `${COMPOSITION}Background`,
    output: `${OUTPUT_DIR}/01-background.mp4`,
    concurrency: 1,
  },
  {
    name: 'environment',
    comp: `${COMPOSITION}Environment`,
    output: `${OUTPUT_DIR}/02-environment.mp4`,
    concurrency: 1,
  },
  {
    name: 'characters',
    comp: `${COMPOSITION}Characters`,
    output: `${OUTPUT_DIR}/03-characters.mp4`,
    concurrency: 1,
  },
  {
    name: 'ui',
    comp: `${COMPOSITION}UI`,
    output: `${OUTPUT_DIR}/04-ui.mp4`,
    concurrency: 1,
  },
];

// Rendu de chaque couche
for (const layer of layers) {
  console.log(`📹 Rendu couche: ${layer.name}...`);
  
  try {
    const cmd = `npx remotion render ${layer.comp} ${layer.output} --codec=h264 --concurrency=${layer.concurrency} --log-level=warning`;
    execSync(cmd, { stdio: 'inherit', timeout: 300000 });
    console.log(`✅ ${layer.name} terminé\n`);
  } catch (error) {
    console.log(`⚠️  ${layer.name} échoué (optionnel, continuation...)\n`);
  }
}

// Composite FFmpeg
console.log('🎨 Composite final avec FFmpeg...');

const layerFiles = layers
  .filter(l => existsSync(l.output))
  .map((l, i) => `-i ${l.output}`)
  .join(' ');

const filterComplex = layers
  .filter(l => existsSync(l.output))
  .map((_, i) => `[${i}:v]`)
  .join('') + `overlay=0:0`;

try {
  const ffmpegCmd = `ffmpeg -y ${layerFiles} -filter_complex "${filterComplex}" -c:v libx264 -preset slow -crf 18 -c:a aac -b:a 192k ${FINAL_OUTPUT}`;
  execSync(ffmpegCmd, { stdio: 'inherit' });
  console.log(`\n✅ Composite terminé: ${FINAL_OUTPUT}`);
} catch (error) {
  console.log('❌ Composite échoué. Vérifie que FFmpeg est installé.');
  console.log('   macOS: brew install ffmpeg');
  console.log('   Windows: choco install ffmpeg');
}

console.log('\n📊 Couches générées:');
layers.forEach(layer => {
  const status = existsSync(layer.output) ? '✅' : '❌';
  console.log(`   ${status} ${layer.output}`);
});
