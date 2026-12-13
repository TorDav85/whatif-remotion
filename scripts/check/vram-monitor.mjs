#!/usr/bin/env node
/**
 * Monitoring VRAM en temps réel pendant le rendu
 * Alerte si > 90% d'usage VRAM et tue le processus pour éviter le crash
 */

import { execSync } from 'child_process';
import { spawn } from 'child_process';

const VRAM_THRESHOLD = 90; // % d'alerte
const CHECK_INTERVAL = 2000; // ms

function getVRAMUsage() {
  try {
    const output = execSync('nvidia-smi --query-gpu=memory.used,memory.total --format=csv,nounits,noheader').toString();
    const [used, total] = output.trim().split(', ').map(Number);
    return {
      used,
      total,
      percent: (used / total) * 100,
    };
  } catch (error) {
    // macOS ou pas de NVIDIA
    return null;
  }
}

function monitorVRAM() {
  const vram = getVRAMUsage();
  
  if (!vram) {
    console.log('⚠️  Monitoring VRAM indisponible (NVIDIA requis)');
    return;
  }
  
  const status = vram.percent >= VRAM_THRESHOLD ? '🔴 CRITIQUE' : vram.percent >= 70 ? '🟡 Attention' : '🟢 OK';
  
  console.log(`💾 VRAM: ${vram.used}/${vram.total} MB (${vram.percent.toFixed(1)}%) ${status}`);
  
  if (vram.percent >= VRAM_THRESHOLD) {
    console.error('\n❌ VRAM CRITIQUE (>90%) - Arrêt d\'urgence pour éviter le crash');
    console.error('💡 Solutions:');
    console.error('   - Réduire la concurrence: --concurrency=1');
    console.error('   - Désactiver les ombres');
    console.error('   - Utiliser le rendu incrémental: npm run render:incremental');
    process.exit(1);
  }
}

// Monitoring continu
setInterval(monitorVRAM, CHECK_INTERVAL);

// Check initial
monitorVRAM();

// Lancer la commande passée en arguments
if (process.argv.length > 2) {
  const command = process.argv.slice(2).join(' ');
  console.log(`🎬 Exécution: ${command}\n`);
  
  const child = spawn(command, { shell: true, stdio: 'inherit' });
  
  child.on('close', (code) => {
    console.log('\n✅ Rendu terminé');
    process.exit(code);
  });
  
  child.on('error', (error) => {
    console.error('❌ Erreur:', error.message);
    process.exit(1);
  });
}
