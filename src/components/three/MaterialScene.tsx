import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Stage, { Studio, isStill } from './Stage';
import { turned } from './blade';
import { Ring } from './Ring';
import { FAN } from './models';
import { useMaterials } from './materials';
import type { PlatformId } from '../../content';

const EDGE = 3;

/** One ducted fan in two materials. A slanted cutting plane sweeps across it when the material changes. */
function Fan({ platform }: { platform: PlatformId }) {
  const m = useMaterials();
  const tilt = useRef<THREE.Group>(null), spin = useRef<THREE.Group>(null);
  const { size, camera, gl, invalidate } = useThree();
  const planes = useMemo(() => ({ composite: new THREE.Plane(), alloy: new THREE.Plane() }), []);
  const skins = useMemo(() => {
    const composite = m.twill.clone(), alloy = m.titanium.clone();
    composite.clippingPlanes = [planes.composite]; alloy.clippingPlanes = [planes.alloy];
    return { composite, alloy };
  }, [m, planes]);
  const shapes = useMemo(() => ({
    nose: turned(Array.from({ length: 41 }, (_, i): [number, number] => [0.55 * Math.sqrt(1 - (i / 40) ** 2), 0.15 + (0.7 * i) / 40])),
    hub: turned([[0, -0.5], [0.5, -0.5], [0.55, -0.4], [0.55, 0.15]]),
    duct: turned([[2.05, -0.75], ...Array.from({ length: 41 }, (_, i): [number, number] => { const a = (Math.PI * i) / 40; return [2.18 - 0.13 * Math.cos(a), 0.42 + 0.2 * Math.sin(a)]; }), [2.31, -0.75], [2.05, -0.75]], 160),
  }), []);
  // Position of the cut: +EDGE is all composite, -EDGE is all alloy.
  const cut = useRef(platform === 'twill' ? EDGE : -EDGE);
  const turn = useRef({ yaw: 0, pitch: 0, drag: false, px: 0, py: 0 });

  useEffect(() => invalidate(), [platform, invalidate]);
  useEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.position.set(0, 0, Math.max(11.6, 12.4 / (size.width / size.height)));
    c.lookAt(0, 0, 0);
    c.updateProjectionMatrix();
  }, [size, camera]);

  useEffect(() => {
    const el = gl.domElement, t = turn.current;
    el.style.touchAction = 'pan-y'; el.style.cursor = 'grab';
    const down = (e: PointerEvent) => { t.drag = true; t.px = e.clientX; t.py = e.clientY; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; };
    const move = (e: PointerEvent) => {
      if (!t.drag) return;
      t.yaw = THREE.MathUtils.clamp(t.yaw + (e.clientX - t.px) * 0.006, -1.1, 1.1);
      t.pitch = THREE.MathUtils.clamp(t.pitch + (e.clientY - t.py) * 0.006, -0.8, 0.8);
      t.px = e.clientX; t.py = e.clientY; invalidate();
    };
    const up = () => { t.drag = false; el.style.cursor = 'grab'; };
    const events = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]] as const;
    events.forEach(([n, f]) => el.addEventListener(n, f));
    return () => events.forEach(([n, f]) => el.removeEventListener(n, f));
  }, [gl, invalidate]);

  useFrame(({ clock }, delta) => {
    if (!tilt.current || !spin.current) return;
    const dt = Math.min(delta, 0.05), t = turn.current, still = isStill(), ease = still ? 1 : 1 - Math.exp(-6 * dt);
    const goal = platform === 'twill' ? EDGE : -EDGE;
    cut.current = still ? goal : THREE.MathUtils.clamp(cut.current + Math.sign(goal - cut.current) * dt * 4.2, -EDGE, EDGE);
    if (!t.drag && !still) { t.yaw *= 1 - 0.5 * dt; t.pitch *= 1 - 0.5 * dt; }
    const sway = still ? 0 : Math.sin(clock.elapsedTime * 0.4) * 0.12;
    tilt.current.rotation.y += (-0.5 + sway + t.yaw - tilt.current.rotation.y) * ease;
    tilt.current.rotation.x += (0.12 + t.pitch - tilt.current.rotation.x) * ease;
    if (!still) spin.current.rotation.z += dt * 0.35;
    tilt.current.updateMatrixWorld();
    planes.composite.set(new THREE.Vector3(-1, -0.36, 0).normalize(), cut.current).applyMatrix4(tilt.current.matrixWorld);
    planes.alloy.copy(planes.composite).negate();
  });

  return (
    <group ref={tilt} rotation={[0.12, -0.5, 0]}>
      <group ref={spin}>
        <Ring plan={FAN} count={18} material={skins.composite} nu={48} nx={28} />
        <Ring plan={FAN} count={18} material={skins.alloy} nu={48} nx={28} />
        <mesh geometry={shapes.nose} material={skins.composite} castShadow />
        <mesh geometry={shapes.nose} material={skins.alloy} castShadow />
        <mesh geometry={shapes.hub} material={m.steel} />
      </group>
      <mesh geometry={shapes.duct} material={m.titanium} receiveShadow />
    </group>
  );
}

export default function MaterialScene({ finish }: { finish: PlatformId }) {
  return (
    <Stage label="A ducted fan shown in the selected material. Drag to turn it." camera={{ fov: 24, position: [0, 0, 11.6], near: 0.5, far: 60 }} shadows>
      <Studio mood="mixed" intensity={1.15} />
      <directionalLight position={[-4, 6, 7]} intensity={2.4} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-2.8, 2.8, 2.8, -2.8, 1, 18]} />
      </directionalLight>
      <Fan platform={finish} />
    </Stage>
  );
}
