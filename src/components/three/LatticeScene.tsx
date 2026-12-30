import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import Stage, { Studio, isStill } from './Stage';

const N = 4, GAP = 0.78;
const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
/** Repeatable scatter, so every visit starts from the same cloud. */
const noise = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };

/** Loose atoms settle into a crystal lattice as the section scrolls into view. The blue ones are the alloying element. */
function Lattice() {
  const group = useRef<THREE.Group>(null), base = useRef<THREE.InstancedMesh>(null), added = useRef<THREE.InstancedMesh>(null), bonds = useRef<THREE.InstancedMesh>(null);
  const progress = useRef(isStill() ? 1 : 0), pointer = useRef({ x: 0, y: 0 });

  const { atoms, links, counts } = useMemo(() => {
    const at = (n: number) => (n - (N - 1) / 2) * GAP;
    const atoms = Array.from({ length: N ** 3 }, (_, i) => {
      const x = i % N, y = Math.floor(i / N) % N, z = Math.floor(i / N / N);
      return { home: new THREE.Vector3(at(x), at(y), at(z)), from: new THREE.Vector3(noise(i, 1), noise(i, 2), noise(i, 3)).multiplyScalar(1.6), now: new THREE.Vector3(), delay: (noise(i, 4) + 1) * 0.17, extra: (x + 2 * y + 3 * z) % 7 === 0, slot: 0, x, y, z };
    });
    const counts = [0, 0];
    atoms.forEach((a) => { a.slot = counts[a.extra ? 1 : 0]++; });
    const links: [number, number][] = [];
    atoms.forEach((a, i) => { if (a.x < N - 1) links.push([i, i + 1]); if (a.y < N - 1) links.push([i, i + N]); if (a.z < N - 1) links.push([i, i + N * N]); });
    return { atoms, links, counts };
  }, []);

  const place = useMemo(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), flat = new THREE.Quaternion(), dir = new THREE.Vector3(), mid = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), size = new THREE.Vector3();
    return (p: number, time: number) => {
      if (!base.current || !added.current || !bonds.current) return;
      atoms.forEach((a, i) => {
        a.now.lerpVectors(a.from, a.home, ease((p - a.delay) / 0.55));
        a.now.y += Math.sin(time * 1.3 + i) * 0.012;
        m.compose(a.now, flat, size.setScalar(a.extra ? 0.2 : 0.155));
        (a.extra ? added : base).current!.setMatrixAt(a.slot, m);
      });
      const grown = ease((p - 0.72) / 0.28);
      links.forEach(([i, j], n) => {
        dir.subVectors(atoms[j].now, atoms[i].now); const length = dir.length();
        mid.addVectors(atoms[i].now, atoms[j].now).multiplyScalar(0.5);
        q.setFromUnitVectors(up, dir.normalize());
        m.compose(mid, q, size.set(grown, length * grown, grown));
        bonds.current!.setMatrixAt(n, m);
      });
      [base, added, bonds].forEach((r) => { r.current!.instanceMatrix.needsUpdate = true; });
    };
  }, [atoms, links]);

  useLayoutEffect(() => place(progress.current, 0), [place]);
  const box = useRef<HTMLElement | null>(null);
  useFrame(({ clock, gl, pointer: mouse }, delta) => {
    if (isStill() || !group.current) return;
    const dt = Math.min(delta, 0.05);
    box.current ??= gl.domElement.closest<HTMLElement>('[data-stage]');
    const r = box.current!.getBoundingClientRect();
    // Starts as the picture enters the screen, complete once it is about centred.
    const goal = THREE.MathUtils.clamp((innerHeight - r.top) / (innerHeight * 0.5 + r.height * 0.5), 0, 1);
    progress.current = THREE.MathUtils.damp(progress.current, goal, 3.2, dt);
    pointer.current.x = THREE.MathUtils.damp(pointer.current.x, mouse.x, 2.5, dt);
    pointer.current.y = THREE.MathUtils.damp(pointer.current.y, mouse.y, 2.5, dt);
    place(progress.current, clock.elapsedTime);
    group.current.rotation.set(0.42 - pointer.current.y * 0.2, 0.6 - clock.elapsedTime * 0.12 + pointer.current.x * 0.3, 0);
  });

  return (
    <group ref={group} rotation={[0.42, 0.6, 0]}>
      <instancedMesh ref={base} args={[undefined, undefined, counts[0]]} frustumCulled={false} castShadow receiveShadow><sphereGeometry args={[1, 40, 28]} /><meshPhysicalMaterial color="#5c6b77" metalness={0.9} roughness={0.24} /></instancedMesh>
      <instancedMesh ref={added} args={[undefined, undefined, counts[1]]} frustumCulled={false} castShadow receiveShadow><sphereGeometry args={[1, 40, 28]} /><meshPhysicalMaterial color="#4b91b9" metalness={0.55} roughness={0.22} clearcoat={1} /></instancedMesh>
      <instancedMesh ref={bonds} args={[undefined, undefined, links.length]} frustumCulled={false} receiveShadow><cylinderGeometry args={[0.032, 0.032, 1, 12]} /><meshPhysicalMaterial color="#98a4ad" metalness={0.8} roughness={0.32} /></instancedMesh>
    </group>
  );
}

export default function LatticeScene() {
  return (
    <Stage label="Loose atoms gathering into a regular metal lattice" camera={{ fov: 27, position: [0, 0, 9.4], near: 0.5, far: 30 }} shadows>
      <Studio mood="light" />
      <directionalLight position={[-4, 6, 6]} intensity={2.2} castShadow shadow-mapSize={[1024, 1024]} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-3, 3, 3, -3, 1, 16]} />
      </directionalLight>
      <Lattice />
    </Stage>
  );
}
