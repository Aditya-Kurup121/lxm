import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import Stage, { Studio, isStill } from './Stage';
import { bladeSheet, turned, LEADING_EDGE } from './blade';
import { useMaterials } from './materials';

const BLADES = 5;
const REST = new THREE.Euler(-0.3, 0.42, 0);

function Rotor() {
  const m = useMaterials();
  const tilt = useRef<THREE.Group>(null), spin = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 }), speed = useRef(0), lastScroll = useRef(0);
  const { size, camera } = useThree();

  const parts = useMemo(() => {
    const nose: [number, number][] = Array.from({ length: 41 }, (_, i) => [0.4 * Math.sqrt(1 - (i / 40) ** 2), 0.235 + (0.62 * i) / 40]);
    return {
      upper: bladeSheet({ x0: LEADING_EDGE, side: 1 }),
      lower: bladeSheet({ x0: LEADING_EDGE, side: -1 }),
      edgeRoot: bladeSheet({ x1: LEADING_EDGE, wrap: true, u1: 0.3, nu: 24, nx: 12 }),
      edge: bladeSheet({ x1: LEADING_EDGE, wrap: true, u0: 0.3, nu: 70, nx: 12 }),
      nose: turned([[0, 0.225], [0.392, 0.225], ...nose]),
      hub: turned([[0, -0.3], [0.38, -0.3], [0.41, -0.27], [0.41, 0.2], [0.395, 0.215]]),
    };
  }, []);

  // Two art-directed framings: beside the headline on wide screens, above it on tall ones.
  useEffect(() => {
    const c = camera as THREE.PerspectiveCamera, tall = size.width / size.height < 1;
    c.fov = tall ? 40 : 34;
    c.position.set(...(tall ? [-1.2, -1.6, 8] : [-2.3, -1, 8.2]) as [number, number, number]);
    c.lookAt(tall ? -0.15 : -1.02, tall ? -1.75 : 0.1, 0);
    // Slides the picture sideways without changing its perspective, to leave the left half for the headline.
    c.setViewOffset(size.width, size.height, tall ? 0 : -0.16 * size.width, tall ? 0 : -0.045 * size.height, size.width, size.height);
    c.updateProjectionMatrix();
  }, [size, camera]);

  useEffect(() => {
    if (isStill() || !matchMedia('(pointer: fine)').matches) return;
    const move = (e: PointerEvent) => { pointer.current = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 }; };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, []);

  useFrame(({ clock }, delta) => {
    if (!tilt.current || !spin.current || isStill()) return;
    const dt = Math.min(delta, 0.05), y = scrollY;
    // Idles slowly; scrolling the page pushes it round a little faster.
    const push = Math.min(1.4, Math.abs(y - lastScroll.current) * 0.02);
    lastScroll.current = y;
    speed.current = THREE.MathUtils.damp(speed.current, 0.14 + push, push > 0.05 ? 4 : 0.9, dt);
    spin.current.rotation.z -= speed.current * dt;
    const g = tilt.current;
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, REST.x + pointer.current.y * 0.13, 2.4, dt);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, REST.y + pointer.current.x * 0.17, 2.4, dt);
    g.position.y = Math.sin(clock.elapsedTime * 0.6) * 0.045;
  });

  return (
    <group ref={tilt} rotation={REST}>
      <group ref={spin} rotation-z={0.33}>
        {Array.from({ length: BLADES }, (_, i) => (
          <group key={i} rotation-z={(i / BLADES) * Math.PI * 2}>
            <mesh geometry={parts.upper} material={m.twill} castShadow receiveShadow />
            <mesh geometry={parts.lower} material={m.twill} receiveShadow />
            <mesh geometry={parts.edgeRoot} material={m.twill} />
            <mesh geometry={parts.edge} material={m.titanium} />
            <mesh material={m.cuff} position-x={0.44} rotation-z={-Math.PI / 2} castShadow receiveShadow><cylinderGeometry args={[0.135, 0.155, 0.2, 40]} /></mesh>
            <mesh material={m.ring} position-x={0.54} rotation-y={Math.PI / 2}><torusGeometry args={[0.142, 0.012, 10, 40]} /></mesh>
          </group>
        ))}
        <mesh geometry={parts.nose} material={m.titanium} castShadow receiveShadow />
        <mesh geometry={parts.hub} material={m.steel} receiveShadow />
      </group>
    </group>
  );
}

export default function HeroScene() {
  return (
    <Stage label="Five-blade carbon-fibre propeller turning slowly clockwise in side light" camera={{ fov: 28, position: [-2.3, -1, 8.2], near: 0.5, far: 40 }} shadows>
      <Studio mood="dark" />
      <directionalLight position={[-5, 7.5, 6.3]} intensity={2.4} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-3.4, 3.4, 3.4, -3.4, 2, 20]} />
      </directionalLight>
      {/* Blue light from behind picks out the blade edges against the dark page. */}
      <directionalLight position={[6, 4, -5]} intensity={1.5} color="#5fb0f0" />
      <Rotor />
      <Dust />
    </Stage>
  );
}
/** A few motes caught in the light, for depth. */
const Dust = () => (isStill() ? null : <Sparkles count={36} scale={[11, 6, 5]} size={1.6} speed={0.18} opacity={0.35} color="#d8dee2" noise={0.6} />);
