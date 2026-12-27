import {
  AmbientLight, AnimationMixer, Box3, Color, DirectionalLight, OrthographicCamera,
  Scene, Vector3, WebGLRenderer
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const size = 144;
const scene = new Scene();
scene.background = new Color('#28213d');
const fill = new AmbientLight(0xffffff, 2);
const key = new DirectionalLight(0xffffff, 2);
key.position.set(2, 4, 6);
scene.add(fill, key);
const camera = new OrthographicCamera();
const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(size, size);
document.body.append(renderer.domElement);
const loader = new GLTFLoader();
const facing = new Vector3(0.16, 0.16, 1).normalize();

function frame(model, vrm0) {
  model.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(model, true);
  const center = bounds.getCenter(new Vector3());
  const diameter = bounds.getSize(new Vector3()).length();
  if (!Number.isFinite(diameter) || diameter <= 0) throw new Error('Model has no visible extent');

  const offset = facing.clone();
  // VRM 0.x avatars face -Z. Current VRMs and GLBs face +Z.
  if (vrm0) offset.z = -offset.z;
  camera.position.copy(center).addScaledVector(offset, diameter * 2);
  camera.lookAt(center);
  camera.updateMatrixWorld(true);
  let half = 0;
  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) {
        const corner = new Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse);
        half = Math.max(half, Math.abs(corner.x), Math.abs(corner.y));
      }
    }
  }
  half *= 1.14;
  camera.left = camera.bottom = -half;
  camera.right = camera.top = half;
  camera.near = diameter / 100;
  camera.far = diameter * 5;
  camera.updateProjectionMatrix();
}

function release(model) {
  const resources = new Set();
  const bitmaps = new Set();
  model.traverse((object) => {
    if (!object.isMesh) return;
    resources.add(object.geometry);
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      resources.add(material);
      for (const texture of Object.values(material)) {
        if (!texture?.isTexture) continue;
        resources.add(texture);
        if (texture.image?.close) bitmaps.add(texture.image);
      }
    }
  });
  for (const resource of resources) resource.dispose();
  for (const bitmap of bitmaps) bitmap.close();
}

async function preview(name) {
  const model = await loader.loadAsync('/models/' + name);
  scene.add(model.scene);
  try {
    if (model.animations.length) {
      const animation = model.animations[0];
      const mixer = new AnimationMixer(model.scene);
      mixer.clipAction(animation).play();
      mixer.setTime(Math.min(0.16, animation.duration / 2));
    }
    frame(model.scene, name.startsWith('vrm/') && name.includes('-v0-'));
    renderer.render(scene, camera);
    const blob = await new Promise((accept) => renderer.domElement.toBlob(accept, 'image/webp', 0.9));
    if (!blob) throw new Error('Canvas export failed');
    const saved = await fetch('/previews/' + name, { method: 'PUT', body: blob });
    if (!saved.ok) throw new Error('Preview write failed, HTTP ' + saved.status);
  } finally {
    scene.remove(model.scene);
    release(model.scene);
  }
}

const status = document.querySelector('#status');
const work = await fetch('/work.json').then((response) => response.json());
window.previewProgress = { completed: 0, failures: [], total: work.length };
if (!work.length) status.textContent = 'All model previews already exist.';
for (const name of work) {
  try {
    await preview(name);
  } catch (error) {
    window.previewProgress.failures.push([name, String(error)]);
  }
  window.previewProgress.completed++;
  status.textContent = `Rendered ${window.previewProgress.completed} of ${work.length}. ${window.previewProgress.failures.length} failed.`;
}
renderer.dispose();
