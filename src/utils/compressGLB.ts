import { NodeIO } from '@gltf-transform/core'
import { KHRDracoMeshCompression } from '@gltf-transform/extensions'
import { draco } from '@gltf-transform/functions'
import draco3d from 'draco3dgltf'

export async function compressGLB(
  buffer: ArrayBuffer
): Promise<ArrayBuffer> {

  const io = new NodeIO()
    .registerExtensions([KHRDracoMeshCompression])
    .registerDependencies({
      'draco3d.encoder': await draco3d.createEncoderModule()
    })

  const document = await io.readBinary(new Uint8Array(buffer))

  await document.transform(
    draco({
      method: 'edgebreaker',
      encodeSpeed: 5,
      decodeSpeed: 5
    })
  )

  const compressed = await io.writeBinary(document)

  return compressed.buffer
}