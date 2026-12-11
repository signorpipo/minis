import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { H, W } from './config';
import { steel, steelDark, chrome, glass, rubber } from './materials';
import { LiveCanvas, dialTexture, labelTexture } from './textures';
import { FLOOR_Y } from './room';

export const POST_X = W / 2 + 0.25;
export const LID_Y = H + 0.05;

export function buildTank() {
  const group = new THREE.Group();

  // Back panel inside the tank: soft dark gradient, no grid
  const backMat = new THREE.MeshStandardMaterial({ color: 0x0c1e27, roughness: 0.9, emissive: 0x08222a, emissiveIntensity: 0.5 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), backMat);
  back.position.set(0, H / 2, -0.62);
  back.receiveShadow = true;
  group.add(back);
  // floor grate (drips drain through it)
  const grate = new THREE.Mesh(new THREE.BoxGeometry(W, 0.06, 1.2), steelDark);
  grate.position.set(0, -0.03, 0);
  group.add(grate);

  // Front glass with a faint diagonal highlight
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W, H), glass);
  front.position.set(0, H / 2, 0.62);
  front.renderOrder = 10;
  group.add(front);
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 9), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.04, depthWrite: false }));
  streak.position.set(-3.6, 11, 0.63);
  streak.rotation.z = 0.12;
  streak.renderOrder = 11;
  group.add(streak);

  // Riveted frame posts
  const postGeo = new RoundedBoxGeometry(0.5, H + 0.4, 1.5, 2, 0.08);
  const rivetGeo = new THREE.SphereGeometry(0.06, 8, 6);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(postGeo, steel);
    p.position.set(s * POST_X, H / 2, 0);
    p.castShadow = true;
    group.add(p);
    for (let k = 0; k < 10; k++) {
      const r = new THREE.Mesh(rivetGeo, chrome);
      r.position.set(s * POST_X, 0.8 + k * 1.75, 0.76);
      group.add(r);
    }
  }

  // Domed, riveted lid with a chrome trim line (retro 1950s-60s)
  const lid = new THREE.Group();
  lid.position.set(0, LID_Y, 0);
  const base = new THREE.Mesh(new RoundedBoxGeometry(W + 1.6, 0.7, 1.8, 2, 0.12), steel);
  base.position.y = 0.35;
  base.castShadow = true;
  lid.add(base);
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, W + 1.2, 32, 1, false, 0, Math.PI), steel);
  dome.rotation.z = Math.PI / 2;
  dome.scale.set(1, 1, 0.75);
  dome.position.y = 0.7;
  lid.add(dome);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(W + 1.4, 0.06, 0.04), chrome);
  trim.position.set(0, 0.55, 0.92);
  lid.add(trim);
  for (let k = 0; k < 14; k++) {
    const r = new THREE.Mesh(rivetGeo, chrome);
    r.position.set(-(W + 1.2) / 2 + 0.2 + (k * (W + 0.8)) / 13, 0.22, 0.92);
    lid.add(r);
  }
  group.add(lid);

  // Pedestal console
  const ped = new THREE.Group();
  ped.position.set(0, -1.6, 0);
  const body = new THREE.Mesh(new RoundedBoxGeometry(W + 2.6, 3.2, 3.4, 4, 0.55), steel);
  body.castShadow = body.receiveShadow = true;
  ped.add(body);
  const band = new THREE.Mesh(new THREE.BoxGeometry(W + 2.2, 0.07, 0.05), chrome);
  band.position.set(0, -0.75, 1.71);
  ped.add(band);
  for (const x of [-4.6, 4.6]) {
    const foot = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.4, 2.6, 2, 0.15), rubber);
    foot.position.set(x, -1.6 - 0.15, 0);
    ped.add(foot);
  }
  // amber CRT screen
  const screen = new LiveCanvas(512, 160);
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(4.8, 1.75, 0.2, 2, 0.12), steelDark);
  bezel.position.set(0, 0.62, 1.68);
  ped.add(bezel);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.38), new THREE.MeshBasicMaterial({ map: screen.texture, toneMapped: false }));
  scr.position.set(0, 0.62, 1.79);
  ped.add(scr);
  // gauges with chrome bezels; needles animate
  const gauge = (x: number, label: string, red: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.45, 1.72);
    const bez = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.11, 12, 40), chrome);
    g.add(bez);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.78, 40), new THREE.MeshStandardMaterial({ map: dialTexture(label, red), roughness: 0.6 }));
    face.position.z = 0.02;
    g.add(face);
    const needle = new THREE.Group();
    const n = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.02), new THREE.MeshStandardMaterial({ color: 0x1b2025 }));
    n.position.y = 0.26;
    needle.add(n);
    needle.position.z = 0.05;
    g.add(needle);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 12), chrome);
    hub.rotation.x = Math.PI / 2;
    hub.position.z = 0.07;
    g.add(hub);
    ped.add(g);
    return needle;
  };
  const speedNeedle = gauge(-4.15, 'SPEED', 0.75);
  const comboNeedle = gauge(4.15, 'COMBO', 2);
  // combo "time left" arc
  const comboArc = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.64, 40, 1, 0, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb347).multiplyScalar(1.4), toneMapped: false }));
  comboArc.position.set(4.15, 0.45, 1.76);
  ped.add(comboArc);
  // plate, calm switch, volume knob
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.42), new THREE.MeshStandardMaterial({ map: labelTexture('CULTURE 07', '#b9c0c6', '#1b2025'), roughness: 0.4, metalness: 0.5 }));
  plate.position.set(0, -1.1, 1.72);
  ped.add(plate);
  const sw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.12), chrome);
  sw.position.set(-1.9, -1.1, 1.78);
  sw.rotation.x = -0.4;
  ped.add(sw);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.18, 24), steelDark);
  knob.rotation.x = Math.PI / 2;
  knob.position.set(1.9, -1.1, 1.78);
  ped.add(knob);
  group.add(ped);

  // contact shadow under the pedestal
  const cs = new THREE.Mesh(new THREE.PlaneGeometry(W + 3.5, 4.5), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }));
  cs.rotation.x = -Math.PI / 2;
  cs.position.set(0, FLOOR_Y + 0.02, 0.2);
  group.add(cs);

  return { group, screen, speedNeedle, comboNeedle, comboArc, switchMesh: sw };
}

/** Redraw the amber pedestal screen. */
export function drawScreen(sc: LiveCanvas, score: number, t: number) {
  const g = sc.g, w = sc.canvas.width, h = sc.canvas.height;
  g.fillStyle = '#140b02';
  g.fillRect(0, 0, w, h);
  const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.6);
  gr.addColorStop(0, 'rgba(255,179,71,0.10)');
  gr.addColorStop(1, 'rgba(255,179,71,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,190,100,0.7)';
  g.font = '26px monospace';
  g.fillText('MINIS COLLECTED', 28, 48);
  g.fillStyle = '#ffc46a';
  g.font = 'bold 64px monospace';
  const s = String(score).padStart(4, '0');
  g.fillText(s, 28, 124);
  if (Math.floor(t * 2) % 2 === 0) g.fillRect(28 + g.measureText(s).width + 14, 76, 22, 50);
  g.fillStyle = 'rgba(0,0,0,0.35)';
  for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.5);
  sc.update();
}
