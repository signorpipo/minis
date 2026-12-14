// The board's contents: fused jelly bodies, eggs, the falling piece, Minis and a stone.
import * as THREE from 'three/webgpu';
import { color, float, length, smoothstep, uv } from 'three/tsl';
import {
  BODY_COLOR, COLORS, EGGS, FALLING, FORMING_EGGS, GRID, GRID_TOP_ROW, MINIS, POPPABLE, SEVENTH, STONE, type GelColor,
} from './config';
import { JELLY_FRONT, bodyGeometry, jellyMaterial } from './jelly';
import { type Mini, makeMini, makeStone } from './minis';

type Cell = [number, number];

export const seventhColor = { value: SEVENTH.periwinkle as string };

export function buildBoard() {
  const group = new THREE.Group();

  // cells per body
  const cellsOf: Record<string, Cell[]> = {};
  GRID.forEach((line, i) => {
    const r = GRID_TOP_ROW - i;
    [...line].forEach((ch, c) => {
      if (ch !== '.') (cellsOf[ch] ??= []).push([c, r]);
    });
  });

  const mats = new Map<string, ReturnType<typeof jellyMaterial>>();
  const matFor = (gel: GelColor, poppable: boolean) => {
    const k = gel + (poppable ? '!' : '');
    let m = mats.get(k);
    if (!m) {
      const hex = gel === 'seventh' ? seventhColor.value : COLORS[gel];
      m = jellyMaterial(hex, { poppable, debris: gel === 'debris' });
      mats.set(k, m);
    }
    return m;
  };
  const seventhMats: ReturnType<typeof jellyMaterial>[] = [];

  for (const [id, cells] of Object.entries(cellsOf)) {
    const gel = BODY_COLOR[id];
    const m = matFor(gel, id === POPPABLE);
    if (gel === 'seventh' && !seventhMats.includes(m)) seventhMats.push(m);
    const mesh = new THREE.Mesh(bodyGeometry(cells), m.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // falling T, slightly stretched
  const t = new THREE.Mesh(bodyGeometry(FALLING), matFor('lilac', false).material);
  t.castShadow = true;
  t.scale.y = 1.05;
  t.position.y = -11 * 0.05;
  group.add(t);

  // eggs: amber, glowing, sticking slightly out of the front of the jelly; one instanced mesh
  const eggMat = new THREE.MeshPhysicalNodeMaterial({ color: '#ffd27a', roughness: 0.2, clearcoat: 1, emissive: '#ffb02e', emissiveIntensity: 1.6 });
  const eggs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 18).scale(0.2, 0.27, 0.2), eggMat, EGGS.length);
  const embryoMat = new THREE.MeshStandardNodeMaterial({ color: '#b86a12', roughness: 0.6, transparent: true, opacity: 0.55 });
  const embryos = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10).scale(0.05, 0.07, 0.03), embryoMat, EGGS.length);
  const m4 = new THREE.Matrix4();
  EGGS.forEach(([c, r], i) => {
    eggs.setMatrixAt(i, m4.makeTranslation(c + 0.5, r + 0.5, JELLY_FRONT - 0.1));
    embryos.setMatrixAt(i, m4.makeTranslation(c + 0.53, r + 0.47, JELLY_FRONT + 0.095));
  });
  const forming = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.06, 10, 8),
    new THREE.MeshStandardNodeMaterial({ color: COLORS.egg, emissive: COLORS.egg, emissiveIntensity: 0.5, transparent: true, opacity: 0.7 }),
    FORMING_EGGS.length,
  );
  FORMING_EGGS.forEach(([c, r], i) => forming.setMatrixAt(i, m4.makeTranslation(c + 0.5, r + 0.5, JELLY_FRONT + 0.01)));
  group.add(eggs, embryos, forming);

  // Minis and their soft contact shadows (one instanced, transparent disc)
  const minis: Mini[] = MINIS.map(([c, floor, state], i) => {
    const m = makeMini(c + 0.5, floor + 0.02, 0, state, i);
    group.add(m.group);
    return m;
  });
  const blobMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  blobMat.colorNode = color('#0c2e33');
  blobMat.opacityNode = smoothstep(0.5, 0.1, length(uv().sub(0.5))).mul(float(0.45));
  const spots = MINIS.filter(([, , s]) => s !== 'collected');
  const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.95, 0.5).rotateX(-Math.PI / 2), blobMat, spots.length + 1);
  spots.forEach(([c, floor], i) => blobs.setMatrixAt(i, m4.makeTranslation(c + 0.5, floor + 0.03, 0)));
  blobs.setMatrixAt(spots.length, m4.makeTranslation(STONE[0] + 0.5, STONE[1] + 0.03, 0));
  group.add(blobs);
  group.add(makeStone(STONE[0] + 0.5, STONE[1], 0));

  return {
    group,
    minis,
    setSeventh(hex: string) {
      seventhColor.value = hex;
      for (const m of seventhMats) m.base.value.set(hex);
    },
  };
}
