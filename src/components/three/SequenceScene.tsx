import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Stage, { Studio } from './Stage';
import { bladeSheet, honeycomb, LEADING_EDGE } from './blade';
import { useMaterials, type Materials } from './materials';

gsap.registerPlugin(ScrollTrigger);

/** Scroll writes this, the scene reads it. */
const view = { open: 0, x: 1.6, y: -8.6, z: 1.5, tx: 1.25, tz: 0 };

type Layer = { build: () => THREE.BufferGeometry; material: keyof Materials; lift: number; inner?: boolean };
const inset = { flat: true, x0: 0.03, u0: 0.02, u1: 0.985 } as const;
const LAYERS: Layer[] = [
  { build: () => bladeSheet({ flat: true, x0: LEADING_EDGE, side: 1 }), material: 'twill', lift: 0.96 },
  { build: () => bladeSheet({ ...inset, side: 1 }), material: 'ud0', lift: 0.62, inner: true },
  { build: () => bladeSheet({ ...inset, side: 1 }), material: 'film', lift: 0.31, inner: true },
  { build: () => honeycomb(), material: 'core', lift: 0, inner: true },
  { build: () => bladeSheet({ ...inset, side: -1 }), material: 'ud45', lift: -0.31, inner: true },
  { build: () => bladeSheet({ flat: true, x1: LEADING_EDGE, wrap: true, u0: 0.22, nx: 14 }), material: 'titanium', lift: -0.4 },
  { build: () => bladeSheet({ flat: true, x0: LEADING_EDGE, side: -1 }), material: 'twill', lift: -0.65 },
];

function OpenBlade() {
  const m = useMaterials();
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const geometry = useMemo(() => LAYERS.map((l) => l.build()), []);
  const { camera, size } = useThree();

  useFrame(() => {
    const aspect = size.width / size.height, tall = aspect < 1;
    // Keep the whole blade in frame on narrow screens by stepping back, and lift it above the text.
    const back = tall ? Math.max(1.95, 1.02 / aspect) : Math.max(1, 1.55 / aspect);
    const tx = tall ? 1.72 : view.tx;
    camera.position.set(tx + (view.x - view.tx) * back, view.y * back, view.z * back);
    camera.lookAt(tx, 0, view.tz - (tall ? 0.52 * back : 0));
    camera.updateMatrixWorld();

    meshes.current.forEach((mesh, i) => {
      if (!mesh) return;
      mesh.position.z = LAYERS[i].lift * view.open;
      // Closed, the inner layers sit exactly inside the skins, so drawing them would only flicker.
      mesh.visible = !LAYERS[i].inner || view.open > 0.03;
    });
  });

  return <>{LAYERS.map((l, i) => (
    <mesh key={i} ref={(r) => { meshes.current[i] = r; }} geometry={geometry[i]} material={m[l.material]} castShadow={l.material !== 'film'} receiveShadow />
  ))}</>;
}

export default function SequenceScene() {
  useEffect(() => {
    if (document.documentElement.dataset.sequence !== 'live') return;
    const section = document.querySelector<HTMLElement>('[data-sequence-track]')!;
    const steps = gsap.utils.toArray<HTMLElement>('[data-step]');
    const intro = section.querySelector<HTMLElement>('[data-intro]')!;
    const ctx = gsap.context(() => {
      const t = gsap.timeline({ defaults: { ease: 'power1.inOut' }, scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.7 } });
      // Heading, then Define (closed), Engineer (opened, camera moves round), Validate (assembled again).
      t.to(intro, { autoAlpha: 0, y: -24, duration: 0.5 }, 1)
        .to(view, { x: 0.9, y: -6.3, z: 2.2, tx: 1.35, duration: 2.2 }, 0)
        .to(view, { open: 1, x: 0.5, y: -7.4, z: 2.9, tx: 1.02, tz: 0.02, duration: 1.8 }, 3)
        .to(view, { x: 4.6, y: -6.2, z: 1.1, tx: 1.3, duration: 1.8 }, 5)
        .to(view, { open: 0, x: 2.2, y: -7.6, z: 2.2, tx: 1.25, tz: 0, duration: 1.8 }, 6.9);
      const at = [1.4, 3.3, 7.3];
      steps.forEach((el, i) => {
        t.fromTo(el, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.35 }, at[i] + 0.15);
        if (i < steps.length - 1) t.to(el, { autoAlpha: 0, y: -24, duration: 0.3 }, at[i + 1] - 0.2);
      });
      t.to({}, { duration: 0.4 });
      t.fromTo('[data-progress]', { scaleX: 0 }, { scaleX: 1, duration: t.duration(), ease: 'none' }, 0);
    }, section);
    return () => ctx.revert();
  }, []);

  return (
    <Stage label="A rotor blade that separates into seven layers and closes again as you scroll" camera={{ fov: 22, position: [1.6, -8.6, 1.5], up: [0, 0, 1], near: 0.5, far: 60 }} shadows exposure={1}>
      <Studio mood="light" intensity={0.95} />
      <directionalLight position={[-3.6, 1.2, 8.4]} intensity={2.6} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.02} shadow-radius={6}>
        <orthographicCamera attach="shadow-camera" args={[-1, 4.4, 2.4, -2.4, 1, 16]} />
      </directionalLight>
      <OpenBlade />
    </Stage>
  );
}
