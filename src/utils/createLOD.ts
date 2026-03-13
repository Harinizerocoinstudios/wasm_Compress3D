import * as THREE from "three";

export function createLOD(object: THREE.Object3D) {

  const lod = new THREE.LOD();

  object.traverse((child) => {

    if ((child as THREE.Mesh).isMesh) {

      const mesh = child as THREE.Mesh;

      const geometry = mesh.geometry;
      const material = mesh.material;

      lod.addLevel(new THREE.Mesh(geometry, material), 0);

      const geoMedium = geometry.clone();
      geoMedium.setDrawRange(0, Math.floor(geometry.index?.count! * 0.5));

      lod.addLevel(new THREE.Mesh(geoMedium, material), 10);

      const geoLow = geometry.clone();
      geoLow.setDrawRange(0, Math.floor(geometry.index?.count! * 0.2));

      lod.addLevel(new THREE.Mesh(geoLow, material), 25);

    }

  });

  return lod;
}