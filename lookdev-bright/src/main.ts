// Bright-look render test, milestone 1: tank, jelly, Minis and light.
import * as THREE from 'three/webgpu';
import { builtinAOContext, float, mix, mrt, normalView, output, pass, screenUV, uniform, vec4 } from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CAMERA_FOV, CAMERA_TARGET_Y, COLS, SEVENTH, VIEW_HEIGHT } from './config';
import { buildBoard } from './board';
import { jellyUniforms } from './jelly';
import { buildRoomShell, buildTank, tankColorMix } from './tank';

const canvasHost = document.getElementById('view')!;
const renderer = new THREE.WebGPURenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
canvasHost.appendChild(renderer.domElement);
await renderer.init();

const scene = new THREE.Scene();
scene.background = new THREE.Color('#cfe0ea');

// Camera: straight on, narrow lens; the tank keeps about 75% of the height.
const dist = VIEW_HEIGHT / 2 / Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 16 / 9, 10, 200);
camera.position.set(COLS / 2, CAMERA_TARGET_Y, dist);
camera.lookAt(COLS / 2, CAMERA_TARGET_Y, 0);

// Light: soft environment fill, a warm sun from the upper left (through the future window),
// and the tank's own cool inner light.
const env = new THREE.PMREMGenerator(renderer);
scene.environment = env.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
const hemi = new THREE.HemisphereLight('#eaf4ff', '#e9dccb', 0.45);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1d6', 2.4);
sun.position.set(-14, 20, 22);
sun.target.position.set(COLS / 2, 6, 0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 6;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 14, bottom: -14, near: 5, far: 70 });
scene.add(sun, sun.target);
const tankLight = new THREE.PointLight('#dcfbff', 9, 16, 1.6);
tankLight.position.set(COLS / 2, 12.5, 2.2);
scene.add(tankLight);

scene.add(buildRoomShell());
const tank = buildTank();
scene.add(tank.group);
const board = buildBoard();
scene.add(board.group);

// Post: one scene pass with normals for ambient occlusion, plus a gentle bloom for the signals.
const pipeline = new THREE.RenderPipeline(renderer);
const scenePass = pass(scene, camera);
scenePass.setMRT(mrt({ output, normal: normalView }));
const sceneColor = scenePass.getTextureNode('output');
const aoPass = ao(scenePass.getTextureNode('depth'), scenePass.getTextureNode('normal'), camera);
aoPass.resolutionScale = 1;
aoPass.radius.value = 0.6;
const aoStrength = uniform(1);
const aoTerm = mix(float(1), aoPass.getTextureNode().sample(screenUV).r, aoStrength);
const shaded = vec4(sceneColor.rgb.mul(aoTerm), sceneColor.a);
const bloomOn = uniform(1);
const glow = bloom(shaded, 0.3, 0.3, 1.4);
pipeline.outputNode = shaded.add(glow.mul(bloomOn));
void builtinAOContext; // kept for when the AO moves into lighting (needs a separate pre-pass)

function resize() {
  const w = canvasHost.clientWidth, h = Math.round((w * 9) / 16);
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// Page controls.
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
$<HTMLInputElement>('tank').addEventListener('input', (e) => { tankColorMix.value = +(e.target as HTMLInputElement).value / 100; });
$<HTMLInputElement>('cells').addEventListener('input', (e) => { jellyUniforms.cellLight.value = +(e.target as HTMLInputElement).value / 100; });
$<HTMLInputElement>('bloom').addEventListener('change', (e) => { bloomOn.value = (e.target as HTMLInputElement).checked ? 1 : 0; });
$<HTMLInputElement>('ao').addEventListener('change', (e) => { aoStrength.value = (e.target as HTMLInputElement).checked ? 1 : 0; });
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-seventh]')) {
  b.addEventListener('click', () => {
    board.setSeventh(SEVENTH[b.dataset.seventh as keyof typeof SEVENTH]);
    document.querySelectorAll('[data-seventh]').forEach((o) => o.classList.toggle('on', o === b));
  });
}

// Loop with fps and draw call readout.
const timer = new THREE.Timer();
timer.connect(document);
let frames = 0, acc = 0;
const stats = $('stats');
stats.dataset.backend = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
renderer.setAnimationLoop((now) => {
  timer.update(now);
  const dt = timer.getDelta(), t = timer.getElapsed();
  for (const f of tank.fans) f.rotation.z -= dt * 5;
  for (const m of board.minis) m.update(t);
  pipeline.render();
  frames++; acc += dt;
  if (acc >= 0.5) {
    stats.textContent = `${stats.dataset.backend} · ${Math.round(frames / acc)} fps · ${renderer.info.render.drawCalls} draw calls`;
    frames = 0; acc = 0;
  }
});
