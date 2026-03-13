import * as THREE from "three"
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js"
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js"

function toSafeArrayBuffer(data: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(data.byteLength)
  copy.set(data)
  return copy.buffer
}

export async function convertFBXtoGLB(rawData: Uint8Array): Promise<Blob> {

  const loader = new FBXLoader()

  const safeBuffer = toSafeArrayBuffer(rawData)

  const fbxObject = loader.parse(safeBuffer, "")

  // ✅ FIX: remove invalid textures that break GLTFExporter
  fbxObject.traverse((child: any) => {

    if (child.isMesh) {

      const material = child.material

      if (Array.isArray(material)) {
        material.forEach(cleanMaterial)
      } else if (material) {
        cleanMaterial(material)
      }

    }

  })

  function cleanMaterial(material: any) {

    if (material.map && !material.map.image) {
      material.map = null
    }

    if (material.normalMap && !material.normalMap.image) {
      material.normalMap = null
    }

    if (material.roughnessMap && !material.roughnessMap.image) {
      material.roughnessMap = null
    }

    if (material.metalnessMap && !material.metalnessMap.image) {
      material.metalnessMap = null
    }

  }

  // ✅ create a scene and add the model
  const scene = new THREE.Scene()
  scene.add(fbxObject)

  const exporter = new GLTFExporter()

  return new Promise((resolve, reject) => {

    exporter.parse(
      scene,
      (result) => {

        if (!(result instanceof ArrayBuffer)) {
          reject(new Error("GLB export failed"))
          return
        }

        const blob = new Blob(
          [result],
          { type: "model/gltf-binary" }
        )

        resolve(blob)

      },
      (error) => reject(error),
      {
        binary: true,
        trs: false,
        onlyVisible: true,
        truncateDrawRange: true
      }
    )

  })
}