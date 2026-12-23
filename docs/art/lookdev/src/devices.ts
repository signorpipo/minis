import * as THREE from 'three';
import { EXIT_ROW, GEL7, H, SCIENTIST_LOG, W, colX } from './config';
import { steel, steelDark, chrome, tubeGlass, emissiveBasic } from './materials';
import { LiveCanvas } from './textures';
import { POST_X, LID_Y } from './tank';
import { Body } from './gel';
import { makeGel } from './materials';

export const EXIT_Y = EXIT_ROW + 0.5;

/** Round riveted intake in a tank wall: fan when open, iris when closing. */
export class Intake {
  readonly group = new THREE.Group();
  private fan = new THREE.Group();
  private iris: THREE.Mesh[] = [];
  private glowMat: THREE.MeshBasicMaterial;
  private bulbs: THREE.Mesh[] = [];
  private bulbMats: THREE.MeshBasicMaterial[] = [];
  readonly light: THREE.PointLight;
  private swirl: THREE.Points;
  open: boolean;
  private k: number; // 1 = fully open, 0 = closed
  countdown = 1;

  constructor(readonly side: -1 | 1, open: boolean) {
    this.open = open;
    this.k = open ? 1 : 0.15;
    const x = side * POST_X;
    const inward = -side;
    this.group.position.set(x, EXIT_Y, 0);

    // funnel mouth flaring into the tank
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.95, 0.7, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0x5a6670, metalness: 0.85, roughness: 0.35, side: THREE.DoubleSide }));
    funnel.rotation.z = (inward * Math.PI) / 2;
    funnel.position.set(inward * 0.55, 0, -0.05);
    funnel.scale.z = 0.7;
    this.group.add(funnel);

    // round housing on the front of the post
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.35, 40), steel);
    housing.rotation.x = Math.PI / 2;
    housing.position.z = 0.8;
    this.group.add(housing);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.05, 10, 48), chrome);
    ring.position.z = 0.99;
    this.group.add(ring);
    const rivet = new THREE.SphereGeometry(0.055, 8, 6);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4, r = new THREE.Mesh(rivet, chrome);
      r.position.set(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.98);
      this.group.add(r);
    }
    // glowing core
    this.glowMat = emissiveBasic(open ? 0x5fe0ff : 0xff5a3d, 1.6);
    const core = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), this.glowMat);
    core.position.z = 0.985;
    this.group.add(core);
    // fan
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x1d3a44, metalness: 0.6, roughness: 0.4 });
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.03), bladeMat);
      b.position.set(0, 0.3, 0);
      b.rotation.y = 0.5;
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI * 2) / 5;
      arm.add(b);
      this.fan.add(arm);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16), steelDark);
    hub.rotation.x = Math.PI / 2;
    this.fan.add(hub);
    this.fan.position.z = 1.0;
    this.group.add(this.fan);
    // iris blades
    for (let i = 0; i < 6; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.02), new THREE.MeshStandardMaterial({ color: 0x3a444d, metalness: 0.8, roughness: 0.35 }));
      blade.userData.a = (i * Math.PI) / 3;
      blade.position.z = 1.01 + i * 0.002;
      this.group.add(blade);
      this.iris.push(blade);
    }
    // countdown bulbs on the post, under the intake
    const bulbGeo = new THREE.SphereGeometry(0.13, 12, 10);
    for (let i = 0; i < 5; i++) {
      const m = emissiveBasic(0x5fe0ff, 1.5);
      const b = new THREE.Mesh(bulbGeo, m);
      b.position.set(0, -1.45 - i * 0.42, 0.8);
      this.group.add(b);
      this.bulbs.push(b);
      this.bulbMats.push(m);
    }
    this.light = new THREE.PointLight(open ? 0x5fe0ff : 0xff5a3d, 14, 7, 1.6);
    this.light.position.set(inward * 1.4, 0, 0.6);
    this.group.add(this.light);
    // swirling dust pulled into the intake
    const n = 60, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) seed[i] = Math.random();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.userData.seed = seed;
    this.swirl = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xbff3ff, size: 0.07, transparent: true, opacity: 0.7, depthWrite: false }));
    this.group.add(this.swirl);
  }

  toggle() { this.open = !this.open; this.countdown = 1; }

  update(dt: number, t: number) {
    const target = this.open ? 1 : 0.15;
    this.k += (target - this.k) * Math.min(1, dt * 3);
    const col = new THREE.Color(this.open ? 0x5fe0ff : 0xff5a3d);
    this.glowMat.color.copy(col).multiplyScalar(1.6);
    this.light.color.copy(col);
    this.fan.rotation.z -= dt * 14 * this.k;
    this.fan.visible = this.k > 0.5;
    // iris: blades slide in from the rim as k drops
    const r = 0.18 + this.k * 0.75;
    for (const b of this.iris) {
      const a = b.userData.a as number;
      b.position.x = Math.cos(a) * r;
      b.position.y = Math.sin(a) * r;
      b.rotation.z = a + Math.PI / 2 + 0.5;
      b.visible = this.k < 0.95;
    }
    // countdown: closing door loses bulbs over time; open door keeps all lit
    if (!this.open) this.countdown = Math.max(0, this.countdown - dt / 8);
    const lit = this.open ? 5 : Math.ceil(this.countdown * 5);
    this.bulbMats.forEach((m, i) => m.color.copy(i < lit ? col.clone().multiplyScalar(1.5) : new THREE.Color(0x2b2420)));
    // dust swirl only while open
    const p = this.swirl.geometry.attributes.position as THREE.BufferAttribute;
    const seed = this.swirl.geometry.userData.seed as Float32Array;
    const inward = -this.side;
    for (let i = 0; i < seed.length; i++) {
      const u = (seed[i] + t * 0.35) % 1; // 0 far, 1 at the mouth
      const ang = seed[i] * 40 + u * 6;
      const rad = (1 - u) * 1.1;
      p.setXYZ(i, inward * (0.4 + (1 - u) * 2.6), Math.sin(ang) * rad * 0.8, Math.cos(ang) * rad * 0.3);
    }
    p.needsUpdate = true;
    this.swirl.visible = this.open;
  }
}

