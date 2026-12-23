// Fused jelly bodies: one rounded, bevelled shape per body, traced from its cells.
import * as THREE from 'three/webgpu';
import {
  color, dot, float, fract, length, mix, normalView, positionViewDirection, positionWorld,
  pow, saturate, smoothstep, uniform, vec2,
} from 'three/tsl';

type Cell = [number, number];
type Pt = [number, number];

const INSET = 0.07; // gap to neighbouring bodies, per side
const BEVEL = 0.16; // rounded front edge
const CORNER = 0.2; // 2D corner rounding
export const JELLY_DEPTH = 0.42; // flat part of the extrusion
export const JELLY_FRONT = JELLY_DEPTH / 2 + BEVEL; // z of the front face

/** Trace the outline loops of a set of grid cells. Interior is always on the left. */
function traceLoops(cells: Cell[]): Pt[][] {
  const key = (a: Pt, b: Pt) => `${a[0]},${a[1]}>${b[0]},${b[1]}`;
  const edges = new Map<string, [Pt, Pt]>();
  for (const [x, y] of cells) {
    const quad: Pt[] = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
    for (let i = 0; i < 4; i++) {
      const a = quad[i], b = quad[(i + 1) % 4];
      const back = key(b, a);
      if (edges.has(back)) edges.delete(back);
      else edges.set(key(a, b), [a, b]);
    }
  }
  const byStart = new Map<string, [Pt, Pt][]>();
  for (const e of edges.values()) {
    const k = `${e[0][0]},${e[0][1]}`;
    const list = byStart.get(k) ?? [];
    list.push(e);
    byStart.set(k, list);
  }
  const loops: Pt[][] = [];
  const used = new Set<[Pt, Pt]>();
  for (const start of edges.values()) {
    if (used.has(start)) continue;
    const loop: Pt[] = [];
    let e = start;
    while (!used.has(e)) {
      used.add(e);
      loop.push(e[0]);
      const next = (byStart.get(`${e[1][0]},${e[1][1]}`) ?? []).filter((n) => !used.has(n));
      if (next.length === 0) break;
      e = next[0];
    }
    loops.push(loop);
  }
  // Drop points in the middle of straight runs.
  return loops.map((loop) =>
    loop.filter((p, i) => {
      const a = loop[(i - 1 + loop.length) % loop.length], b = loop[(i + 1) % loop.length];
      return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) !== 0;
    }),
  );
}

/** Move every corner of a rectilinear loop inward by d (interior on the left of each edge). */
function insetLoop(loop: Pt[], d: number): Pt[] {
  const n = loop.length;
  return loop.map((p, i) => {
    const a = loop[(i - 1 + n) % n], b = loop[(i + 1) % n];
    const din = [Math.sign(p[0] - a[0]), Math.sign(p[1] - a[1])];
    const dout = [Math.sign(b[0] - p[0]), Math.sign(b[1] - p[1])];
    // inward normal is the edge direction turned left
    return [p[0] + d * (-din[1] - dout[1]), p[1] + d * (din[0] + dout[0])] as Pt;
  });
}

function signedArea(loop: Pt[]) {
  let s = 0;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i], b = loop[(i + 1) % loop.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}

function roundedPath(loop: Pt[], path: THREE.Path) {
  const n = loop.length;
  const toward = (p: Pt, q: Pt, r: number): Pt => {
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
    const t = Math.min(r, len / 2) / len;
    return [p[0] + dx * t, p[1] + dy * t];
  };
  for (let i = 0; i < n; i++) {
    const p = loop[i], a = loop[(i - 1 + n) % n], b = loop[(i + 1) % n];
    const s = toward(p, a, CORNER), e = toward(p, b, CORNER);
    if (i === 0) path.moveTo(s[0], s[1]);
    else path.lineTo(s[0], s[1]);
    path.quadraticCurveTo(p[0], p[1], e[0], e[1]);
  }
  path.closePath();
}

export function bodyGeometry(cells: Cell[]): THREE.BufferGeometry {
  const loops = traceLoops(cells).map((l) => insetLoop(l, INSET + BEVEL));
  const outer = loops.filter((l) => signedArea(l) > 0);
  const holes = loops.filter((l) => signedArea(l) <= 0);
  const shapes = outer.map((l) => {
    const shape = new THREE.Shape();
    roundedPath(l, shape);
    for (const h of holes) {
      const path = new THREE.Path();
      roundedPath(h, path);
      shape.holes.push(path);
    }
    return shape;
  });
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth: JELLY_DEPTH,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 5,
    curveSegments: 6,
  });
  geo.translate(0, 0, -JELLY_DEPTH / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Shared uniforms the page's sliders drive. */
export const jellyUniforms = {
  cellLight: uniform(0.5), // light per cell, 0..1
};

/**
 * Jelly that looks translucent but is opaque: a soft inner glow, a light rim in its own colour,
 * a glossy clearcoat and a soft light in each cell so cells can be counted.
 */
export function jellyMaterial(hex: string, opts: { poppable?: boolean; debris?: boolean } = {}) {
  const base = uniform(new THREE.Color(hex));
  const m = new THREE.MeshPhysicalNodeMaterial({
    roughness: opts.debris ? 0.55 : 0.3,
    clearcoat: opts.debris ? 0.2 : 1,
    clearcoatRoughness: 0.1,
  });
  const facing = saturate(dot(normalView, positionViewDirection));
  const rim = pow(float(1).sub(facing), 2.5);
  const q = fract(vec2(positionWorld.x, positionWorld.y)).sub(0.5);
  const cell = smoothstep(0.5, 0.06, length(q));
  const light = mix(color(base), color('#ffffff'), 0.25);
  m.colorNode = color(base);
  const inner = opts.debris ? 0.05 : opts.poppable ? 0.34 : 0.2;
  const cellK = opts.debris ? 0.04 : opts.poppable ? 0.3 : 0.2;
  const rimK = opts.poppable ? 0.7 : 0.18;
  m.emissiveNode = color(base).mul(inner)
    .add(light.mul(cell.mul(jellyUniforms.cellLight).mul(cellK * 2)))
    .add(light.mul(rim.mul(rimK)));
  return { material: m, base };
}
