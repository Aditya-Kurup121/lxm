import * as THREE from 'three';

/**
 * Original, generic blade geometry: a lofted aerofoil built in code, so there is no model file to download.
 * u runs root (0) to tip (1); x runs leading edge (0) to trailing edge (1).
 */
export const ROOT = 0.34;
export const TIP = 3.1;
export const LEADING_EDGE = 0.055;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const thickness = (x: number) => 5 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
const camber = (x: number, m = 0.045, p = 0.4) =>
  x < p ? (m / p ** 2) * (2 * p * x - x * x) : (m / (1 - p) ** 2) * (1 - 2 * p + 2 * p * x - x * x);

/** Planform of another rotor: propellers and turbine wheels reuse the same aerofoil. */
export type Plan = {
  root: number; tip: number; chord: number;
  /** Chord at the root as a share of the widest chord, where it is widest, and how much it narrows after that */
  narrow: number; peak: number; taper: number;
  /** Higher is a squarer tip */
  square: number;
  thick: [number, number]; twist: [number, number]; sweep: [number, number];
};

function station(u: number, p?: Plan) {
  if (p) return {
    chord: p.chord * (p.narrow + (1 - p.narrow) * smooth(0, p.peak, u) - p.taper * smooth(p.peak, 1, u)) * Math.sqrt(Math.max(0, 1 - Math.pow(u, p.square))),
    thick: mix(p.thick[0], p.thick[1], smooth(0, 0.5, u)),
    twist: mix(p.twist[0], p.twist[1], Math.pow(u, 0.75)),
    sweep: p.sweep[0] * Math.sin(u * 2.4) - p.sweep[1] * u * u,
    r: mix(p.root, p.tip, u),
  };
  return {
    chord: (0.24 + 0.62 * smooth(0, 0.42, u) - 0.36 * smooth(0.45, 1, u)) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 14))),
    thick: mix(0.34, 0.075, smooth(0, 0.45, u)),
    twist: mix(1.12, 0.36, Math.pow(u, 0.7)),
    sweep: 0.13 * Math.sin(u * 2.2) - 0.62 * Math.pow(u, 2.6),
    r: mix(ROOT, TIP, u),
  };
}

function point(u: number, x: number, side: number, flat: boolean, plan?: Plan): [number, number, number] {
  const s = station(u, plan);
  const y = (camber(x) + side * thickness(x) * s.thick) * s.chord;
  const cx = (x - 0.38) * s.chord;
  const twist = flat ? 0.12 + 0.35 * (1 - u) : s.twist;
  const t = cx * Math.cos(twist) - y * Math.sin(twist);
  const z = cx * Math.sin(twist) + y * Math.cos(twist);
  return [s.r * Math.cos(s.sweep) - t * Math.sin(s.sweep), s.r * Math.sin(s.sweep) + t * Math.cos(s.sweep), z];
}

type SheetOptions = {
  x0?: number; x1?: number; u0?: number; u1?: number;
  /** 1 = upper surface, -1 = lower surface */
  side?: 1 | -1;
  /** Fold around the leading edge instead of following one surface */
  wrap?: boolean;
  /** Relaxed twist, used when a blade is shown on its own */
  flat?: boolean;
  plan?: Plan;
  nu?: number; nx?: number;
};

export function bladeSheet({ x0 = 0, x1 = 1, u0 = 0, u1 = 1, side = 1, wrap = false, flat = false, plan, nu = 90, nx = 26 }: SheetOptions) {
  const position: number[] = [], uv: number[] = [], index: number[] = [];
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nx; j++) {
      const u = mix(u0, u1, i / nu) * 0.9995, q = j / nx;
      let x: number, sd: number = side;
      if (wrap) { const w = q * 2 - 1; sd = w < 0 ? -1 : 1; x = x1 * w * w; }
      else x = mix(x0, x1, x0 === 0 ? q * q : q);
      const s = station(u, plan);
      position.push(...point(u, x, sd, flat, plan));
      uv.push((x - 0.38) * s.chord * sd, s.r);
    }
  }
  const w = nx + 1;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nx; j++) {
    const a = i * w + j;
    index.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Honeycomb walls trimmed to the inside of the blade. */
export function honeycomb(cell = 0.036) {
  const position: number[] = [], index: number[] = [];
  const inside = (r: number, t: number): [number, number] | null => {
    const u = (r - ROOT) / (TIP - ROOT);
    if (u < 0.05 || u > 0.965) return null;
    const x = t / station(u).chord + 0.38;
    return x > 0.09 && x < 0.9 ? [u, x] : null;
  };
  const wall = (p: number[], q: number[]) => {
    const a = inside(p[0], p[1]), b = inside(q[0], q[1]);
    if (!a || !b) return;
    const n = position.length / 3;
    position.push(...point(a[0], a[1], 1, true), ...point(b[0], b[1], 1, true), ...point(b[0], b[1], -1, true), ...point(a[0], a[1], -1, true));
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  const h = cell * Math.sqrt(3);
  for (let i = 0, x = 0.2; x < 3.2; i++, x += 1.5 * cell) {
    for (let y = -0.6 + (i % 2 ? h / 2 : 0); y < 0.8; y += h) {
      const v = (k: number) => [x + cell * Math.cos((k * Math.PI) / 3), y + cell * Math.sin((k * Math.PI) / 3)];
      wall(v(0), v(1)); wall(v(1), v(2)); wall(v(2), v(3));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Surface of revolution around the rotor axis (z). */
export function turned(points: [number, number][], segments = 96) {
  const g = new THREE.LatheGeometry(points.map(([r, z]) => new THREE.Vector2(r, z)), segments);
  g.rotateX(Math.PI / 2);
  return g;
}
