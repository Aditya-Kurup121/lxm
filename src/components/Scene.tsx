import { useEffect, useRef, useState, type ComponentType } from 'react';

/**
 * Loads a 3D scene only when its section is close and the device can run it.
 * Everyone else keeps the still picture and never downloads Three.js.
 */
const scenes = {
  hero: () => import('./three/HeroScene'),
  lattice: () => import('./three/LatticeScene'),
  capability: () => import('./three/CapabilityScene'),
  sequence: () => import('./three/SequenceScene'),
  material: () => import('./three/MaterialScene'),
};
type Props = { name: keyof typeof scenes; [prop: string]: unknown };

export default function Scene({ name, ...props }: Props) {
  const mark = useRef<HTMLSpanElement>(null);
  const [Loaded, setLoaded] = useState<ComponentType<any> | null>(null);
  useEffect(() => {
    if (document.documentElement.dataset.three !== 'on' || !mark.current) return;
    let gone = false;
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      scenes[name]().then((m) => { if (!gone) setLoaded(() => m.default as ComponentType<any>); }).catch(() => {});
    }, { rootMargin: '1200px' });
    near.observe(mark.current);
    return () => { gone = true; near.disconnect(); };
  }, [name]);
  return <><span ref={mark} aria-hidden="true" className="absolute inset-0 -z-10" />{Loaded && <Loaded {...props} />}</>;
}
