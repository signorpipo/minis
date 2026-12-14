// Minis: soft white blobs with two foot nubs, a hair tuft and dot eyes. No outline, no glow.
import * as THREE from 'three/webgpu';
import { color, dot, float, mix, normalView, positionViewDirection, pow, saturate } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { MiniState } from './config';

const RX = 0.4, RY = 0.36, RZ = 0.32, NUB = 0.07;

function whiteMaterial(tint: string, panic = false) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.72 });
  const facing = saturate(dot(normalView, positionViewDirection));
  const edge = pow(float(1).sub(facing), 1.6);
  // warm in the soft shadows, never a glow
  m.colorNode = panic ? mix(color(tint), color('#ff7a5a'), edge.mul(0.85)) : color(tint);
  m.emissiveNode = panic ? color('#ff5a3d').mul(edge.mul(0.55)) : color('#ffe9d6').mul(0.05);
  return m;
}

const mats = {
  white: whiteMaterial('#fbfaf7'),
  old: whiteMaterial('#c9ced2'),
  panic: whiteMaterial('#fff6f2', true),
  eye: new THREE.MeshStandardNodeMaterial({ color: '#1d1d1d', roughness: 0.35 }),
  bubble: new THREE.MeshPhysicalNodeMaterial({ color: '#e7f6ff', roughness: 0.1, transparent: true, opacity: 0.55 }),
  sweat: new THREE.MeshStandardNodeMaterial({ color: '#bfe8ff', roughness: 0.2 }),
};

function bodyGeometry(wide: number, flat: number) {
  const body = new THREE.SphereGeometry(1, 28, 20);
  body.scale(RX * wide, RY * flat, RZ);
  body.translate(0, RY * flat + NUB, 0);
  const nubL = new THREE.SphereGeometry(1, 12, 8);
  nubL.scale(0.12 * wide, 0.06, 0.1);
  nubL.translate(-RX * wide * 0.45, NUB * 0.7, 0.04);
  const nubR = nubL.clone();
  nubR.translate(RX * wide * 0.9, 0, 0);
  return mergeGeometries([body, nubL, nubR]);
}

function tuftGeometry(upright: boolean) {
  const parts: THREE.BufferGeometry[] = [];
  for (const a of [-0.55, 0, 0.55]) {
    const g = new THREE.CapsuleGeometry(0.028, 0.13, 4, 8);
    g.translate(0, 0.08, 0);
    g.rotateZ(upright ? a * 0.25 : a);
    parts.push(g);
  }
  return mergeGeometries(parts);
}

function eyesGeometry(wide: number) {
  const l = new THREE.SphereGeometry(0.045, 12, 8);
  l.scale(1, 1.15, 0.5);
  l.translate(-RX * wide * 0.32, 0, 0);
  const r = l.clone();
  r.translate(RX * wide * 0.64, 0, 0);
  return mergeGeometries([l, r]);
}

export interface Mini {
  group: THREE.Group;
  update(t: number): void;
}

export function makeMini(x: number, floor: number, z: number, state: MiniState, seed: number): Mini {
  const wide = state === 'platform' ? 1.18 : state === 'collected' ? 0.8 : 1;
  const flat = state === 'platform' ? 0.72 : state === 'sleep' ? 0.85 : state === 'collected' ? 1.3 : 1;
  const group = new THREE.Group();
  group.position.set(x, floor, z);
  const mat = state === 'old' ? mats.old : state === 'panic' ? mats.panic : mats.white;

  const body = new THREE.Mesh(bodyGeometry(wide, flat), mat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const top = RY * flat * 2 + NUB;
  const tuft = new THREE.Mesh(tuftGeometry(state === 'panic'), mat);
  tuft.position.set(0, top - 0.03, 0);
  if (state === 'platform') tuft.scale.set(1.3, 0.45, 1);
  if (state === 'old') tuft.rotation.z = 0.5;
  group.add(tuft);

  const eyeY = RY * flat + NUB + RY * flat * (state === 'platform' ? 0.35 : 0.1);
  const eyes = new THREE.Mesh(eyesGeometry(wide), mats.eye);
  eyes.position.set(0, eyeY, RZ * 0.93);
  if (state === 'sleep') eyes.scale.y = 0.18;
  group.add(eyes);

  let bubble: THREE.Mesh | undefined;
  if (state === 'sleep') {
    bubble = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), mats.bubble);
    bubble.position.set(RX * 0.35, RY * flat * 0.7 + NUB, RZ * 0.95);
    group.add(bubble);
  }
  if (state === 'panic') {
    for (const [sx, sy] of [[1, 1.6], [-1.1, 1.1]]) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mats.sweat);
      drop.scale.set(0.8, 1.3, 0.8);
      drop.position.set(sx * RX * 1.05, RY * sy, 0.1);
      group.add(drop);
    }
  }
  if (state === 'collected') {
    group.rotation.z = 0.35; // stretched toward the left intake
    group.position.x -= 0.12;
  }

  const phase = seed * 1.7;
  const blinkAt = 2.5 + (seed % 3);
  return {
    group,
    update(t) {
      const s = Math.sin(t * 3.2 + phase);
      if (state === 'walk' || state === 'old' || state === 'collected') {
        body.scale.set(1 - s * 0.03, 1 + s * 0.04, 1);
        tuft.rotation.z = Math.sin(t * 2.1 + phase) * 0.15 + (state === 'old' ? 0.5 : 0);
      }
      if (state === 'panic') group.position.x = x + Math.sin(t * 40 + phase) * 0.015;
      if (state === 'platform') body.scale.set(1, 1 + Math.sin(t * 1.4 + phase) * 0.015, 1);
      if (bubble) bubble.scale.setScalar(0.7 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.3)));
      if (state !== 'sleep') {
        const b = (t + phase) % blinkAt;
        eyes.scale.y = b < 0.12 ? 0.15 : 1;
      }
    },
  };
}

export function makeStone(x: number, floor: number, z: number) {
  const g = new THREE.Group();
  const stone = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 16).scale(0.38, 0.3, 0.3).translate(0, 0.3, 0),
    new THREE.MeshStandardNodeMaterial({ color: '#9a9ea1', roughness: 0.9 }),
  );
  stone.castShadow = true;
  const eyes = new THREE.Mesh(eyesGeometry(0.95), new THREE.MeshStandardNodeMaterial({ color: '#5d6266', roughness: 0.9 }));
  eyes.position.set(0, 0.34, 0.27);
  g.add(stone, eyes);
  g.position.set(x, floor, z);
  return g;
}
