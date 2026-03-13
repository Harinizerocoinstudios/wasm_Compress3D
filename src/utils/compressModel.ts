import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import { OBJLoader } from 'three-stdlib'
import occtimportjs from 'occt-import-js'
import { compressGLB } from './compressGLB'

/**
 * Convert Uint8Array safely to real ArrayBuffer
 * (Fixes SharedArrayBuffer TypeScript issue)
 */
function toSafeArrayBuffer(data: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(data.byteLength)
  copy.set(data)
  return copy.buffer
}

export async function compressModel(
  rawData: Uint8Array,
  format: string
): Promise<Blob> {

  const scene = new THREE.Scene()
  const ext = format.toLowerCase()

  // --------------------------------------------
  // CAD Loader (STEP / IGES)
  // --------------------------------------------
  async function loadCAD(data: Uint8Array) {
    const occt = await occtimportjs({
      locateFile: (file: string) =>
        `https://unpkg.com/occt-import-js/dist/${file}`
    })

    const result = ext.startsWith('st')
      ? await occt.ReadStepFile(data)
      : await occt.ReadIgesFile(data)

    result.meshes.forEach((meshData: any) => {
      const geometry = new THREE.BufferGeometry()

      geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(
          new Float32Array(meshData.attributes.position.array),
          3
        )
      )

      if (meshData.index) {
        geometry.setIndex(
          new THREE.BufferAttribute(
            new Uint32Array(meshData.index.array),
            1
          )
        )
      }

      if (meshData.attributes.normal) {
        geometry.setAttribute(
          'normal',
          new THREE.BufferAttribute(
            new Float32Array(meshData.attributes.normal.array),
            3
          )
        )
      } else {
        geometry.computeVertexNormals()
      }

      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#94a3b8'),
        metalness: 0.4,
        roughness: 0.5,
        side: THREE.DoubleSide
      })

      const mesh = new THREE.Mesh(geometry, material)
      scene.add(mesh)
    })
  }

  // --------------------------------------------
  // FBX Loader
  // --------------------------------------------
  function loadFBX(data: Uint8Array) {
    const loader = new FBXLoader()
    const safeBuffer = toSafeArrayBuffer(data)
    const object = loader.parse(safeBuffer, '')
    scene.add(object)
  }

  // --------------------------------------------
  // OBJ Loader
  // --------------------------------------------
  function loadOBJ(data: Uint8Array) {
    const loader = new OBJLoader()
    const text = new TextDecoder().decode(data)
    const object = loader.parse(text)
    scene.add(object)
  }

  // --------------------------------------------
  // GLTF / GLB Loader
  // --------------------------------------------
  async function loadGLTF(data: Uint8Array) {
    const loader = new GLTFLoader()

    const blob = new Blob([toSafeArrayBuffer(data)], {
      type: 'application/octet-stream'
    })

    const url = URL.createObjectURL(blob)

    await new Promise<void>((resolve, reject) => {
      loader.load(
        url,
        (gltf) => {
          scene.add(gltf.scene)
          URL.revokeObjectURL(url)
          resolve()
        },
        undefined,
        (err) => {
          URL.revokeObjectURL(url)
          reject(err)
        }
      )
    })
  }

  // --------------------------------------------
  // Choose correct loader
  // --------------------------------------------
  if (['step', 'stp', 'iges', 'igs'].includes(ext)) {
    await loadCAD(rawData)
  }
  else if (ext === 'fbx') {
    loadFBX(rawData)
  }
  else if (ext === 'obj') {
    loadOBJ(rawData)
  }
  else if (ext === 'glb' || ext === 'gltf') {
    await loadGLTF(rawData)
  }
  else {
    throw new Error(`Unsupported format: ${format}`)
  }

  // --------------------------------------------
  // Export (Clean & Safe)
  // --------------------------------------------
  const exporter = new GLTFExporter()

  return new Promise<Blob>((resolve, reject) => {

    exporter.parse(
      scene,
      (result) => {

        if (!(result instanceof ArrayBuffer)) {
          reject(new Error('Export failed'))
          return
        }

        const safeBuffer = toSafeArrayBuffer(new Uint8Array(result))

        const blob = new Blob(
          [safeBuffer],
          { type: 'model/gltf-binary' }
        )

        resolve(blob)
      },
      (error) => reject(error),
      {
        binary: true
      }
    )

  })
}