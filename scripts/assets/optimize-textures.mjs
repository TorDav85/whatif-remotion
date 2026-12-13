#!/usr/bin/env node
/**
 * Optimisation des textures pour GTX 1660 Ti
 * Compresse et redimensionne les textures pour réduire l'usage VRAM
 */

import { execSync } from 'child_process';
import { promises as fs } from 'fs';
import { glob } from 'glob';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '../..');

async function optimizeTextures() {
  console.log('🔍 Recherche des textures...');
  
  const patterns = [
    'src/assets/**/*.png',
    'src/assets/**/*.jpg',
    'public/**/*.png',
    'public/**/*.jpg',
  ];
  
  let totalFiles = 0;
  let savedBytes = 0;
  
  for (const pattern of patterns) {
    const files = await glob(pattern, { cwd: ROOT, ignore: '**/node_modules/**' });
    
    for (const file of files) {
      totalFiles++;
      const inputPath = path.join(ROOT, file);
      const outputPath = path.join(ROOT, 'public/optimized', file.replace(/^src\//, '').replace(/^public\//, ''));
      
      await fs.mkdir(path.dirname(outputPath), { recursive: true });
      
      try {
        // Optimisation avec sharp (si installé)
        await execSync(`npx sharp "${inputPath}" --resize 1024x1024 --quality 75 --output "${outputPath}"`, {
          stdio: 'pipe',
        });
        
        const statsIn = await fs.stat(inputPath);
        const statsOut = await fs.stat(outputPath);
        savedBytes += statsIn.size - statsOut.size;
        
        console.log(`✅ ${file} → ${(statsOut.size / 1024).toFixed(1)} KB`);
      } catch (error) {
        // Fallback: copier sans optimisation
        await fs.copyFile(inputPath, outputPath);
        console.log(`⚠️  ${file} → copié (sharp non disponible)`);
      }
    }
  }
  
  console.log(`\n📊 Résumé:`);
  console.log(`   Textures traitées : ${totalFiles}`);
  console.log(`   Espace économisé : ${(savedBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`   Sortie : public/optimized/`);
}

// Installation de sharp si nécessaire
async function ensureSharp() {
  try {
    await execSync('npx sharp --version', { stdio: 'pipe' });
  } catch (error) {
    console.log('📦 Installation de sharp...');
    execSync('npm install -D sharp', { stdio: 'inherit', cwd: ROOT });
  }
}

// Main
(async () => {
  try {
    await ensureSharp();
    await optimizeTextures();
    console.log('\n✅ Optimisation terminée!');
    console.log('💡 Conseil: utilise "npm run render:fast" pour un rendu rapide');
  } catch (error) {
    console.error('❌ Erreur:', error.message);
    process.exit(1);
  }
})();
