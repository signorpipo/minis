import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { H } from './config';
import { buildRoom } from './room';
import { buildTank, drawScreen, POST_X } from './tank';
import { Board } from './board';
import { buildMinis } from './minis';
import { Intake, Injector, buildTubes, buildMonitor, drawLog, buildLamp, EXIT_Y } from './devices';
import { buildPost } from './post';
import type { GelMode } from './materials';

// ---------- renderer, scene, camera ----------
const app = document.getElementById('app')!;
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(app.clientWidth, app.clientHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.info.autoReset = false;
app.appendChild(renderer.domElement);
document.getElementById('loading')?.remove();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05080b);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.22;

const camera = new THREE.PerspectiveCamera(30, app.clientWidth / app.clientHeight, 0.1, 200);
const GAME_CAM = { pos: new THREE.Vector3(0, 8.6, 52), look: new THREE.Vector3(0, 8.4, 0) };
camera.position.copy(GAME_CAM.pos);
camera.lookAt(GAME_CAM.look);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.target.copy(GAME_CAM.look);
orbit.enabled = false;
camera.lookAt(GAME_CAM.look); // OrbitControls re-aims the camera on creation

// ---------- world ----------
const room = buildRoom();
scene.add(room.group);
const tank = buildTank();
scene.add(tank.group);
const board = new Board();
scene.add(board.group);
const intakes = [new Intake(-1, true), new Intake(1, false)];
for (const i of intakes) scene.add(i.group);
scene.add(buildTubes());
const injector = new Injector();
scene.add(injector.group);
const monitor = buildMonitor();
scene.add(monitor.group);
scene.add(buildLamp());
const minis = buildMinis(board, -(POST_X + 2.0), EXIT_Y);
for (const m of minis) scene.add(m.root);

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0x8fb0d0, 0x0a0c10, 0.35));
const key = new THREE.SpotLight(0xfff0d8, 230, 60, 0.4, 0.8, 1.3);
key.position.set(-4.2, H + 4.2, 1.5 + 2);
key.target.position.set(0.5, 9, 0);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.03;
scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0x9fb8e8, 0.55);
rim.position.set(-20, 10, 4);
scene.add(rim);
const backlight = new THREE.PointLight(0x2f9aa6, 60, 22, 1.4);
backlight.position.set(0, 9, -4.5);
scene.add(backlight);
const eggGlow = new THREE.PointLight(0xffb84d, 9, 9, 1.6);
eggGlow.position.set(-1, 2, 1.2);
scene.add(eggGlow);
const bolt = new THREE.DirectionalLight(0xd8e6ff, 0);
bolt.position.set(-30, 18, -10);
scene.add(bolt);

// ---------- post ----------
const post = buildPost(renderer, scene, camera);

// ---------- controls ----------
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
let storm = 0.35, calm = false, boltT = -9, nextBolt = 3, score = 142;
let gelMode: GelMode = 'fresnel', palette: 7 | 5 = 7;
$('bloop').onclick = () => doInject();
$('melt').onclick = () => board.startMelt();
$('bolt').onclick = () => { boltT = clock.elapsedTime; };
$('door').onclick = () => intakes[1].toggle();
$<HTMLInputElement>('storm').oninput = (e) => { storm = +(e.target as HTMLInputElement).value; };
$<HTMLSelectElement>('gel').onchange = (e) => { gelMode = (e.target as HTMLSelectElement).value as GelMode; board.setGel(gelMode, palette); };
$<HTMLSelectElement>('colors').onchange = (e) => { palette = +(e.target as HTMLSelectElement).value as 7 | 5; board.setGel(gelMode, palette); };
$<HTMLInputElement>('calm').onchange = (e) => { calm = (e.target as HTMLInputElement).checked; board.calm = calm; tank.switchMesh.rotation.x = calm ? 0.4 : -0.4; };
$<HTMLSelectElement>('cam').onchange = (e) => {
  const free = (e.target as HTMLSelectElement).value === 'orbit';
  orbit.enabled = free;
  if (!free) { camera.position.copy(GAME_CAM.pos); orbit.target.copy(GAME_CAM.look); camera.lookAt(GAME_CAM.look); }
};
$('hide').onclick = () => $('panel').classList.toggle('min');

function doInject() {
  injector.onRelease = () => board.injectPiece();
  injector.bloop();
}

function boltLevel(t: number) {
  const d = t - boltT;
  if (d < 0 || d > 1.4) return 0;
  if (d < 0.06) return 1;
  if (d < 0.13) return 0.15;
  if (d < 0.2) return 0.85;
  return 0.85 * Math.exp(-(d - 0.2) * 5);
}

// ---------- resize ----------
function resize() {
  const w = app.clientWidth, h = app.clientHeight;
  renderer.setSize(w, h);
  post.composer.setSize(w, h);
  camera.aspect = w / h;
  // keep the tank's height on narrow screens; wide screens just show more room
  // vertical framing is fixed on the tank; widen only if the tank's width (about 19 units with tubes) would not fit
  const needH = 2 * Math.atan(9.6 / (GAME_CAM.pos.z * camera.aspect)) * 180 / Math.PI;
  camera.fov = Math.max(30, needH);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// ---------- loop ----------
const clock = new THREE.Clock();
let frames = 0, fpsT = 0, fps = 0, autoInject = 2.5, screenT = 0;
const needleRot = (f: number) => {
  const a = ((140 + 260 * f) * Math.PI) / 180; // canvas angle, y down
  return Math.atan2(-Math.cos(a), -Math.sin(a));
};

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;

  board.update(dt, t);
  for (const m of minis) m.update(dt, t, board, calm);
  for (const i of intakes) i.update(dt, t);
  injector.update(dt, t);
  autoInject -= dt;
  if (autoInject < 0) { autoInject = 6; doInject(); }

  // storm grows with speed; calm mode softens lightning
  if (!calm && t > nextBolt) { boltT = t; nextBolt = t + 12 - storm * 8 + Math.random() * 4; }
  const L = boltLevel(t) * (calm ? 0.25 : 1);
  bolt.intensity = L * 6;
  room.skyMat.color.setHex(0x8d9bb5).lerp(new THREE.Color(0xffffff), L * 0.8);
  room.rainTex.offset.y += dt * (0.6 + storm * 1.8);
  room.rainTex.offset.x += dt * 0.05;
  room.rainMat.opacity = 0.18 + storm * 0.4;

  // readouts
  tank.speedNeedle.rotation.z = needleRot(0.25 + storm * 0.65 + Math.sin(t * 7) * 0.005);
  const combo = 1 - ((t % 2.5) / 2.5);
  tank.comboNeedle.rotation.z = needleRot(combo);
  (tank.comboArc.geometry as THREE.RingGeometry).dispose();
  tank.comboArc.geometry = new THREE.RingGeometry(0.56, 0.64, 40, 1, Math.PI * 0.5 - 0.1, Math.max(0.01, combo * 4.5));
  screenT += dt;
  if (screenT > 0.25) {
    screenT = 0;
    if (Math.random() < 0.08) score++;
    drawScreen(tank.screen, score, t);
    drawLog(monitor.log, t);
  }

  post.finish.uniforms.time.value = t;
  if (orbit.enabled) orbit.update();
  renderer.info.reset();
  post.composer.render();

  frames++; fpsT += dt;
  if (fpsT > 0.5) {
    fps = Math.round(frames / fpsT); frames = 0; fpsT = 0;
    const info = renderer.info.render;
    $('stats').textContent = `${fps} fps · ${info.calls} draw calls · ${Math.round(info.triangles / 1000)}k triangles`;
  }
});

