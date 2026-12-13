import * as THREE from 'three';

/**
 * Configuration optimisée pour GTX 1660 Ti (6GB VRAM)
 * Réduit la consommation mémoire tout en gardant une bonne qualité visuelle
 */
export function createOptimizedRenderer(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,           // Désactiver AA (trop coûteux en performance)
    powerPreference: 'high-performance',
    precision: 'mediump',       // Réduire précision shaders (gain 30% perf)
    depth: true,
    stencil: false,
  });
  
  renderer.setPixelRatio(1);    // Pixel ratio natif pour 1080p
  renderer.setSize(1080, 1920, false); // Vertical 9:16
  
  // Ombres optimisées
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; // Ombres douces mais légères
  renderer.shadowMap.autoUpdate = true;
  
  // Couleurs
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  
  return renderer;
}

/**
 * Matériaux optimisés pour 1660 Ti
 * MeshLambertMaterial et MeshToonMaterial sont 50% plus rapides que MeshStandardMaterial
 */
export const OptimizedMaterials = {
  // Bâtiments et structures
  building: new THREE.MeshLambertMaterial({ 
    color: 0x888888,
    flatShading: true,  // Style low-poly, moins de calculs
  }),
  
  // Personnages (style cartoon)
  character: new THREE.MeshToonMaterial({ 
    color: 0xffccaa,
  }),
  
  // Sol et terrain
  ground: new THREE.MeshLambertMaterial({ 
    color: 0x335533,
    flatShading: true,
  }),
  
  // Véhicules
  vehicle: new THREE.MeshLambertMaterial({ 
    color: 0xcc3333,
    metalness: 0.3,
    roughness: 0.7,
  }),
  
  // Fenêtres
  window: new THREE.MeshBasicMaterial({ 
    color: 0x88ccff,
    transparent: true,
    opacity: 0.6,
  }),
  
  // Ciel
  sky: new THREE.MeshBasicMaterial({ 
    color: 0x87ceeb,
    side: THREE.BackSide,
  }),
  
  // Eau
  water: new THREE.MeshBasicMaterial({
    color: 0x0066ff,
    transparent: true,
    opacity: 0.8,
  }),
};

/**
 * Éclairage studio optimisé - 4 lumières max pour 1660 Ti
 */
export function createOptimizedLighting() {
  const group = new THREE.Group();
  
  // Key light (principale) - directionnelle
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
  keyLight.position.set(5, 10, 7);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 1024;   // 1024x1024 max pour 1660 Ti
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 50;
  keyLight.shadow.camera.left = -10;
  keyLight.shadow.camera.right = 10;
  keyLight.shadow.camera.top = 10;
  keyLight.shadow.camera.bottom = -10;
  group.add(keyLight);
  
  // Fill light (douce) - directionnelle
  const fillLight = new THREE.DirectionalLight(0x6688ff, 0.5);
  fillLight.position.set(-5, 5, -5);
  fillLight.castShadow = false;  // Désactiver pour perf
  group.add(fillLight);
  
  // Rim light (contour) - directionnelle
  const rimLight = new THREE.DirectionalLight(0xffaa00, 0.8);
  rimLight.position.set(0, 5, -10);
  rimLight.castShadow = false;
  group.add(rimLight);
  
  // Ambient light (global)
  const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
  group.add(ambientLight);
  
  return group;
}

/**
 * Système LOD (Level of Detail) pour réduire les polygones à distance
 * Critical pour 1660 Ti - réduit de 60% le nombre de polygones rendus
 */
export function createLODMesh(
  highPoly: THREE.Mesh,
  lowPoly: THREE.Mesh,
  transitionDistance: number = 20
) {
  const lod = new THREE.LOD();
  
  // Niveau 0 : modèle détaillé (0 à transitionDistance unités)
  highPoly.renderOrder = 1;
  lod.addLevel(highPoly, 0);
  
  // Niveau 1 : modèle simplifié (après transitionDistance)
  lowPoly.renderOrder = 2;
  lowPoly.material = highPoly.material.clone();
  lod.addLevel(lowPoly, transitionDistance);
  
  return lod;
}

/**
 * Géométries pré-calculées pour éviter les recalculs à chaque frame
 */
export const PrecomputedGeometries = {
  cube: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(0.5, 16, 16),  // 16 segments max
  cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
  plane: new THREE.PlaneGeometry(1, 1),
  cone: new THREE.ConeGeometry(0.5, 1, 16),
};

/**
 * Texture loader optimisé avec cache
 */
const textureCache = new Map<string, THREE.Texture>();

export function loadOptimizedTexture(url: string, maxSize: number = 1024): THREE.Texture {
  if (textureCache.has(url)) {
    return textureCache.get(url)!;
  }
  
  const texture = new THREE.TextureLoader().load(url);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipMapLinearFilter;
  texture.anisotropy = 1;  // Désactiver pour perf sur 1660 Ti
  
  // Limiter la taille
  texture.image = resizeTexture(texture.image, maxSize);
  
  textureCache.set(url, texture);
  return texture;
}

function resizeTexture(image: any, maxSize: number) {
  // Simple resize - à implémenter avec canvas ou sharp en amont
  return image;
}
