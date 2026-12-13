#!/usr/bin/env node
/**
 * Benchmark GPU pour GTX 1660 Ti
 * Teste les performances de rendu et recommande des settings optimaux
 */

import { execSync } from 'child_process';
import { writeFileSync } from 'fs';
import path from 'path';

function getGPUInfo() {
  try {
    const output = execSync('nvidia-smi --query-gpu=name,memory.total,memory.free,driver_version --format=csv,nounits').toString();
    const lines = output.trim().split('\n');
    const data = lines[1].split(', ');
    
    return {
      name: data[0],
      vramTotal: parseInt(data[1]),
      vramFree: parseInt(data[2]),
      driver: data[3],
    };
  } catch (error) {
    return {
      name: 'Unknown',
      vramTotal: 6144,  // Default 1660 Ti
      vramFree: 6144,
      driver: 'Unknown',
    };
  }
}

function runBenchmark() {
  console.log('🎬 Benchmark GPU pour optimisation Remotion...\n');
  
  const gpu = getGPUInfo();
  console.log(`GPU: ${gpu.name}`);
  console.log(`VRAM: ${gpu.vramTotal} MB (libre: ${gpu.vramFree} MB)`);
  console.log(`Driver: ${gpu.driver}\n`);
  
  const results = {
    gpu: gpu.name,
    vramTotal: gpu.vramTotal,
    vramFree: gpu.vramFree,
    timestamp: new Date().toISOString(),
    recommendations: {},
  };
  
  // Recommandations basées sur VRAM
  if (gpu.vramTotal <= 6144) {
    console.log('💡 Configuration détectée: GTX 1660 Ti (6GB)');
    results.recommendations = {
      concurrency: 2,
      maxTextureSize: 1024,
      enableShadows: true,
      shadowMapSize: 1024,
      antialias: false,
      lodEnabled: true,
      lodDistance: 20,
      maxPolygons: 100000,
      postProcessing: false,
      toneMapping: 'ACESFilmic',
      pixelRatio: 1.0,
    };
  } else if (gpu.vramTotal <= 8192) {
    console.log('💡 Configuration détectée: 8GB VRAM');
    results.recommendations = {
      concurrency: 3,
      maxTextureSize: 2048,
      enableShadows: true,
      shadowMapSize: 2048,
      antialias: true,
      lodEnabled: true,
      lodDistance: 30,
      maxPolygons: 200000,
      postProcessing: true,
      toneMapping: 'ACESFilmic',
      pixelRatio: 1.0,
    };
  } else {
    console.log('💡 Configuration détectée: Haut de gamme (>8GB)');
    results.recommendations = {
      concurrency: 4,
      maxTextureSize: 4096,
      enableShadows: true,
      shadowMapSize: 4096,
      antialias: true,
      lodEnabled: false,
      lodDistance: 50,
      maxPolygons: 500000,
      postProcessing: true,
      toneMapping: 'ACESFilmic',
      pixelRatio: 1.5,
    };
  }
  
  console.log('\n📋 Recommandations:');
  console.log(`   Concurrency: ${results.recommendations.concurrency}`);
  console.log(`   Texture max: ${results.recommendations.maxTextureSize}px`);
  console.log(`   Ombres: ${results.recommendations.enableShadows ? 'Oui' : 'Non'} (${results.recommendations.shadowMapSize}px)`);
  console.log(`   Antialias: ${results.recommendations.antialias ? 'Oui' : 'Non'}`);
  console.log(`   LOD: ${results.recommendations.lodEnabled ? 'Oui' : 'Non'} (${results.recommendations.lodDistance}u)`);
  console.log(`   Polygones max: ${results.recommendations.maxPolygons.toLocaleString()}`);
  console.log(`   Post-processing: ${results.recommendations.postProcessing ? 'Oui' : 'Non'}`);
  
  // Sauvegarde des résultats
  const outputPath = path.join(process.cwd(), 'out/benchmark-results.json');
  writeFileSync(outputPath, JSON.stringify(results, null, 2));
  console.log(`\n📄 Résultats sauvegardés: ${outputPath}`);
  
  // Test de rendu rapide
  console.log('\n🎬 Test de rendu (frame 60)...');
  try {
    const start = Date.now();
    execSync('npx remotion still Assets out/benchmark-test.png --frame=60', {
      stdio: 'pipe',
      timeout: 60000,
    });
    const duration = Date.now() - start;
    console.log(`✅ Rendu test en ${duration}ms`);
    results.testRenderTime = duration;
  } catch (error) {
    console.log('⚠️  Test de rendu échoué (normal si première exécution)');
  }
  
  return results;
}

// Main
const results = runBenchmark();
console.log('\n✅ Benchmark terminé!');
console.log('\n💡 Pour appliquer ces settings:');
console.log('   npm run render:fast <composition>');
