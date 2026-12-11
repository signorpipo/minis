import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { tileTexture, rainTexture, skyTexture } from './textures';
import { steelDark, tubeGlass, miniBody, ink } from './materials';
import { GEL7 } from './config';

export const FLOOR_Y = -3.45;
const WALL_Z = -7;

function archShape(x0: number, y0: number, w: number, h: number) {
  const s = new THREE.Shape();
  const r = w / 2;
  s.moveTo(x0, y0);
  s.lineTo(x0 + w, y0);
  s.lineTo(x0 + w, y0 + h - r);
  s.absarc(x0 + r, y0 + h - r, r, 0, Math.PI, false);
  s.lineTo(x0, y0);
  return s;
}

export function buildRoom() {
  const group = new THREE.Group();

  // Back wall and floor
  const tiles = tileTexture();
  tiles.repeat.set(14, 8);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1c2a36, map: tiles, roughness: 0.92 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), wallMat);
  wall.position.set(0, 16, WALL_Z);
  wall.receiveShadow = true;
  group.add(wall);

  const floorMat = new THREE.MeshStandardMaterial({ color: 0x111a22, roughness: 0.35, metalness: 0.4 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 90), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, FLOOR_Y, 34);
  floor.receiveShadow = true;
  group.add(floor);

  // Arched rainy window on the left
  const win = new THREE.Group();
  win.position.set(-14.5, 0.8, WALL_Z + 0.02);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTexture(), color: 0x8d9bb5 });
  const sky = new THREE.Mesh(new THREE.ShapeGeometry(archShape(-4, 0, 8, 15), 24), skyMat);
  win.add(sky);
  // UVs for ShapeGeometry are in shape units; remap 0..1
  const uv = sky.geometry.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 4) / 8, uv.getY(i) / 15);
  const rainTex = rainTexture();
  rainTex.repeat.set(2, 2.2);
  const rainMat = new THREE.MeshBasicMaterial({ map: rainTex, transparent: true, opacity: 0.35, depthWrite: false });
  const rain = new THREE.Mesh(sky.geometry, rainMat);
  rain.position.z = 0.01;
  win.add(rain);
  const frameShape = archShape(-4.4, -0.3, 8.8, 15.6);
  frameShape.holes.push(archShape(-4, 0, 8, 15) as unknown as THREE.Path);
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(frameShape, { depth: 0.35, bevelEnabled: false, curveSegments: 24 }), steelDark);
  win.add(frame);
  const mull = (w: number, h: number, x: number, y: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), steelDark);
    m.position.set(x, y, 0.15);
    win.add(m);
  };
  mull(0.28, 15, 0, 7.5);
  mull(8, 0.28, 0, 6);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.4, 1.1), steelDark);
  sill.position.set(0, -0.45, 0.4);
  win.add(sill);
  group.add(win);

  // Cool window light falling on the floor
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 8),
    new THREE.MeshBasicMaterial({ color: 0x8fb0e8, transparent: true, opacity: 0.05, depthWrite: false }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(-13, FLOOR_Y + 0.01, -2);
  group.add(pool);

  // Wall pipes on the far left
  for (const x of [-21, -20.3]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 40, 10), steelDark);
    p.position.set(x, 15, WALL_Z + 0.4);
    group.add(p);
  }

  // Shelves with jars on the right, lit by warm strip lights
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x1a232b, roughness: 0.7, metalness: 0.4 });
  const jarColors = Object.values(GEL7);
  const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe2a6).multiplyScalar(1.6), toneMapped: false });
  for (let s = 0; s < 2; s++) {
    const y = 7 + s * 4.2;
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.22, 1.6), shelfMat);
    shelf.position.set(16, y, WALL_Z + 0.8);
    shelf.castShadow = shelf.receiveShadow = true;
    group.add(shelf);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(7, 0.05, 0.05), stripMat);
    strip.position.set(16, y - 0.14, WALL_Z + 1.5);
    group.add(strip);
    const light = new THREE.PointLight(0xffd9a0, 6, 6, 2);
    light.position.set(16, y - 0.4, WALL_Z + 1.3);
    group.add(light);
    for (let j = 0; j < 5; j++) {
      const h = 1.2 + ((s + j) % 3) * 0.35;
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, h, 20), tubeGlass);
      jar.position.set(13.2 + j * 1.4, y - 0.11 - h / 2 - 0.02, WALL_Z + 0.8);
      jar.position.y = y + 0.11 + h / 2;
      group.add(jar);
      const fill = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, h * 0.55, 16),
        new THREE.MeshStandardMaterial({ color: jarColors[(s * 2 + j) % jarColors.length], emissive: jarColors[(s * 2 + j) % jarColors.length], emissiveIntensity: 0.25, transparent: true, opacity: 0.5 }),
      );
      fill.position.set(jar.position.x, y + 0.11 + h * 0.28, jar.position.z);
      group.add(fill);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 20), steelDark);
      cap.position.set(jar.position.x, y + 0.11 + h + 0.07, jar.position.z);
      group.add(cap);
    }
  }

  // Score jar rack (left of the pedestal) and collection crate: just for fun
  const rack = new THREE.Group();
  rack.position.set(-11.2, FLOOR_Y, 0.8);
  const shelfR = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.2, 1.2), shelfMat);
  shelfR.position.set(0, 1.9, 0);
  rack.add(shelfR);
  for (const x of [-2.4, 2.4]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 0.16), shelfMat);
    leg.position.set(x, 0.95, 0);
    rack.add(leg);
  }
  const miniGeo = new THREE.SphereGeometry(0.16, 12, 10);
  const eyeGeo = new THREE.SphereGeometry(0.03, 6, 6);
  const fills = [10, 10, 10, 4];
  fills.forEach((n, k) => {
    const x = -1.8 + k * 1.2;
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.45, 20, 1, true), tubeGlass);
    jar.position.set(x, 2.0 + 0.72, 0);
    rack.add(jar);
    if (n === 10) {
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.14, 20), steelDark);
      lid.position.set(x, 2.0 + 1.5, 0);
      rack.add(lid);
    }
    for (let m = 0; m < n; m++) {
      const mx = x + ((m % 3) - 1) * 0.24, my = 2.15 + Math.floor(m / 3) * 0.27, mz = ((m * 7) % 3 - 1) * 0.12;
      const mini = new THREE.Mesh(miniGeo, miniBody);
      mini.scale.set(1, 0.82, 0.9);
      mini.position.set(mx, my, mz);
      rack.add(mini);
      for (const ex of [-0.05, 0.05]) {
        const e = new THREE.Mesh(eyeGeo, ink);
        e.position.set(mx + ex, my + 0.02, mz + 0.14);
        rack.add(e);
      }
    }
  });
  group.add(rack);

  const crate = new THREE.Mesh(new RoundedBoxGeometry(2.4, 1.7, 1.6, 2, 0.08), new THREE.MeshStandardMaterial({ color: 0x2a2f35, roughness: 0.6, metalness: 0.5 }));
  crate.position.set(-15.3, FLOOR_Y + 0.85, 1.1);
  crate.castShadow = crate.receiveShadow = true;
  group.add(crate);

  return { group, rainTex, rainMat, skyMat, wallMat };
}
