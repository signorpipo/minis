import * as THREE from 'three';

export const steel = new THREE.MeshStandardMaterial({ color: 0x5a6670, roughness: 0.38, metalness: 0.85 });
export const steelDark = new THREE.MeshStandardMaterial({ color: 0x2a3239, roughness: 0.5, metalness: 0.7 });
export const chrome = new THREE.MeshStandardMaterial({ color: 0xc9d0d6, roughness: 0.15, metalness: 1 });
export const rubber = new THREE.MeshStandardMaterial({ color: 0x15191d, roughness: 0.9 });

export const glass = new THREE.MeshStandardMaterial({
  color: 0xcfefff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.07, depthWrite: false,
});
export const tubeGlass = new THREE.MeshStandardMaterial({
  color: 0xdff6ff, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide,
});

export const stone = new THREE.MeshStandardMaterial({ color: 0x77736d, roughness: 0.95 });
export const debris = new THREE.MeshStandardMaterial({ color: 0x6f7e86, roughness: 0.75, transparent: true, opacity: 0.92 });

export const eggShell = new THREE.MeshStandardMaterial({
  color: 0xffd68a, emissive: 0xffb84d, emissiveIntensity: 2.4, roughness: 0.35,
});
export const eggForming = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, emissive: 0xffb84d, emissiveIntensity: 0.6 });
export const embryo = new THREE.MeshStandardMaterial({ color: 0xc8843a, emissive: 0x7a4410, emissiveIntensity: 0.4, roughness: 0.6 });
export const ink = new THREE.MeshBasicMaterial({ color: 0x0d1714 });

export const miniBody = new THREE.MeshStandardMaterial({ color: 0xf4f8fa, emissive: 0xe8f4ff, emissiveIntensity: 0.12, roughness: 0.5 });
export const miniOld = new THREE.MeshStandardMaterial({ color: 0xa8a29a, emissive: 0x3a3632, emissiveIntensity: 0.3, roughness: 0.7 });
export const outlineDark = new THREE.MeshBasicMaterial({ color: 0x0f1a17, side: THREE.BackSide });
export const outlineDanger = new THREE.MeshBasicMaterial({ color: 0xff5a3d, side: THREE.BackSide });

export const emissiveBasic = (color: number, intensity = 1) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), toneMapped: false });

export type GelMode = 'transmission' | 'fresnel';

/** Gel material. 'transmission' is the real see-through jelly (heavier); 'fresnel' is a cheap glowing shell. */
export function makeGel(color: number, mode: GelMode): THREE.MeshStandardMaterial {
  const c = new THREE.Color(color);
  if (mode === 'transmission') {
    return new THREE.MeshPhysicalMaterial({
      color: c.clone().lerp(new THREE.Color(0xffffff), 0.1),
      transmission: 1,
      thickness: 0.5,
      roughness: 0.12,
      ior: 1.25,
      attenuationColor: c,
      attenuationDistance: 1.6,
      clearcoat: 1,
      clearcoatRoughness: 0.15,
      emissive: c,
      emissiveIntensity: 0.12,
      specularIntensity: 1,
    });
  }
  const m = new THREE.MeshStandardMaterial({
    color: c, emissive: c, emissiveIntensity: 0.45, roughness: 0.2, metalness: 0, transparent: true, opacity: 0.6,
  });
  // Fresnel rim: brighter, whiter edges like light caught in jelly.
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
       float fres = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.2);
       totalEmissiveRadiance += mix(diffuseColor.rgb, vec3(1.0), 0.55) * fres * 1.4;`,
    );
  };
  return m;
}
