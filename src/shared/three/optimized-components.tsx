/**
 * Composants vidéo optimisés pour 1660 Ti
 * Templates réutilisables avec LOD, matériaux optimisés et éclairage efficient
 */

import { useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { createOptimizedRenderer, OptimizedMaterials, createOptimizedLighting, createLODMesh } from './optimized-renderer';
import { shotAt, type Shot } from './shots';

/**
 * Canvas Three.js optimisé pour Remotion
 * Gère automatiquement le rendu frame-by-frame
 */
export function OptimizedThreeCanvas({
  durationInFrames,
  fps = 30,
  width = 1080,
  height = 1920,
  children,
}: {
  durationInFrames: number;
  fps?: number;
  width?: number;
  height?: number;
  children: (props: {
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    time: number;
    frame: number;
  }) => void;
}) {
  const frame = useCurrentFrame();
  const { fps: configFps } = useVideoConfig();
  const time = frame / configFps;
  
  // Initialisation unique
  const { scene, camera, renderer } = React.useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    
    const renderer = createOptimizedRenderer(canvas);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 1000);
    
    return { scene, camera, renderer };
  }, [width, height]);
  
  // Rendu à chaque frame
  React.useEffect(() => {
    // Nettoyer la scène
    while(scene.children.length > 0) { 
      scene.remove(scene.children[0]); 
    }
    
    // Appel au children pour peupler la scène
    children({ renderer, scene, camera, time, frame });
    
    // Rendu
    renderer.render(scene, camera);
  }, [frame, time, scene, camera, renderer, children]);
  
  return null; // Rendu géré en offscreen par Remotion
}

/**
 * Personnage optimisé avec LOD
 * Réduit automatiquement les polygones à distance
 */
export function OptimizedCharacter({
  position = [0, 0, 0],
  distanceFromCamera = 10,
  highPolyMesh,
  lowPolyMesh,
}: {
  position?: [number, number, number];
  distanceFromCamera?: number;
  highPolyMesh: THREE.Mesh;
  lowPolyMesh: THREE.Mesh;
}) {
  const lod = createLODMesh(highPolyMesh, lowPolyMesh, distanceFromCamera);
  lod.position.set(...position);
  
  return <primitive object={lod} />;
}

/**
 * Scène de base optimisée avec éclairage studio
 */
export function OptimizedStudioScene({
  children,
  backgroundColor = 0x1a1a2e,
}: {
  children: React.ReactNode;
  backgroundColor?: number;
}) {
  return (
    <>
      {/* Fond */}
      <color attach="background" args={[backgroundColor]} />
      
      {/* Éclairage optimisé */}
      <primitive object={createOptimizedLighting()} />
      
      {/* Enfants */}
      {children}
    </>
  );
}

/**
 * Caméra réaliste avec mouvements fluides
 */
export function OptimizedCamera({
  shots,
  duration,
}: {
  shots: Shot[];
  duration: number;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = frame / fps;
  
  const cameraProps = shotAt(shots, time, duration);
  
  return (
    <perspectiveCamera
      {...cameraProps}
      position={cameraProps.pos}
      lookAt={cameraProps.target}
    />
  );
}

/**
 * Texte optimisé pour mobile (zone sûre TikTok/YouTube)
 */
export function SafeText({
  text,
  position = [0, 0, 0],
  size = 1,
  color = 0xffffff,
  align = 'center',
}: {
  text: string;
  position?: [number, number, number];
  size?: number;
  color?: number;
  align?: 'left' | 'center' | 'right';
}) {
  // Zone sûre: 25%-75% horizontal, 15%-85% vertical
  return (
    <Text
      position={position}
      fontSize={size}
      color={color}
      anchorX={align === 'left' ? 'left' : align === 'right' ? 'right' : 'center'}
      anchorY="middle"
    >
      {text}
      <meshBasicMaterial toneMapped={false} />
    </Text>
  );
}
