import * as THREE from 'three';
import type { Plan } from './blade';

/** Original, generic shapes built in code for the capability scene. None of them copies a real product. */
export const PROPELLER: Plan = { root: 0.3, tip: 1.75, chord: 1.35, narrow: 0.42, peak: 0.62, taper: 0.45, square: 5, thick: [0.2, 0.05], twist: [1.0, 0.45], sweep: [0.25, 0.95] };
export const FAN: Plan = { root: 0.45, tip: 2, chord: 0.78, narrow: 0.5, peak: 0.75, taper: 0.1, square: 40, thick: [0.12, 0.04], twist: [0.75, 0.95], sweep: [0.16, 0.16] };
export const TURBINE: Plan = { root: 1.12, tip: 1.78, chord: 0.36, narrow: 0.86, peak: 0.4, taper: 0.16, square: 60, thick: [0.2, 0.1], twist: [0.55, 1.0], sweep: [0, 0.02] };

const geometry = (position: number[], index: number[], uv?: number[]) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
};

/** Hull along x, bow at +x, waterline at y = 0. Flat bottomed sections with a knuckle, flared at the bow. */
export function hull() {
  const position: number[] = [], index: number[] = [], stations = 48, row = 9;
  for (let i = 0; i <= stations; i++) {
    const t = i / stations, fine = Math.max(0, (t - 0.5) / 0.5);
    const deck = 0.3 * (1 - Math.pow(fine, 2.6)) * (0.88 + 0.12 * Math.min(1, t * 4));
    const water = 0.27 * (1 - Math.pow(fine, 1.5)) * (0.85 + 0.15 * Math.min(1, t * 4));
    const height = 0.26 + 0.13 * fine * fine, side: [number, number][] = [[deck, height], [(deck + water) / 2 + 0.035 * (1 - fine), height * 0.42], [water, 0], [water * 0.75, -0.13]];
    // The stem rakes forward: higher points reach further.
    const at = (y: number) => -2 + 3.75 * t + fine * fine * 0.55 * (y / 0.39);
    [...side.map(([z, y]) => [at(y), y, z]), [at(-0.18), -0.18, 0], ...[...side].reverse().map(([z, y]) => [at(y), y, -z])].forEach((p) => position.push(...p));
  }
  // Every strip gets its own vertices: smooth along the hull, crisp at the knuckles. The last strip closes the deck.
  const strips: number[] = [];
  const copy = (n: number) => strips.push(position[n * 3], position[n * 3 + 1], position[n * 3 + 2]);
  for (let j = 0; j < row; j++) for (let i = 0; i <= stations; i++) {
    const n = strips.length / 3;
    copy(i * row + j); copy(i * row + ((j + 1) % row));
    if (i < stations) index.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  }
  const transom = strips.length / 3;
  for (let j = 0; j < row; j++) copy(j);
  for (let j = 1; j < row - 1; j++) index.push(transom, transom + j, transom + j + 1);
  return geometry(strips, index);
}

/** A block with sloping faces: [x from, x to, half width] at the bottom and at the top. */
export function block(y0: number, y1: number, low: [number, number, number], high: [number, number, number]) {
  const ring = ([a, b, w]: [number, number, number], y: number) => [a, y, w, b, y, w, b, y, -w, a, y, -w];
  const g = geometry([...ring(low, y0), ...ring(high, y1)], [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7, 4, 5, 6, 4, 6, 7]).toNonIndexed();
  g.computeVertexNormals();
  return g;
}

/** Flat sheet with weave-ready texture coordinates; x runs from the left edge of the panel. */
export function sheet(length: number, depth: number, thick: number) {
  const g = new THREE.BoxGeometry(length, thick, depth);
  g.translate(length / 2, thick / 2, 0);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + p.getY(i), p.getZ(i) + p.getY(i));
  return g;
}

/** Upright honeycomb walls filling a rectangle. */
export function comb(length: number, depth: number, height: number, cell: number) {
  const position: number[] = [], index: number[] = [], h = cell * Math.sqrt(3), half = depth / 2;
  const wall = (p: number[], q: number[]) => {
    if (Math.min(p[0], q[0]) < 0 || Math.max(p[0], q[0]) > length || Math.max(Math.abs(p[1]), Math.abs(q[1])) > half) return;
    const n = position.length / 3;
    position.push(p[0], 0, p[1], q[0], 0, q[1], q[0], height, q[1], p[0], height, p[1]);
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  for (let i = 0, x = 0; x < length + cell; i++, x += 1.5 * cell) for (let y = -half - (i % 2 ? h / 2 : 0); y < half + h; y += h) {
    const v = (k: number) => [x + cell * Math.cos((k * Math.PI) / 3), y + cell * Math.sin((k * Math.PI) / 3)];
    wall(v(0), v(1)); wall(v(1), v(2)); wall(v(2), v(3));
  }
  return geometry(position, index);
}
