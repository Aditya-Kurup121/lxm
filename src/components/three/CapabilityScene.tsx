import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Stage, { Studio, isStill } from './Stage';
import { turned } from './blade';
import { Ring } from './Ring';
import { useMaterials, type Materials } from './materials';
import { PROPELLER, TURBINE, block, comb, hull, sheet } from './models';
import { capabilities, type CapabilityId } from '../../content';

const ORDER = capabilities.map((c) => c.id);
type Presence = RefObject<Record<CapabilityId, number>>;

/** Clockwise seen from the front, so the rounded leading edge of each blade goes first. */
const useSpin = (speed: number) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (ref.current && !isStill()) ref.current.rotation.z -= Math.min(dt, 0.05) * speed; });
  return ref;
};

function Propeller({ m }: { m: Materials }) {
  const spin = useSpin(0.45);
  const hub = useMemo(() => ({
    cap: turned(Array.from({ length: 41 }, (_, i): [number, number] => [0.42 * Math.sqrt(1 - (i / 40) ** 2), 0.3 + (0.6 * i) / 40])),
    barrel: turned([[0, -0.55], [0.46, -0.55], [0.42, 0.3]]),
  }), []);
  return (
    <group rotation={[0.12, -0.5, 0]}>
      <group ref={spin} rotation-z={0.5}>
        <Ring plan={PROPELLER} count={5} material={m.propeller} nu={80} nx={56} />
        <mesh geometry={hub.cap} material={m.propeller} castShadow />
        <mesh geometry={hub.barrel} material={m.ring} />
      </group>
      <mesh material={m.titanium} rotation-x={Math.PI / 2} position-z={-2}><cylinderGeometry args={[0.2, 0.2, 3, 48]} /></mesh>
    </group>
  );
}

function Turbine({ m }: { m: Materials }) {
  const spin = useSpin(0.3);
  const disc = useMemo(() => turned([[0.3, -0.26], [0.46, -0.26], [0.5, -0.1], [0.94, -0.07], [1.0, -0.2], [1.13, -0.2], [1.13, 0.2], [1.0, 0.2], [0.94, 0.07], [0.5, 0.1], [0.46, 0.26], [0.3, 0.26], [0.3, -0.26]], 128), []);
  return (
    <group rotation={[0.16, -0.62, 0]}>
      <group ref={spin}>
        <Ring plan={TURBINE} count={42} material={m.titanium} nu={20} nx={24} />
        <mesh geometry={disc} material={m.nickel} castShadow receiveShadow />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <mesh key={i} material={m.titanium} position={[0.72 * Math.cos(a), 0.72 * Math.sin(a), 0.1]} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.045, 0.045, 0.09, 6]} /></mesh>;
        })}
      </group>
    </group>
  );
}

const PANEL = { length: 3.3, depth: 2.1 };
function Panel({ m, open }: { m: Materials; open: RefObject<number> }) {
  const parts = useRef<(THREE.Mesh | null)[]>([]);
  // Bottom to top. Each ply stops short of the one below, like a cut-back sample.
  const layers = useMemo(() => {
    const { length: l, depth: d } = PANEL;
    return ([
      [sheet(l, d, 0.035), m.twill, 0], [sheet(l * 0.9, d, 0.028), m.ud45, 0.035], [comb(l * 0.79, d, 0.3, 0.075), m.core, 0.063],
      [sheet(l * 0.56, d, 0.028), m.ud0, 0.363], [sheet(l * 0.36, d, 0.035), m.twill, 0.391],
    ] as [THREE.BufferGeometry, THREE.Material, number][]);
  }, [m]);
  useFrame(({ clock }) => {
    const lift = isStill() ? 0.11 : 0.07 + 0.09 * (0.5 - 0.5 * Math.cos(clock.elapsedTime * 0.7));
    parts.current.forEach((p, i) => { if (p) p.position.y = layers[i][2] + i * (lift + (1 - open.current!) * 0.5); });
  });
  return (
    <group rotation={[0.62, -0.62, 0.02]} scale={0.86}>
      <group position={[-PANEL.length / 2, -0.5, 0]}>
        {layers.map(([g, material], i) => <mesh key={i} ref={(r) => { parts.current[i] = r; }} geometry={g} material={material} castShadow receiveShadow />)}
      </group>
    </group>
  );
}

