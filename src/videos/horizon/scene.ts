import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {makeLeaf} from './leaf';
import {optics} from './optics';
import {elapsed, fall, smooth} from './math';

export async function makeScene(canvas: HTMLCanvasElement, assets: string[]) {
  const loader = new GLTFLoader();
  const [park, earth] = (await Promise.all(assets.map((url) => loader.loadAsync(url)))).map((g) => g.scene);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(58, 9 / 16, 0.025, 240);
  scene.add(park, earth, camera);
  const hemi = new T.HemisphereLight(0xfff5ec, 0xb5b7de, 1.8);
  const sun = new T.DirectionalLight(0xffe6bc, 2.7);
  sun.position.set(32, 23, -12);
  sun.target.position.set(0, 0, 20);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left: -36, right: 36, top: 25, bottom: -25, near: 0.1, far: 120});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00015;
  sun.shadow.normalBias = 0.018;
  const key = new T.DirectionalLight(0xfff4e3, 3.8);
  key.position.set(4, 3, 2);
  scene.add(hemi, sun, sun.target, key);
  const fog = new T.FogExp2(0xffd6b1, 0.0076);
  for (const g of [park, earth])
    g.traverse((m) => {
      if (!(m instanceof T.Mesh)) return;
      m.castShadow = m.receiveShadow = g === park;
      const prev = m.material;
      m.material = new T.MeshLambertMaterial({color: prev.color, vertexColors: prev.vertexColors, side: prev.side});
      prev.dispose();
    });
  const leaf = makeLeaf();
  camera.add(leaf.group);
  // One-metre ticks along the path, with a longer mark every five metres.
  const marks = new T.Group();
  const ink = new T.MeshBasicMaterial({color: 0xfff9d5, transparent: true, depthWrite: false});
  const strip = new T.BoxGeometry(1, 0.008, 1);
  for (let i = 1; i < 50; i++) {
    for (const side of [-1, 1]) {
      const mark = new T.Mesh(strip, ink);
      mark.scale.set(i % 5 === 0 ? 0.8 : 0.22, 1, i % 5 === 0 ? 0.105 : 0.052);
      mark.position.set(side * (1.46 - mark.scale.x / 2), 0.08, i);
      marks.add(mark);
    }
  }
  park.add(marks);
  const pollen = new T.InstancedMesh(new T.OctahedronGeometry(0.009), new T.MeshBasicMaterial({color: 0xffd686}), 480);
  const particle = new T.Object3D();
  let seed = 501;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const motes = Array.from({length: pollen.count}, () => [rand() * 7 - 3.5, rand() * 4, rand() * 55, rand() * 6.28]);
  pollen.frustumCulled = false;
  park.add(pollen);
  const renderer = new T.WebGLRenderer({canvas, preserveDrawingBuffer: true, alpha: false});
  renderer.setSize(canvas.width, canvas.height, false);
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const buffer = new T.WebGLRenderTarget(canvas.width, canvas.height, {samples: 2});
  const uniforms = {
    plate: {value: buffer.texture},
    time: {value: 0},
    space: {value: 0},
    radius: {value: 0},
    pivot: {value: new T.Vector2(0.5, 0.53)},
    flare: {value: 0},
    speed: {value: 0},
  };
  const pass = new T.Scene(),
    screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  pass.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms,
        fragmentShader: optics,
        vertexShader: 'varying vec2 uv0; void main(){uv0=uv; gl_Position=vec4(position.xy,0.,1.);}',
      }),
    ),
  );
  let shadows = false;
  const cloud = earth.getObjectByName('Clouds')!;
  function render(t: number) {
    const space = t >= 8.4 && t < 12.85;
    const final = t >= 33.05;
    park.visible = !space && !final;
    earth.visible = space;
    sun.visible = park.visible;
    key.visible = space;
    hemi.intensity = space ? 0.66 : 1.75;
    scene.fog = space ? null : fog;
    if (park.visible && !shadows) {
      renderer.shadowMap.needsUpdate = true;
      shadows = true;
    }
    uniforms.space.value = space || final ? 1 : 0;
    uniforms.time.value = t;
    uniforms.flare.value = 0.8 * Math.exp(-14 * Math.abs(t - 8.4)) + 0.66 * Math.exp(-10 * Math.abs(t - 12.85));
    uniforms.speed.value = smooth(30, 33, t) * (final ? 0 : 1);
    const pivot = uniforms.pivot.value;
    let radius = 0;
    if (space) {
      const collapse = smooth(11.04, 12.34, t);
      camera.position.set(0, 0, 4.1);
      camera.lookAt(0, 0, 0);
      earth.position.set(0, 0.097, 0);
      earth.scale.setScalar(1 - collapse * 0.982);
      earth.rotation.y = (t - 9.85) * 0.31;
      if (cloud) cloud.rotation.y = (t - 9.85) * 0.05;
      pivot.set(0.5, 0.521);
      radius = 0.065 * smooth(12.1, 12.53, t);
    } else if (!final) {
      const infall = t >= 12.85;
      const zoom = smooth(2.4, 5.6, t);
      const distance = infall ? fall.at(elapsed(t)).r : 7.8 - 4.9 * zoom;
      const drift = infall ? 1 - smooth(13, 17.5, t) : 0;
      const pan = infall ? 0.28 * Math.sin((t - 13) * 0.45) - drift * 0.85 : 0.78 * Math.cos(t * 0.56);
      camera.position.set(pan, 1.56 + 0.105 * Math.cos(t * 0.65) + 1.55 * drift, distance);
      camera.lookAt(0, 1.6 - 0.023 * distance, 0);
      camera.rotateZ(infall ? -0.12 * smooth(26, 33, t) : 0.018 * Math.sin(t));
      camera.updateMatrixWorld();
      const p = new T.Vector3(0, 1.6, 0).project(camera);
      pivot.set(0.5 + p.x / 2, 0.5 + p.y / 2);
      radius = infall ? 0.017 + 1.01 / (distance + 0.75) + 0.94 * smooth(32.4, 33.05, t) : 0.125 + 0.158 * zoom + 0.008 * Math.sin(t * 2.7);
      marks.visible = infall && t < 21;
      ink.opacity = 0.91 * smooth(13, 13.55, t) * (1 - smooth(19.6, 21, t));
      marks.children.forEach((m, i) => {
        m.visible = 50 - i / 2 < (t - 13) * 24;
      });
      motes.forEach(([x, y, z, phi], i) => {
        const k = infall ? Math.max(0, 1 - ((50 - distance) * 1.18) / (z + 0.1)) : 1;
        particle.position.set((x + 0.22 * Math.sin(phi + t)) * k, 1.6 + (y - 1.6 + 0.1 * Math.cos(phi + t)) * k, z * k);
        particle.scale.setScalar((0.35 + 0.65 * Math.sin(phi + t) ** 2) * k);
        particle.scale.z *= 1 + 10 * smooth(28, 33, t);
        particle.updateMatrix();
        pollen.setMatrixAt(i, particle.matrix);
      });
      pollen.instanceMatrix.needsUpdate = true;
    }
    leaf.update(t);
    uniforms.radius.value = radius;
    renderer.setRenderTarget(buffer);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(pass, screen);
  }
  function dispose() {
    for (const root of [scene, pass])
      root.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.geometry.dispose();
          m.material.dispose();
        }
      });
    pollen.dispose();
    sun.shadow.dispose();
    buffer.dispose();
    renderer.dispose();
  }
  return {render, dispose};
}
