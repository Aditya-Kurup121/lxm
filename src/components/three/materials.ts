import { useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';

const FILES = ['/textures/twill-color.webp', '/textures/twill-normal.webp', '/textures/ud-color.webp', '/textures/ud-normal.webp'];

export function useMaterials() {
  const maps = useTexture(FILES);
  return useMemo(() => {
    const copy = (i: number, repeat: number, angle = 0) => {
      const t = maps[i].clone();
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat, repeat);
      t.rotation = angle;
      t.anisotropy = 8;
      t.colorSpace = i % 2 ? THREE.NoColorSpace : THREE.SRGBColorSpace;
      t.needsUpdate = true;
      return t;
    };
    const make = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, ...o });
    const metal = (color: number, roughness: number) => make({ color, metalness: 1, roughness });
    return {
      twill: make({ map: copy(0, 3.6), normalMap: copy(1, 3.6), normalScale: new THREE.Vector2(0.9, 0.9), metalness: 0.55, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.06 }),
      ud0: make({ map: copy(2, 1.2), normalMap: copy(3, 1.2), metalness: 0.5, roughness: 0.46 }),
      ud45: make({ map: copy(2, 1.2, Math.PI / 4), normalMap: copy(3, 1.2, Math.PI / 4), metalness: 0.5, roughness: 0.46 }),
      film: make({ color: 0x4b91b9, roughness: 0.18, transparent: true, opacity: 0.62, clearcoat: 1, depthWrite: false }),
      core: make({ color: 0xc9d0d4, metalness: 0.75, roughness: 0.38 }),
      titanium: metal(0xb9c0c5, 0.22),
      steel: metal(0x4a545c, 0.3),
      cuff: metal(0xb9c0c5, 0.32),
      ring: metal(0x59636b, 0.25),
      propeller: metal(0xb4bcc2, 0.25),
      nickel: metal(0x8b949b, 0.36),
      paint: make({ color: 0x8794a0, metalness: 0.25, roughness: 0.5 }),
      window: make({ color: 0x0a1016, metalness: 0.6, roughness: 0.12 }),
      sea: make({ color: 0x12344a, metalness: 0.35, roughness: 0.16, vertexColors: true, transparent: true }),
    };
  }, [maps]);
}
export type Materials = ReturnType<typeof useMaterials>;