function Vessel({ m }: { m: Materials }) {
  const ship = useRef<THREE.Group>(null), radar = useRef<THREE.Mesh>(null), sea = useRef<THREE.Mesh>(null);
  const shapes = useMemo(() => ({
    hull: hull(),
    grey: [
      block(0.24, 0.62, [-0.35, 0.72, 0.26], [-0.28, 0.5, 0.19]), // forward house
      block(0.62, 0.8, [-0.2, 0.46, 0.19], [-0.14, 0.34, 0.15]), // bridge
      block(0.8, 1.42, [-0.12, 0.16, 0.1], [-0.02, 0.06, 0.03]), // mast
      block(0.24, 0.52, [-1.22, -0.35, 0.25], [-1.16, -0.4, 0.19]), // hangar
      block(0.52, 0.84, [-0.86, -0.5, 0.12], [-0.8, -0.56, 0.07]), // funnel
      block(0.29, 0.43, [0.95, 1.2, 0.09], [0.98, 1.1, 0.05]), // foredeck housing
    ],
    glass: block(0.665, 0.735, [-0.17, 0.446, 0.187], [-0.15, 0.402, 0.172]),
  }), []);
  // Round patch of sea that fades out at its edge.
  const water = useMemo(() => {
    const g = new THREE.PlaneGeometry(7.2, 7.2, 72, 72); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, color = new Float32Array(p.count * 4).fill(1);
    for (let i = 0; i < p.count; i++) color[i * 4 + 3] = 1 - THREE.MathUtils.smoothstep(Math.hypot(p.getX(i), p.getZ(i)), 1.3, 2.75);
    g.setAttribute('color', new THREE.BufferAttribute(color, 4));
    return g;
  }, []);
  const wave = (x: number, z: number, t: number) => {
    const wake = Math.exp(-((Math.abs(z) - 0.3 - Math.max(0, 1.7 - x) * 0.3) ** 2) * 26) * THREE.MathUtils.smoothstep(1.9 - x, 0, 0.6) * 0.055;
    return 0.028 * Math.sin(x * 2.1 + t * 1.5) + 0.02 * Math.sin(z * 3.1 - x * 1.3 + t * 1.1) + 0.01 * Math.sin(x * 6.3 + z * 4.1 + t * 2.2) + wake * (0.8 + 0.2 * Math.sin(x * 9 + t * 5));
  };
  const ripple = (t: number) => {
    const p = water.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, wave(p.getX(i), p.getZ(i), t));
    p.needsUpdate = true; water.computeVertexNormals();
  };
  useLayoutEffect(() => ripple(0), [water]);
  useFrame(({ clock }, dt) => {
    if (isStill() || !ship.current?.parent?.parent?.visible) return;
    const t = clock.elapsedTime;
    ripple(t);
    ship.current.position.y = Math.sin(t * 0.9) * 0.022;
    ship.current.rotation.set(Math.sin(t * 0.7) * 0.022, 0, Math.sin(t * 0.9 + 0.8) * 0.018);
    radar.current!.rotation.y -= Math.min(dt, 0.05) * 1.6;
  });
  return (
    <group rotation={[0.2, -0.62, 0]} position={[-0.12, -0.3, 0]} scale={0.8}>
      <group ref={ship}>
        <mesh geometry={shapes.hull} material={m.paint} castShadow receiveShadow />
        {shapes.grey.map((g, i) => <mesh key={i} geometry={g} material={m.paint} castShadow receiveShadow />)}
        <mesh geometry={shapes.glass} material={m.window} />
        <mesh ref={radar} material={m.steel} position={[0.02, 1.47, 0]} castShadow><boxGeometry args={[0.34, 0.06, 0.03]} /></mesh>
        <mesh material={m.paint} position={[0.24, 0.87, 0]} castShadow><sphereGeometry args={[0.085, 32, 24]} /></mesh>
        <mesh material={m.steel} position={[-0.68, 0.98, 0]}><cylinderGeometry args={[0.006, 0.012, 0.5, 8]} /></mesh>
      </group>
      <mesh ref={sea} geometry={water} material={m.sea} receiveShadow />
    </group>
  );
}

/** One model on stage at a time: the old one turns away and shrinks, then the next one turns in. */
function Models({ active }: { active: CapabilityId }) {
  const m = useMaterials();
  const { camera, size, invalidate } = useThree();
  const presence: Presence = useRef({ marine: 0, naval: 0, composite: 0, alloy: 0 });
  const groups = useRef<Partial<Record<CapabilityId, THREE.Group>>>({});
  const root = useRef<THREE.Group>(null), panelOpen = useRef(1), first = useRef(true);

  useEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.position.set(0, 0, Math.max(8.2, 7.6 / (size.width / size.height)));
    c.lookAt(0, 0, 0);
    c.updateProjectionMatrix();
    invalidate();
  }, [camera, size, invalidate]);
  useEffect(() => invalidate(), [active, invalidate]);

  useFrame(({ pointer }, delta) => {
    const dt = Math.min(delta, 0.05), p = presence.current, still = isStill();
    const others = Math.max(...ORDER.filter((id) => id !== active).map((id) => p[id]));
    ORDER.forEach((id) => {
      const on = id === active;
      if (still || first.current) p[id] = on ? 1 : 0;
      else if (on) { if (others < 0.12) p[id] = THREE.MathUtils.damp(p[id], 1, 4.2, dt); }
      else p[id] = p[id] < 0.01 ? 0 : THREE.MathUtils.damp(p[id], 0, 11, dt);
      const g = groups.current[id]; if (!g) return;
      g.visible = p[id] > 0.01;
      g.scale.setScalar(Math.max(0.001, 0.55 + 0.45 * p[id]) * Math.min(1, p[id] * 4));
      g.rotation.y = (1 - p[id]) * (on ? -1.3 : 1.3);
    });
    first.current = false;
    panelOpen.current = p.composite;
    if (root.current && !still) {
      root.current.rotation.x = THREE.MathUtils.damp(root.current.rotation.x, -pointer.y * 0.1, 2.4, dt);
      root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, pointer.x * 0.16, 2.4, dt);
    }
  });

  const models: Record<CapabilityId, ReactNode> = {
    marine: <Propeller m={m} />, naval: <Vessel m={m} />, composite: <Panel m={m} open={panelOpen} />, alloy: <Turbine m={m} />,
  };
  return <group ref={root}>{ORDER.map((id) => <group key={id} ref={(r) => { if (r) groups.current[id] = r; }}>{models[id]}</group>)}</group>;
}

export default function CapabilityScene({ active }: { active: CapabilityId }) {
  return (
    <Stage label={capabilities.find((c) => c.id === active)!.alt} camera={{ fov: 28, position: [0, 0, 8.2], near: 0.5, far: 40 }} shadows exposure={1}>
      <Studio mood="dark" intensity={1.35} />
      <directionalLight position={[-4, 6, 5]} intensity={2.6} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-2.8, 2.8, 2.8, -2.8, 1, 16]} />
      </directionalLight>
      <Models active={active} />
    </Stage>
  );
}
