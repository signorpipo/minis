import * as THREE from 'three';
import { BODIES, GEL7, GEL5_MAP, H, W, colX, rowY, type GelName, type BodyDef } from './config';
import { Body } from './gel';
import { makeGel, type GelMode } from './materials';

const MELT_ROW = 1; // in the v7 board, row 1 happens to be full: perfect for the melt demo

export class Board {
  readonly group = new THREE.Group();
  bodies: Body[] = [];
  piece: Body | null = null;
  private mode: GelMode = 'fresnel';
  private palette: 7 | 5 = 7;
  private mats = new Map<string, THREE.MeshStandardMaterial>();
  private drips: { m: THREE.Mesh; v: number }[] = [];
  private dripGeo = new THREE.SphereGeometry(0.07, 8, 6);
  private melt = { t: -1 };
  private pieceState = { phase: 'idle' as 'idle' | 'falling' | 'landed' | 'fading', vy: 0, y: 0, landY: 0, timer: 0 };
  calm = false;

  constructor() {
    this.build();
  }

  private gelColor(name: GelName) {
    return GEL7[this.palette === 5 ? GEL5_MAP[name] : name];
  }

  private material(name: GelName) {
    const key = `${this.mode}:${this.gelColor(name)}`;
    let m = this.mats.get(key);
    if (!m) { m = makeGel(this.gelColor(name), this.mode); this.mats.set(key, m); }
    return m;
  }

  private build() {
    for (const def of BODIES) {
      const b = new Body(def, def.color ? this.material(def.color).clone() : new THREE.MeshStandardMaterial());
      this.bodies.push(b);
      this.group.add(b.group);
    }
  }

  setGel(mode: GelMode, palette: 7 | 5) {
    this.mode = mode;
    this.palette = palette;
    for (const b of [...this.bodies, ...(this.piece ? [this.piece] : [])]) {
      if (b.def.color) b.setMaterial(this.material(b.def.color).clone());
    }
  }

  /** Column surface height, following the current (possibly melting/falling) state. */
  height(c: number): number {
    let h = 0;
    for (const b of this.bodies) {
      for (const cell of b.cells) {
        if (cell.c !== c || cell.melt >= 1) continue;
        const top = cell.r + 1 - cell.fall;
        if (top > h) h = top;
      }
    }
    return h;
  }

  startMelt() {
    if (this.melt.t >= 0) return;
    this.melt.t = 0;
  }

  injectPiece(): boolean {
    if (this.pieceState.phase !== 'idle') return false;
    const def: BodyDef = { color: 'sky', cells: [[4, 15], [5, 15], [6, 15], [5, 14]], eggs: 0, kind: 'gel' };
    const p = new Body(def, this.material('sky').clone());
    this.piece = p;
    this.group.add(p.group);
    // land: rest on the columns below
    const offs = def.cells.map(([c, r]) => this.height(c) - (r - 14));
    const landRow = Math.max(...offs);
    this.pieceState = { phase: 'falling', vy: 0, y: 14, landY: landRow, timer: 0 };
    p.group.position.y = 14;
    return true;
  }

  update(dt: number, t: number) {
    const wob = this.calm ? 0.4 : 1;
    // Poppable bodies pulse; the full-egg body trembles before an auto-pop.
    for (const b of this.bodies) {
      if (b.def.kind !== 'gel') continue;
      const m = b.material as THREE.MeshStandardMaterial;
      const base = this.mode === 'transmission' ? 0.12 : 0.45;
      m.emissiveIntensity = b.poppable ? base + 0.45 + 0.3 * Math.sin(t * 5) : base;
      // springs
      b.v += (-170 * b.s - 11 * b.v) * dt;
      b.s += b.v * dt;
      const tr = b.def.eggs >= b.def.cells.length - 0 && b.def.cells.length === 4 && b.def.eggs === 4 && b.def.color === 'cobalt';
      const jitter = tr && !this.calm ? 0.025 : 0;
      const minR = Math.min(...b.def.cells.map((p) => p[1]));
      b.group.position.set(
        b.group.position.x * 0 + (b.def.cells.reduce((a, p) => a + colX(p[0]), 0) / b.def.cells.length) + (Math.random() - 0.5) * jitter * wob,
        minR,
        0,
      );
      b.group.scale.set(1 + b.s * 0.06 * wob, 1 - b.s * 0.1 * wob, 1 + b.s * 0.06 * wob);
      if (tr) for (const c of b.cells) if (c.egg) c.egg.scale.setScalar(1 + (Math.random() - 0.5) * 0.08 * wob);
    }
    this.updateMelt(dt);
    this.updatePiece(dt, wob);
    for (const d of [...this.drips]) {
      d.v += 14 * dt;
      d.m.position.y -= d.v * dt;
      if (d.m.position.y < 0.05) {
        d.m.scale.multiplyScalar(1 - dt * 6);
        if (d.m.scale.x < 0.1) { this.group.remove(d.m); this.drips.splice(this.drips.indexOf(d), 1); }
      }
    }
  }

