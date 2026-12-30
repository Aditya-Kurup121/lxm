import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { bladeSheet, type Plan } from './blade';

type Props = { plan: Plan; count: number; material: THREE.Material; nu: number; nx: number };

/** A ring of identical aerofoils around the z axis, drawn in one go. */
export function Ring({ plan, count, material, nu, nx }: Props) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => bladeSheet({ plan, x1: 1, wrap: true, nu, nx }), [plan, nu, nx]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) ref.current!.setMatrixAt(i, m.makeRotationZ((i / count) * Math.PI * 2));
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [count]);
  return <instancedMesh ref={ref} args={[geometry, material, count]} frustumCulled={false} castShadow receiveShadow />;
}
