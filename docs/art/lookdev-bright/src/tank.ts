// The tank, its intakes, the injector and the pedestal, built from rounded code shapes.
import * as THREE from 'three/webgpu';
import { color, float, mix, uniform, uv, vec3 } from 'three/tsl';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLORS, COLS, FRAME_BOTTOM, FRAME_SIDE, FRAME_TOP, INTAKE_ROW, ROWS, TANK_AQUA, TANK_TEAL } from './config';

const satin = (hex: string, rough = 0.55) => new THREE.MeshStandardNodeMaterial({ color: hex, roughness: rough, metalness: 0 });
const brass = new THREE.MeshStandardNodeMaterial({ color: COLORS.brass, roughness: 0.35, metalness: 0.85 });

function box(w: number, h: number, d: number, r: number, x: number, y: number, z: number) {
  const g = new RoundedBoxGeometry(w, h, d, 4, r);
  g.translate(x, y, z);
  return g;
}

/** 0 = aqua (decided), 1 = teal (old), driven by a slider. */
export const tankColorMix = uniform(0);

export function buildTank(): { group: THREE.Group; fans: THREE.Object3D[] } {
  const group = new THREE.Group();
  const W = COLS, H = ROWS, fs = FRAME_SIDE;

  // Back of the tank: lighter aqua deepening toward the bottom, with its own inner light.
  const backMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.9 });
  const top = mix(color(TANK_AQUA.top), color(TANK_TEAL.top), tankColorMix);
  const bottom = mix(color(TANK_AQUA.bottom), color(TANK_TEAL.bottom), tankColorMix);
  const grad = mix(bottom, top, uv().y.pow(1.2));
  backMat.colorNode = grad;
  backMat.emissiveNode = grad.mul(0.55);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.2, H + 0.2), backMat);
  back.position.set(W / 2, H / 2, -0.62);
  back.receiveShadow = true;
  group.add(back);

  // Side walls inside (soft, same gradient) so the board feels like a box.
  const sw = fs + 0.15, totalH = H + FRAME_TOP + FRAME_BOTTOM, cy = H / 2 + (FRAME_TOP - FRAME_BOTTOM) / 2;
  const frameGeo = mergeGeometries([
    box(sw, totalH, 1.9, 0.3, -sw / 2, cy, -0.1),
    box(sw, totalH, 1.9, 0.3, W + sw / 2, cy, -0.1),
    box(W + 2 * sw, FRAME_TOP, 1.9, 0.3, W / 2, H + FRAME_TOP / 2, -0.1),
    box(W + 2 * sw, FRAME_BOTTOM, 1.9, 0.3, W / 2, -FRAME_BOTTOM / 2, -0.1),
    box(W + 2 * sw, totalH, 0.3, 0.12, W / 2, cy, -0.9),
  ]);
  const frame = new THREE.Mesh(frameGeo, satin(COLORS.frame));
  frame.castShadow = true;
  frame.receiveShadow = true;
  group.add(frame);

  // Cream trim around the window of the board.
  const t = 0.16;
  const trim = new THREE.Mesh(
    mergeGeometries([
      box(t, H + 2 * t, 0.25, 0.07, -t / 2, H / 2, 0.86),
      box(t, H + 2 * t, 0.25, 0.07, W + t / 2, H / 2, 0.86),
      box(W + 2 * t, t, 0.25, 0.07, W / 2, H + t / 2, 0.86),
      box(W + 2 * t, t, 0.25, 0.07, W / 2, -t / 2, 0.86),
    ]),
    satin(COLORS.cream, 0.6),
  );
  trim.castShadow = true;
  group.add(trim);

  // Rivets: one instanced mesh.
  const rivetPos: [number, number][] = [];
  for (let i = 0; i < 7; i++) {
    const y = -0.4 + i * 2.45;
    rivetPos.push([-fs / 2, y], [W + fs / 2, y]);
  }
  const rivets = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 10, 8), satin('#dfe7ec', 0.4), rivetPos.length);
  const m4 = new THREE.Matrix4();
  rivetPos.forEach(([x, y], i) => rivets.setMatrixAt(i, m4.makeTranslation(x, y, 0.87)));
  group.add(rivets);

  // Glass: barely there, two soft diagonal streaks.
  const glassMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  const u = uv();
  const d = u.x.add(u.y.mul(0.35));
  const streak = float(0).add(d.sub(0.22).abs().mul(-40).add(1).max(0).mul(0.09))
    .add(d.sub(0.34).abs().mul(-90).add(1).max(0).mul(0.06));
  glassMat.colorNode = vec3(1, 1, 1);
  glassMat.opacityNode = streak.add(0.015);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(W, H), glassMat);
  glass.position.set(W / 2, H / 2, 0.8);
  group.add(glass);

  // Intakes.
  const iy = INTAKE_ROW + 0.5;
  const fans: THREE.Object3D[] = [];
  const ringGeo = new THREE.TorusGeometry(0.72, 0.17, 14, 40);
  const ringMat = satin(COLORS.cream, 0.5);
  const intake = (x: number, open: boolean) => {
    const g = new THREE.Group();
    g.position.set(x, iy, 1.0);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.castShadow = true;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.6, 32),
      new THREE.MeshStandardNodeMaterial({ color: open ? COLORS.intakeOpen : COLORS.danger, emissive: open ? COLORS.intakeOpen : COLORS.danger, emissiveIntensity: 1.4 }),
    );
    disc.position.z = -0.02;
    g.add(ring, disc);
    if (open) {
      const fan = new THREE.Group();
      const bladeGeo = new THREE.SphereGeometry(1, 12, 8).scale(0.11, 0.26, 0.03).translate(0, 0.27, 0);
      const bladeMat = new THREE.MeshStandardNodeMaterial({ color: '#e8fbff', roughness: 0.3 });
      const blades = mergeGeometries([0, 1, 2, 3, 4].map((i) => bladeGeo.clone().rotateZ((i * Math.PI * 2) / 5)));
      fan.add(new THREE.Mesh(blades, bladeMat));
      fan.position.z = 0.03;
      g.add(fan);
      fans.push(fan);
    } else {
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(0, 0.6);
      bladeShape.absarc(0, 0, 0.6, Math.PI / 2, Math.PI / 2 - Math.PI / 3, true);
      bladeShape.lineTo(0.05, 0.14);
      bladeShape.closePath();
      const blades = mergeGeometries(
        [0, 1, 2, 3, 4, 5].map((i) => new THREE.ShapeGeometry(bladeShape, 8).rotateZ((i * Math.PI) / 3)),
      );
      const iris = new THREE.Mesh(blades, satin('#9fb0bc', 0.45));
      iris.position.z = 0.01;
      g.add(iris);
    }
    // three countdown bulbs on the post under the intake
    for (let i = 0; i < 3; i++) {
      const lit = open || i === 0;
      const hex = open ? COLORS.intakeOpen : COLORS.danger;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 14, 10),
        lit ? new THREE.MeshStandardNodeMaterial({ color: hex, emissive: hex, emissiveIntensity: 1.6 }) : satin('#7d878d', 0.4),
      );
      bulb.position.set(0, -1.35 - i * 0.55, 0);
      g.add(bulb);
    }
    group.add(g);
  };
  intake(-fs / 2 - 0.08, true);
  intake(W + fs / 2 + 0.08, false);

  // Injector on top, with the next piece (pink L).
  const inj = new THREE.Group();
  inj.position.set(W / 2, H + FRAME_TOP + 0.55, 0.2);
  const cap = satin(COLORS.cream, 0.5);
  inj.add(
    new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.28, 32).translate(0, 0.78, 0), cap),
    new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.28, 32).translate(0, -0.6, 0), cap),
  );
  const nextMat = new THREE.MeshPhysicalNodeMaterial({ color: COLORS.pink, roughness: 0.3, clearcoat: 1, emissive: COLORS.pink, emissiveIntensity: 0.18 });
  const nextGeo = mergeGeometries([[0, 0], [0, 1], [0, 2], [1, 0]].map(([c, r]) => new RoundedBoxGeometry(0.3, 0.3, 0.3, 2, 0.08).translate(-0.15 + c * 0.32, -0.32 + r * 0.32, 0)));
  inj.add(new THREE.Mesh(nextGeo, nextMat));
  const tubeGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 1.12, 32, 1, true).translate(0, 0.09, 0),
    new THREE.MeshPhysicalNodeMaterial({ color: '#e9f3f7', roughness: 0.08, transparent: true, opacity: 0.28, depthWrite: false }),
  );
  inj.add(tubeGlass);
  group.add(inj);

  // Pedestal with lit readouts.
  const ped = new THREE.Group();
  ped.position.set(W / 2, -FRAME_BOTTOM - 1.0, 0.25);
  const pedBody = new THREE.Mesh(box(W + 2 * fs + 0.9, 1.75, 2.3, 0.45, 0, 0, 0), satin('#9fb3c2'));
  pedBody.castShadow = true;
  pedBody.receiveShadow = true;
  ped.add(pedBody);
  ped.add(new THREE.Mesh(box(W + 2 * fs + 0.95, 0.18, 2.35, 0.08, 0, 0.84, 0), satin(COLORS.cream, 0.5)));
  const gauge = (x: number, v: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.1, 1.16);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 32).rotateX(Math.PI / 2), satin('#e3d6bf', 0.4)));
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshStandardNodeMaterial({ color: '#f7f1e6', emissive: '#f7f1e6', emissiveIntensity: 0.35 }));
    face.position.z = 0.07;
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.02).translate(0, 0.16, 0), satin('#3b4a52', 0.4));
    needle.position.z = 0.09;
    needle.rotation.z = (1 - v * 2) * 2.1;
    g.add(face, needle);
    ped.add(g);
  };
  gauge(-3.6, 0.45);
  gauge(2.9, 0.62);
  // score digits on a canvas texture
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 160;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(0, 0, 512, 160);
  drawDigits(ctx, '0039');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.82), new THREE.MeshBasicNodeMaterial({ map: tex }));
  screen.position.set(-0.2, 0.18, 1.16);
  ped.add(screen);
  ped.add(new THREE.Mesh(box(0.6, 0.5, 0.12, 0.08, -2.2, 0.15, 1.12), satin('#dfe6ea', 0.5)));
  const lever = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.3, 4, 8).rotateZ(-0.5).translate(-2.12, 0.28, 1.22), brass);
  ped.add(lever);
  group.add(ped);

  return { group, fans };
}