/** Glass tubes leading out of each intake and up out of frame. */
export function buildTubes() {
  const group = new THREE.Group();
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.8, 20, 1, true), tubeGlass);
    h.rotation.z = Math.PI / 2;
    h.position.set(s * (POST_X + 1.1), EXIT_Y, -0.2);
    group.add(h);
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 16, 20, 1, true), tubeGlass);
    v.position.set(s * (POST_X + 2.0), EXIT_Y + 8, -0.2);
    group.add(v);
    for (let k = 0; k < 4; k++) {
      const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.06, 8, 24), steelDark);
      clamp.rotation.x = Math.PI / 2;
      clamp.position.set(s * (POST_X + 2.0), EXIT_Y + 2 + k * 3.5, -0.2);
      group.add(clamp);
    }
  }
  // inner glow of the open (left) tube
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 16, 8), emissiveBasic(0x5fe0ff, 0.5));
  glow.position.set(-(POST_X + 2.0), EXIT_Y + 8, -0.25);
  group.add(glow);
  return group;
}

/** Injector: a glass tube from the ceiling that swells around the next piece, then squeezes it into the tank. */
export class Injector {
  readonly group = new THREE.Group();
  private bulb: THREE.Mesh;
  private next: Body;
  private t = -1;
  onRelease: (() => void) | null = null;
  readonly x = colX(5);

