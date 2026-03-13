import React, { useEffect, useState } from 'react';
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import occtimportjs from 'occt-import-js';
import { Html } from '@react-three/drei';

interface CADMeshRendererProps {
  fileData: Uint8Array;
  format: 'step' | 'stp' | 'iges' | 'igs';
}

// Type for each mesh processed
interface ProcessedMesh {
  geometry: THREE.BufferGeometry;
  color: THREE.Color;
}

export const CADMeshRenderer: React.FC<CADMeshRendererProps> = ({ fileData, format }) => {
  const [meshNodes, setMeshNodes] = useState<ProcessedMesh[]>([]);
  const [status, setStatus] = useState("Initializing Engine...");

  useEffect(() => {
    let mounted = true;

    const loadCAD = async () => {
      try {
        setStatus("Loading WASM CAD Engine...");

        const occt = await occtimportjs({
          locateFile: (file: string) => `https://unpkg.com/occt-import-js/dist/${file}`,
        });

        if (!mounted) return;

        setStatus("Processing CAD Data...");

        // Read CAD file
        const result =
          format.startsWith('st')
            ? occt.ReadStepFile(fileData)
            : occt.ReadIgesFile(fileData);

        if (!result || !result.meshes || result.meshes.length === 0) {
          throw new Error("No valid meshes found in CAD file.");
        }

        // Process meshes
        const processed: ProcessedMesh[] = result.meshes.map((meshData: any) => {
          const geo = new THREE.BufferGeometry();

          // Positions
          geo.setAttribute(
            "position",
            new THREE.BufferAttribute(new Float32Array(meshData.attributes.position.array), 3)
          );

          // Indices
          if (meshData.index) {
            geo.setIndex(
              new THREE.BufferAttribute(new Uint32Array(meshData.index.array), 1)
            );
          }

          // Normals
          if (meshData.attributes.normal) {
            geo.setAttribute(
              "normal",
              new THREE.BufferAttribute(new Float32Array(meshData.attributes.normal.array), 3)
            );
          } else {
            geo.computeVertexNormals();
          }

          // Colors
          const color = new THREE.Color("#94a3b8"); // fallback silver
          if (meshData.color && meshData.color.length >= 3) {
            color.setRGB(meshData.color[0], meshData.color[1], meshData.color[2]);
          } else if (meshData.brep_faces && meshData.brep_faces.length > 0) {
            const firstFaceColor = meshData.brep_faces[0].color;
            if (firstFaceColor) {
              color.setRGB(firstFaceColor[0], firstFaceColor[1], firstFaceColor[2]);
            }
          }

          return { geometry: geo, color };
        });

        // Merge all geometries into a single mesh for performance
        const geometries = processed.map(p => p.geometry);
        let mergedGeometry: THREE.BufferGeometry | null = null;

        if (geometries.length > 0) {
          mergedGeometry = BufferGeometryUtils.mergeGeometries(geometries, false);
          mergedGeometry.computeVertexNormals();
        }

        if (mounted) {
          const finalNodes: ProcessedMesh[] = mergedGeometry
            ? [{ geometry: mergedGeometry, color: new THREE.Color("#94a3b8") }]
            : processed;

          setMeshNodes(finalNodes);
          setStatus("Complete");
        }
      } catch (err: any) {
        console.error("CAD Render Error:", err);
        setStatus(`Error: ${err.message || "Failed"}`);
      }
    };

    loadCAD();

    return () => {
      mounted = false;
      meshNodes.forEach(m => m.geometry.dispose());
    };
  }, [fileData, format]);

  if (meshNodes.length === 0) {
    return (
      <Html center>
        <div style={cadWarningStyle}>
          <div style={spinnerStyle} className="studio-spinner" />
          <p style={{ fontSize: '12px', marginTop: '10px', letterSpacing: '1px' }}>{status}</p>
        </div>
      </Html>
    );
  }

  return (
    <group>
      {meshNodes.map((node, i) => (
        <mesh key={i} geometry={node.geometry}>
          <meshStandardMaterial
            color={node.color}
            metalness={0.4}
            roughness={0.5}
            side={THREE.DoubleSide}
            flatShading={false}
          />
        </mesh>
      ))}
    </group>
  );
};

// --- STYLES ---
const cadWarningStyle: React.CSSProperties = {
  background: 'rgba(10, 10, 10, 0.95)',
  backdropFilter: 'blur(15px)',
  padding: '40px',
  borderRadius: '24px',
  border: '1px solid #2563eb',
  textAlign: 'center',
  width: '280px',
  color: 'white'
};

const spinnerStyle: React.CSSProperties = {
  width: '24px',
  height: '24px',
  border: '2px solid rgba(255,255,255,0.1)',
  borderTop: '2px solid #3b82f6',
  borderRadius: '50%',
  margin: '0 auto 15px auto'
};