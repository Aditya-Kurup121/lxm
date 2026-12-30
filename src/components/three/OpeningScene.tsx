import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Stage, { Studio, isStill } from './Stage';

/**
 * One crystal lattice shared by the first two sections. Beside the headline, atoms break away from one corner.
 * Scrolling scatters the lattice, carries it down the page and puts it back together beside "Material intelligence".
 * The two resting places are the [data-slot] elements, so layout stays in the markup.
 */
const N = 4, GAP = 0.78, REACH = 2.25;
const ease = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);
/** Repeatable scatter, so every visit looks the same. */
const noise = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };

/** Bright metal against the dark first page, darker against the pale second one. */
const TONES = {
  base: [new THREE.Color('#e6edf2'), new THREE.Color('#5c6b77')],
  added: [new THREE.Color('#5cc3f5'), new THREE.Color('#4b91b9')],
  bonds: [new THREE.Color('#c3d2de'), new THREE.Color('#98a4ad')],
};

function Lattice() {
  const group = useRef<THREE.Group>(null), base = useRef<THREE.InstancedMesh>(null), added = useRef<THREE.InstancedMesh>(null), bonds = useRef<THREE.InstancedMesh>(null);
  const { camera, size, gl } = useThree();
  const state = useRef({ t: -1, built: isStill() ? 1 : 0, x: 0, y: 0 }), pointer = useRef({ x: 0, y: 0 });
  const slots = useRef<HTMLElement[]>([]);

  const { atoms, links, counts } = useMemo(() => {
    const at = (n: number) => (n - (N - 1) / 2) * GAP;
    const counts = [0, 0];
    const atoms = Array.from({ length: N ** 3 }, (_, i) => {
      const x = i % N, y = Math.floor(i / N) % N, z = Math.floor(i / N / N);
      const extra = (x + 2 * y + 3 * z) % 7 === 0;
      // How far into the breaking corner this atom sits: 0 stays put, 1 leaves first.
      const loose = Math.max(0, (x + y + z - (3 * N - 3) * 0.6) / ((3 * N - 3) * 0.4));
      return {
        x, y, z, extra, slot: counts[extra ? 1 : 0]++, home: new THREE.Vector3(at(x), at(y), at(z)), now: new THREE.Vector3(),
        away: new THREE.Vector3(1 + noise(i, 5) * 0.55, 0.95 + noise(i, 6) * 0.6, 0.55 + noise(i, 7) * 0.7).multiplyScalar(Math.pow(loose, 1.35) * 0.95),
        burst: new THREE.Vector3(noise(i, 1), noise(i, 2), noise(i, 3)).multiplyScalar(2.3),
      };
    });
    const links: [number, number][] = [];
    atoms.forEach((a, i) => { if (a.x < N - 1) links.push([i, i + 1]); if (a.y < N - 1) links.push([i, i + N]); if (a.z < N - 1) links.push([i, i + N * N]); });
    return { atoms, links, counts };
  }, []);

  /** corner: how open the breaking corner is. burst: how scattered everything is. grain: atom size. */
  const place = useMemo(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), flat = new THREE.Quaternion(), dir = new THREE.Vector3(), mid = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3();
    return (corner: number, burst: number, grain: number, time: number) => {
      atoms.forEach((a, i) => {
        a.now.copy(a.home).addScaledVector(a.away, corner * (1 + 0.07 * Math.sin(time * 0.8 + i))).addScaledVector(a.burst, burst);
        a.now.y += Math.sin(time * 1.3 + i) * 0.012;
        m.compose(a.now, flat, s.setScalar(Math.max(0.0001, (a.extra ? 0.2 : 0.155) * grain)));
        (a.extra ? added : base).current!.setMatrixAt(a.slot, m);
      });
      links.forEach(([i, j], n) => {
        dir.subVectors(atoms[j].now, atoms[i].now);
        const length = dir.length(), firm = 1 - ease(1.05, 1.6, length / GAP), hold = firm < 0.3 ? 0.0001 : firm * grain; // a bond thins as it stretches, then snaps
        mid.addVectors(atoms[i].now, atoms[j].now).multiplyScalar(0.5);
        m.compose(mid, q.setFromUnitVectors(up, dir.normalize()), s.set(hold, hold > 0.001 ? length : 0.0001, hold));
        bonds.current!.setMatrixAt(n, m);
      });
      [base, added, bonds].forEach((r) => { r.current!.instanceMatrix.needsUpdate = true; });
    };
  }, [atoms, links]);

  useLayoutEffect(() => {
    slots.current = ['hero', 'about'].map((n) => document.querySelector<HTMLElement>(`[data-slot="${n}"]`)!);
    place(1, 0, 1, 0);
  }, [place]);
  useEffect(() => {
    if (isStill() || !matchMedia('(pointer: fine)').matches) return;
    const move = (e: PointerEvent) => { pointer.current = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 }; };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, []);

  useFrame(({ clock, invalidate }, delta) => {
    const g = group.current, s = state.current; if (!g) return;
    const dt = Math.min(delta, 0.05), still = isStill(), time = still ? 0 : clock.elapsedTime;
    const view = gl.domElement.getBoundingClientRect(), c = camera as THREE.PerspectiveCamera;
    const unit = (2 * c.position.z * Math.tan(THREE.MathUtils.degToRad(c.fov / 2))) / size.height;
    const [from, to] = slots.current.map((el) => {
      const r = el.getBoundingClientRect();
      return { x: (r.left + r.width / 2 - view.left - size.width / 2) * unit, y: -(r.top + r.height / 2 - view.top - size.height / 2) * unit, k: (Math.min(r.width, r.height) * unit) / (2 * REACH), middle: r.top + r.height / 2 };
    });
    // Leave room on the right for the atoms that have broken away.
    from.k *= 0.87; from.x -= from.k * 0.42; from.y -= from.k * 0.2;
    // 0 at the top of the page, 1 once the second resting place is well inside the window.
    const start = to.middle + scrollY, goal = THREE.MathUtils.clamp(scrollY / Math.max(1, start - innerHeight * 0.62), 0, 1);
    s.t = s.t < 0 || still ? goal : THREE.MathUtils.damp(s.t, goal, 5, dt);
    s.built = still ? 1 : Math.min(1, s.built + dt / 1.7);
    const t = still ? Math.round(s.t) : s.t, tall = size.width < 1024;

    // Wide screens: one lattice travels across. Narrow ones: it dissolves on its way out and gathers again lower down, clear of the text.
    const travel = tall ? (t < 0.5 ? 0 : 1) : ease(0.12, 0.92, t);
    const arrive = 1 - Math.pow(1 - s.built, 3);
    const burst = Math.max(Math.pow(Math.sin(Math.PI * ease(0, 1, t)), 1.4) * (tall ? 0.6 : 0.85), (1 - arrive) * 0.9);
    const grain = (tall ? ease(0.02, 0.32, Math.abs(t - 0.5)) : 1) * ease(0, 0.35, s.built);
    place(ease(0.55, 1, s.built) * (1 - ease(0.5, 0.95, t)), burst, grain, time);

    const shade = ease(0.25, 0.8, t);
    ([[base, TONES.base], [added, TONES.added], [bonds, TONES.bonds]] as const).forEach(([r, [light, dark]]) => {
      (r.current!.material as THREE.MeshPhysicalMaterial).color.lerpColors(light, dark, shade);
    });

    g.position.set(THREE.MathUtils.lerp(from.x, to.x, travel), THREE.MathUtils.lerp(from.y, to.y, travel), 0);
    g.scale.setScalar(THREE.MathUtils.lerp(from.k, to.k, travel));
    s.x = still ? 0 : THREE.MathUtils.damp(s.x, pointer.current.x, 2.5, dt);
    s.y = still ? 0 : THREE.MathUtils.damp(s.y, pointer.current.y, 2.5, dt);
    g.rotation.set(0.42 + s.y * 0.16, 0.5 + Math.sin(time * 0.16) * 0.28 + t * 1.5 + s.x * 0.22, 0);
    if (still && s.t !== goal) invalidate();
  });
  // Reduced motion draws on demand, so ask for a frame when the page moves.
  const invalidate = useThree((x) => x.invalidate);
  useEffect(() => {
    if (!isStill()) return;
    const draw = () => invalidate();
    addEventListener('scroll', draw, { passive: true });
    return () => removeEventListener('scroll', draw);
  }, [invalidate]);

  return (
    <group ref={group}>
      <instancedMesh ref={base} args={[undefined, undefined, counts[0]]} frustumCulled={false} castShadow receiveShadow><sphereGeometry args={[1, 40, 28]} /><meshPhysicalMaterial color="#5c6b77" metalness={0.9} roughness={0.24} /></instancedMesh>
      <instancedMesh ref={added} args={[undefined, undefined, counts[1]]} frustumCulled={false} castShadow receiveShadow><sphereGeometry args={[1, 40, 28]} /><meshPhysicalMaterial color="#4b91b9" metalness={0.55} roughness={0.22} clearcoat={1} /></instancedMesh>
      <instancedMesh ref={bonds} args={[undefined, undefined, links.length]} frustumCulled={false} receiveShadow><cylinderGeometry args={[0.032, 0.032, 1, 12]} /><meshPhysicalMaterial color="#98a4ad" metalness={0.8} roughness={0.32} /></instancedMesh>
    </group>
  );
}

export default function OpeningScene() {
  return (
    <Stage label="A metal crystal lattice with atoms breaking free from one corner" camera={{ fov: 27, position: [0, 0, 11], near: 0.5, far: 30 }} shadows>
      <Studio mood="light" />
      <directionalLight position={[-4, 6, 7]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-6, 6, 5, -5, 1, 22]} />
      </directionalLight>
      <Lattice />
    </Stage>
  );
}