  constructor() {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 12, 16, 1, true), tubeGlass);
    tube.position.set(this.x, LID_Y + 7.5, 0);
    this.group.add(tube);
    const prof: THREE.Vector2[] = [];
    for (let i = 0; i <= 24; i++) {
      const v = i / 24;
      prof.push(new THREE.Vector2(0.28 + Math.sin(v * Math.PI) ** 1.4 * 1.0, v * 2.2 - 1.1));
    }
    this.bulb = new THREE.Mesh(new THREE.LatheGeometry(prof, 36), new THREE.MeshStandardMaterial({ color: 0xdff6ff, roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
    this.bulb.position.set(this.x, LID_Y + 2.7, 0);
    this.group.add(this.bulb);
    for (const dy of [-1.15, 1.15]) {
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.07, 8, 20), chrome);
      c.rotation.x = Math.PI / 2;
      c.position.set(this.x, LID_Y + 2.7 + dy, 0);
      this.group.add(c);
    }
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.22, 0.9, 20), steel);
    nozzle.position.set(this.x, LID_Y - 0.1, 0.1);
    this.group.add(nozzle);
    // the next piece waiting inside the bulb (an L, indigo)
    this.next = new Body({ color: 'indigo', cells: [[0, 0], [1, 0], [2, 0], [2, 1]], eggs: 0, kind: 'gel' }, makeGel(GEL7.indigo, 'fresnel'));
    this.next.group.scale.setScalar(0.42);
    this.next.group.position.set(this.x - 0.04, LID_Y + 2.45, 0);
    this.group.add(this.next.group);
  }

  bloop() { if (this.t < 0) this.t = 0; }

  update(dt: number, t: number) {
    // idle wobble of the bulb
    let sx = 1 + Math.sin(t * 2.2) * 0.02, sy = 1;
    if (this.t >= 0) {
      this.t += dt;
      const k = this.t;
      if (k < 0.25) { sx = 1 + k * 1.2; sy = 1 - k * 0.6; } // swell
      else if (k < 0.5) { sx = 1.3 - (k - 0.25) * 2.4; sy = 0.85 + (k - 0.25) * 0.8; } // squeeze
      else { sx = 0.7 + Math.min(1, (k - 0.5) * 3) * 0.3; sy = 1; }
      if (k >= 0.32 && this.onRelease) { const f = this.onRelease; this.onRelease = null; f(); }
      this.next.group.visible = k < 0.32 || k > 1.2;
      if (k > 1.4) this.t = -1;
    }
    this.bulb.scale.set(sx, sy, sx);
  }
}

/** Monitor hanging above the right side: the scientist's live log. */
export function buildMonitor() {
  const group = new THREE.Group();
  group.position.set(12.5, H - 0.6, -2.5);
  const log = new LiveCanvas(512, 128);
  const box = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.5, 0.6), steelDark);
  group.add(box);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.15), new THREE.MeshBasicMaterial({ map: log.texture, toneMapped: false }));
  scr.position.z = 0.31;
  group.add(scr);
  for (const x of [-1.8, 1.8]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 10, 6), steelDark);
    chain.position.set(x, 5.75, 0);
    group.add(chain);
  }
  return { group, log };
}

export function drawLog(log: LiveCanvas, t: number) {
  const g = log.g, w = log.canvas.width, h = log.canvas.height;
  const i = Math.floor(t / 6) % SCIENTIST_LOG.length;
  g.fillStyle = '#140b02';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,179,71,0.6)';
  g.font = '22px monospace';
  g.fillText('LOG 07:' + String(14 + i).padStart(2, '0'), 20, 40);
  g.fillStyle = '#ffc46a';
  g.font = '28px monospace';
  g.fillText(SCIENTIST_LOG[i], 20, 88);
  g.fillStyle = 'rgba(0,0,0,0.35)';
  for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.5);
  log.update();
}

/** Hanging lamp over the tank (left of the injector). */
export function buildLamp() {
  const group = new THREE.Group();
  group.position.set(-4.2, H + 4.6, 1.5);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.8, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x2f3b45, metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide }));
  group.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), emissiveBasic(0xfff3d6, 3));
  bulb.position.y = -0.35;
  group.add(bulb);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 6, 6), steelDark);
  cord.position.y = 3.3;
  group.add(cord);
  return group;
}

export const BOARD_W = W;
