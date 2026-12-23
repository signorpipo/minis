import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CELL_DEPTH, W, colX, rowY, type BodyDef } from './config';
import { eggShell, eggForming, embryo, ink, stone, debris } from './materials';
import { numberTexture } from './textures';

// Neighbour bits: 1 = +x, 2 = -x, 4 = +y, 8 = -y. A cell drops its faces toward same-body neighbours,
// so a body reads as one fused gel shape (small grooves between cells keep the grid readable).
const cellGeoCache = new Map<number, THREE.BufferGeometry>();
export function cellGeometry(mask: number): THREE.BufferGeometry {
  const hit = cellGeoCache.get(mask);
  if (hit) return hit;
  const src = new RoundedBoxGeometry(1, 1, CELL_DEPTH, 3, 0.17).toNonIndexed();
  const pos = src.attributes.position as THREE.BufferAttribute;
  const nor = src.attributes.normal as THREE.BufferAttribute;
  const keepP: number[] = [], keepN: number[] = [];
  const e = 0.499;
  for (let i = 0; i < pos.count; i += 3) {
    let cx = 0, cy = 0;
    for (let k = 0; k < 3; k++) { cx += pos.getX(i + k); cy += pos.getY(i + k); }
    cx /= 3; cy /= 3;
    const drop = ((mask & 1) && cx > e) || ((mask & 2) && cx < -e) || ((mask & 4) && cy > e) || ((mask & 8) && cy < -e);
    if (drop) continue;
    for (let k = 0; k < 3; k++) {
      keepP.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k));
      keepN.push(nor.getX(i + k), nor.getY(i + k), nor.getZ(i + k));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(keepP, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(keepN, 3));
  cellGeoCache.set(mask, g);
  return g;
}

const eggGeo = new THREE.SphereGeometry(0.2, 20, 14);
const embryoGeo = new THREE.SphereGeometry(0.1, 12, 10);
const eyeGeo = new THREE.SphereGeometry(0.028, 6, 6);
const stoneGeo = new RoundedBoxGeometry(0.92, 0.92, 0.86, 4, 0.36);

export interface Cell { c: number; r: number; mesh: THREE.Mesh; egg?: THREE.Group; baseY: number; melt: number; fall: number; }

export class Body {
  readonly group = new THREE.Group();
  readonly cells: Cell[] = [];
  material: THREE.Material;
  poppable = false;
  /** Squash spring: s > 0 squashes the body. */
  s = 0; v = 0;
  tremble = false;

  constructor(readonly def: BodyDef, material: THREE.Material) {
    this.material = def.kind === 'stone' ? stone : def.kind === 'debris' ? debris : material;
    const set = new Set(def.cells.map(([c, r]) => `${c},${r}`));
    const has = (c: number, r: number) => set.has(`${c},${r}`);
    const minR = Math.min(...def.cells.map((p) => p[1]));
    const cx = def.cells.reduce((a, p) => a + colX(p[0]), 0) / def.cells.length;
    this.group.position.set(cx, minR, 0);
    // Egg order: top row first, centre of the screen first (GAME_DESIGN.md, "Eggs and popping").
    const center = (W - 1) / 2;
    const order = [...def.cells].sort((p, q) => q[1] - p[1] || Math.abs(p[0] - center) - Math.abs(q[0] - center));
    for (const [c, r] of def.cells) {
      let mesh: THREE.Mesh;
      if (def.kind === 'stone') mesh = new THREE.Mesh(stoneGeo, this.material);
      else {
        const mask = (has(c + 1, r) ? 1 : 0) | (has(c - 1, r) ? 2 : 0) | (has(c, r + 1) ? 4 : 0) | (has(c, r - 1) ? 8 : 0);
        mesh = new THREE.Mesh(cellGeometry(mask), this.material);
      }
      const baseY = rowY(r) - minR;
      mesh.position.set(colX(c) - cx, baseY, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.cells.push({ c, r, mesh, baseY, melt: 0, fall: 0 });
    }
    if (def.kind === 'gel') {
      order.forEach(([c, r], i) => {
        const cell = this.cells.find((x) => x.c === c && x.r === r)!;
        if (i < def.eggs) cell.egg = makeEgg(true);
        else if (i === def.eggs && def.cells.length >= 4) cell.egg = makeEgg(false);
        if (cell.egg) cell.mesh.add(cell.egg);
      });
      const fin = def.eggs;
      this.poppable = fin >= 4 && fin >= def.cells.length / 2;
      // Cell count, faintly engraved on the top-left cell's front face.
      const top = Math.max(...def.cells.map((p) => p[1]));
      const left = Math.min(...def.cells.filter((p) => p[1] === top).map((p) => p[0]));
      const tl = this.cells.find((x) => x.c === left && x.r === top)!;
      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(0.34, 0.34),
        new THREE.MeshBasicMaterial({ map: numberTexture(def.cells.length), transparent: true, opacity: 0.55, depthWrite: false }),
      );
      label.position.set(-0.27, 0.27, CELL_DEPTH / 2 + 0.01);
      tl.mesh.add(label);
    }
  }

  setMaterial(m: THREE.Material) {
    if (this.def.kind !== 'gel') return;
    this.material = m;
    for (const c of this.cells) c.mesh.material = m;
  }
}

function makeEgg(done: boolean) {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(eggGeo, done ? eggShell : eggForming);
  shell.scale.set(1, 1.2, 1);
  if (!done) shell.scale.multiplyScalar(0.55);
  g.add(shell);
  if (done) {
    // Curled embryo with an eye: you can see a Mini growing inside.
    const em = new THREE.Mesh(embryoGeo, embryo);
    em.scale.set(1.2, 1, 0.8);
    em.position.set(0.02, -0.02, 0.06);
    g.add(em);
    const eye = new THREE.Mesh(eyeGeo, ink);
    eye.position.set(0.05, 0.03, 0.15);
    g.add(eye);
  }
  g.userData.done = done;
  return g;
}
