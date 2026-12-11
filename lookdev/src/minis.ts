import * as THREE from 'three';
import { W, colX } from './config';
import { miniBody, miniOld, outlineDark, outlineDanger, ink } from './materials';
import type { Board } from './board';

type State = 'walk' | 'sleep' | 'float';
type Kind = 'calm' | 'old' | 'panic';

const bodyGeo = new THREE.SphereGeometry(0.3, 24, 18);
const eyeGeo = new THREE.SphereGeometry(0.055, 10, 8);
const shineGeo = new THREE.SphereGeometry(0.018, 6, 6);
const hairGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.16, 5);
const lidGeo = new THREE.TorusGeometry(0.045, 0.012, 4, 10, Math.PI);
const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });

export class Mini {
  readonly root = new THREE.Group();
  readonly body = new THREE.Group();
  private eyes: THREE.Object3D[] = [];
  private lids: THREE.Object3D[] = [];
  x: number; y: number; dir: number; speed: number; phase = Math.random() * 6;

  constructor(x: number, y: number, public state: State, public kind: Kind, dir = 1, private range: [number, number] = [0, W - 1], private floatPath?: { x: number; y0: number; y1: number }) {
    this.x = x; this.y = y; this.dir = dir;
    this.speed = kind === 'panic' ? 2.3 : 0.9;
    const mat = kind === 'old' ? miniOld : miniBody;
    const core = new THREE.Mesh(bodyGeo, mat);
    core.castShadow = true;
    const hull = new THREE.Mesh(bodyGeo, kind === 'panic' ? outlineDanger : outlineDark);
    hull.scale.setScalar(kind === 'panic' ? 1.12 : 1.08);
    this.body.add(hull, core);
    for (let k = 0; k < 5; k++) {
      const a = Math.PI * (0.25 + 0.5 * (k / 4));
      const h = new THREE.Mesh(hairGeo, mat);
      h.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.26 + 0.04, 0);
      h.rotation.z = a - Math.PI / 2;
      this.body.add(h);
    }
    for (const ex of [-0.1, 0.1]) {
      const e = new THREE.Mesh(eyeGeo, ink);
      e.scale.set(0.85, 1.15, 0.6);
      e.position.set(ex, 0.03, 0.27);
      const s = new THREE.Mesh(shineGeo, shine);
      s.position.set(0.02, 0.03, 0.04);
      e.add(s);
      this.body.add(e);
      this.eyes.push(e);
      const lid = new THREE.Mesh(lidGeo, ink);
      lid.position.set(ex, 0.02, 0.29);
      lid.rotation.z = Math.PI;
      lid.visible = false;
      this.body.add(lid);
      this.lids.push(lid);
    }
    this.body.scale.set(1, 0.82, 0.9);
    this.root.add(this.body);
    this.root.position.z = (Math.random() - 0.5) * 0.25 + 0.05;
  }

  update(dt: number, t: number, board: Board, calm: boolean) {
    if (this.state === 'float' && this.floatPath) {
      const f = this.floatPath;
      this.y += dt * 1.4;
      if (this.y > f.y1) this.y = f.y0;
      this.root.position.set(f.x + Math.sin(t * 3 + this.phase) * 0.08, this.y, -0.2);
      this.body.rotation.z = Math.sin(t * 2 + this.phase) * 0.3;
      return;
    }
    const sleeping = this.state === 'sleep';
    if (!sleeping) {
      const nx = this.x + this.dir * this.speed * dt;
      const ahead = Math.round(nx + this.dir * 0.35 + W / 2 - 0.5);
      const here = Math.round(this.x + W / 2 - 0.5);
      const blocked = ahead < this.range[0] || ahead > this.range[1] || board.height(ahead) - board.height(here) > 2;
      if (blocked) this.dir *= -1;
      else this.x = nx;
    }
    const col = Math.max(0, Math.min(W - 1, Math.round(this.x + W / 2 - 0.5)));
    const target = board.height(col) + this.stackOffset;
    // hop up quickly, fall with gravity-ish easing
    this.y += (target - this.y) * Math.min(1, dt * (target > this.y ? 9 : 6));
    const bob = sleeping ? 0 : Math.abs(Math.sin(t * (this.kind === 'panic' ? 15 : 9) + this.phase)) * 0.07;
    const jitter = this.kind === 'panic' && !calm ? (Math.random() - 0.5) * 0.05 : 0;
    this.root.position.x = this.x + jitter;
    this.root.position.y = this.y + 0.25 + bob;
    this.body.rotation.y = sleeping ? 0 : this.dir * 0.45;
    const squashY = sleeping ? 0.55 : 0.82 - bob * 0.6;
    this.body.scale.set(sleeping ? 1.18 : 1, squashY, 0.9);
    for (const e of this.eyes) e.visible = !sleeping;
    for (const l of this.lids) l.visible = sleeping;
  }

  /** Extra height when standing on a sleeping Mini (living stair). */
  stackOffset = 0;
}

export function buildMinis(board: Board, tubeLeftX: number, exitY: number) {
  const list: Mini[] = [];
  const add = (c: number, state: State, kind: Kind, dir = 1, range?: [number, number], stack = 0) => {
    const m = new Mini(colX(c), board.height(c), state, kind, dir, range);
    m.stackOffset = stack;
    list.push(m);
  };
  add(0, 'walk', 'calm', -1, [0, 1]);
  add(1, 'sleep', 'calm');
  add(1, 'walk', 'calm', -1, [1, 1], 0.45);
  add(2, 'walk', 'old', -1, [2, 2]);
  add(3, 'walk', 'calm', 1, [3, 4]);
  add(4, 'sleep', 'calm');
  add(4, 'walk', 'calm', 1, [4, 4], 0.45);
  add(6, 'walk', 'panic', 1, [6, 7]);
  add(7, 'walk', 'panic', -1, [6, 7]);
  add(9, 'walk', 'calm', -1, [9, 9]);
  // collected Minis rising up the open (left) tube
  for (let k = 0; k < 3; k++) {
    list.push(new Mini(tubeLeftX, exitY + 2 + k * 4, 'float', 'calm', 1, [0, W - 1], { x: tubeLeftX, y0: exitY + 0.5, y1: exitY + 13 }));
  }
  return list;
}
