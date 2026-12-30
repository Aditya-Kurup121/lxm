import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree, type CameraProps } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { ACESFilmicToneMapping, PCFShadowMap } from 'three';

/**
 * Shared shell for every 3D scene:
 * mounts only when the section is near, stops drawing when it is off screen,
 * lowers its resolution if the device struggles, and leaves the still picture in place if WebGL is missing or lost.
 */
type Props = { children: ReactNode; camera: CameraProps; label: string; shadows?: boolean; exposure?: number };

export default function Stage({ children, camera, label, shadows = false, exposure = 0.95 }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const [still, setStill] = useState(false);
  const [ready, setReady] = useState(false);
  const [dpr, setDpr] = useState(1.5);

  useEffect(() => {
    const root = document.documentElement.dataset;
    if (root.three !== 'on' || !host.current) return;
    setStill(root.motion === 'still');
    setDpr(Math.min(window.devicePixelRatio, matchMedia('(max-width: 767px)').matches ? 1.5 : 1.75));
    const mount = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); mount.disconnect(); } }, { rootMargin: '900px' });
    const watch = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    mount.observe(host.current); watch.observe(host.current);
    return () => { mount.disconnect(); watch.disconnect(); };
  }, []);

  const setLive = (on: boolean) => { const s = host.current?.closest<HTMLElement>('[data-stage]'); if (s) s.dataset.live = String(on); };

  return (
    <div ref={host} className="absolute inset-0" role="img" aria-label={label}>
      {near && (
        <Canvas
          dpr={dpr} camera={camera} shadows={shadows ? { type: PCFShadowMap } : false}
          frameloop={!ready ? 'never' : still ? 'demand' : seen ? 'always' : 'never'}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping, toneMappingExposure: exposure }}
          onCreated={({ gl }) => {
            gl.localClippingEnabled = true;
            gl.domElement.addEventListener('webglcontextlost', () => setLive(false));
          }}
        >
          {/* Browsers cap pages at 30 frames a second to save battery, so only a rate below that means the device is struggling. */}
          {ready && !still && <PerformanceMonitor bounds={() => [24, 200]} onDecline={() => setDpr((d) => Math.min(d, Math.max(0.75, d - 0.25)))} />}
          <Suspense fallback={null}>
            {children}
            <Prepare onReady={() => setReady(true)} />
            {ready && <Drawn onDrawn={() => setLive(true)} />}
          </Suspense>
        </Canvas>
      )}
    </div>
  );
}

/** Compiles every material in the background first, including hidden layers, so scrolling never stalls on it. */
function Prepare({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let gone = false;
    const done = () => { if (!gone) onReady(); };
    gl.compileAsync(scene, camera).then(done, done);
    return () => { gone = true; };
  }, [gl, scene, camera]);
  return null;
}

/** Reports once the scene has really been drawn, so the still can fade without a flash. */
function Drawn({ onDrawn }: { onDrawn: () => void }) {
  const frames = useRef(0);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [invalidate]);
  useFrame(() => {
    if (frames.current > 4) return;
    frames.current += 1;
    if (frames.current === 4) onDrawn();
    invalidate();
  });
  return null;
}

type Panel = [x: number, y: number, z: number, w: number, h: number, color: string, intensity: number];
type Mood = 'dark' | 'light' | 'mixed';
const LIGHTS: Record<Mood, { ambient: string; panels: Panel[] }> = {
  // Narrow side lights in a dark room, one of them blue: the only blue in the hero.
  dark: { ambient: '#05080b', panels: [
    [-7, 3, 2, 1.2, 9, '#dfe9ef', 9], [6, 6, 3, 6, 1, '#ffffff', 9], [7, -2, -4, 1.4, 8, '#4B91B9', 12],
    [-3, -7, 3, 7, 0.7, '#7fa9c4', 3], [0, 3, 9, 1.6, 5, '#cfd9df', 1.6],
  ] },
  light: { ambient: '#8d989f', panels: [
    [-6, 7, 2.2, 6, 2.6, '#ffffff', 3.2], [7, 3, 2, 2, 7, '#ffffff', 3.2], [0, 2, 9, 7, 3, '#eef3f5', 1.4], [3, -6, 2, 6, 3, '#cfdbe2', 0.9],
  ] },
  // Dark room with large bright panels: polished metal keeps its contrast on a pale page.
  mixed: { ambient: '#6f7b84', panels: [
    [-6, 3, 5, 4, 7, '#ffffff', 3.4], [6, 4, 4, 3, 6, '#ffffff', 3], [1, -6, 5, 7, 2.5, '#dfe9ef', 2.2], [2, 5, 8, 5, 2, '#ffffff', 2.6], [7, -2, -4, 2, 8, '#4B91B9', 5],
  ] },
};
export function Studio({ mood, intensity = 1 }: { mood: Mood; intensity?: number }) {
  const { ambient, panels } = LIGHTS[mood];
  return (
    <Environment frames={1} resolution={256} environmentIntensity={intensity}>
      <color attach="background" args={[ambient]} />
      {panels.map(([x, y, z, w, h, color, i], n) => (
        <Lightformer key={n} form="rect" position={[x, y, z]} scale={[w, h, 1]} color={color} intensity={i} target={[0, 0, 0]} />
      ))}
    </Environment>
  );
}

/** The site's reduced-motion setting, readable inside scenes. */
export const isStill = () => document.documentElement.dataset.motion === 'still';