function drawDigits(ctx: CanvasRenderingContext2D, s: string) {
  const SEG: Record<string, string> = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcfgd' };
  const w = 70, h = 112, t = 12;
  [...s].forEach((d, i) => {
    const x = 50 + i * 110, y = 24;
    const P: Record<string, number[]> = {
      a: [x + t, y, w - 2 * t, t], g: [x + t, y + h / 2 - t / 2, w - 2 * t, t], d: [x + t, y + h - t, w - 2 * t, t],
      f: [x, y + t, t, h / 2 - t], b: [x + w - t, y + t, t, h / 2 - t], e: [x, y + h / 2 + t / 2, t, h / 2 - t * 1.5], c: [x + w - t, y + h / 2 + t / 2, t, h / 2 - t * 1.5],
    };
    for (const [k, r] of Object.entries(P)) {
      const on = SEG[d].includes(k);
      ctx.fillStyle = on ? COLORS.digits : '#4d3a26';
      ctx.shadowColor = on ? COLORS.digits : 'transparent';
      ctx.shadowBlur = on ? 18 : 0;
      ctx.fillRect(r[0], r[1], r[2], r[3]);
    }
  });
}

export function buildRoomShell(): THREE.Group {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), satin(COLORS.wall, 0.95));
  wall.position.set(5, 8, -1.6);
  wall.receiveShadow = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 20), satin(COLORS.floor, 0.9));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(5, -FRAME_BOTTOM - 1.9, 6);
  floor.receiveShadow = true;
  g.add(wall, floor);
  return g;
}