  private updateMelt(dt: number) {
    if (this.melt.t < 0) return;
    this.melt.t += dt;
    const t = this.melt.t;
    const k = Math.min(1, t / 1.0); // juicy melt: about 1 second
    for (const b of this.bodies) {
      for (const cell of b.cells) {
        if (cell.r !== MELT_ROW) continue;
        cell.melt = k;
        cell.mesh.scale.y = Math.max(0.02, 1 - k);
        cell.mesh.position.y = cell.baseY - k * 0.48;
        if (cell.egg) cell.egg.visible = k < 0.4;
        if (k < 1 && Math.random() < dt * 9) {
          const d = new THREE.Mesh(this.dripGeo, b.material);
          d.position.set(b.group.position.x + cell.mesh.position.x + (Math.random() - 0.5) * 0.7, rowY(cell.r) - 0.4, 0.2);
          d.scale.set(1, 1.6, 1);
          this.group.add(d);
          this.drips.push({ m: d, v: 0 });
        }
      }
    }
    // after the melt, everything above the row drops one cell, with a squash on landing
    if (t > 1.05) {
      const g = Math.min(1, (t - 1.05) / 0.25);
      for (const b of this.bodies) {
        let moved = false;
        for (const cell of b.cells) {
          if (cell.r <= MELT_ROW) continue;
          const before = cell.fall;
          cell.fall = g * g;
          cell.mesh.position.y = cell.baseY - cell.fall;
          if (before < 1 && cell.fall >= 1) moved = true;
        }
        if (moved) b.v += 5;
      }
    }
    if (t > 4.2) this.resetMelt();
  }

  private resetMelt() {
    this.melt.t = -1;
    for (const b of this.bodies) {
      for (const cell of b.cells) {
        cell.melt = 0;
        cell.fall = 0;
        cell.mesh.scale.y = 1;
        cell.mesh.position.y = cell.baseY;
        if (cell.egg) cell.egg.visible = true;
      }
      b.v += 2;
    }
  }

  private updatePiece(dt: number, wob: number) {
    const p = this.piece, s = this.pieceState;
    if (!p) return;
    if (s.phase === 'falling') {
      s.vy += 26 * dt;
      s.y -= s.vy * dt;
      // stretch while falling, more the faster it falls (volume kept)
      const st = 1 + Math.min(s.vy * 0.018, 0.38) * wob;
      p.group.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
      if (s.y <= s.landY) {
        s.y = s.landY;
        s.phase = 'landed';
        s.timer = 0;
        p.v += 9; // jiggle on land
      }
      p.group.position.y = s.y;
    } else if (s.phase === 'landed') {
      p.v += (-170 * p.s - 9 * p.v) * dt;
      p.s += p.v * dt;
      p.group.scale.set(1 + p.s * 0.07 * wob, 1 - p.s * 0.12 * wob, 1 + p.s * 0.07 * wob);
      s.timer += dt;
      if (s.timer > 2.2) s.phase = 'fading';
    } else if (s.phase === 'fading') {
      p.group.scale.multiplyScalar(1 - dt * 5);
      if (p.group.scale.x < 0.05) {
        this.group.remove(p.group);
        this.piece = null;
        s.phase = 'idle';
      }
    }
  }

  get pieceFalling() { return this.pieceState.phase === 'falling'; }
  get columns() { return W; }
  get rows() { return H; }
}
