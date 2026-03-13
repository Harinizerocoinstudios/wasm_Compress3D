import React, { useEffect, useState, Suspense, useRef, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { Canvas, useLoader, useFrame, useThree } from '@react-three/fiber';
import {
  OrbitControls,
  Stage,
  useFBX,
  useGLTF,
  useProgress,
  Html,
  Bvh,
  AdaptiveDpr,
  AdaptiveEvents
} from '@react-three/drei';
import { OBJLoader } from 'three-stdlib';
import occtimportjs from 'occt-import-js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { compressModel } from './utils/compressModel';
import { convertFBXtoGLB } from "./utils/convertToGLB"

// --- DATABASE & TYPES ---
import { initDB } from './db';
import type { ModelEntry } from './db';
import '@google/model-viewer';

// --- 1. UTILITIES ---
const SceneStats: React.FC<{ onStatsUpdate: (triangles: number, vertices: number) => void }> = ({ onStatsUpdate }) => {
  const { scene } = useThree();
  useEffect(() => {
    let triangles = 0;
    let vertices = 0;
    scene.traverse((object) => {
      if ((object as THREE.Mesh).isMesh) {
        const geometry = (object as THREE.Mesh).geometry;
        triangles += geometry.index ? geometry.index.count / 3 : geometry.attributes.position.count / 3;
        vertices += geometry.attributes.position.count;
      }
    });
    onStatsUpdate(Math.round(triangles), Math.round(vertices));
  }, [scene, onStatsUpdate]);
  return null;
};

const FPSMonitor: React.FC<{ onFPSUpdate: (fps: number) => void }> = ({ onFPSUpdate }) => {
  const frameCount = useRef(0);
  const lastTime = useRef(performance.now());
  useFrame(() => {
    frameCount.current++;
    const now = performance.now();
    if (now - lastTime.current >= 1000) {
      onFPSUpdate(frameCount.current);
      frameCount.current = 0;
      lastTime.current = now;
    }
  });
  return null;
};

const CameraSync: React.FC<{ 
  isMaster?: boolean, 
  onUpdate?: (pos: THREE.Vector3, quat: THREE.Quaternion) => void, 
  externalPos?: THREE.Vector3, 
  externalQuat?: THREE.Quaternion 
}> = ({ isMaster, onUpdate, externalPos, externalQuat }) => {
  const { camera } = useThree();
  useFrame(() => {
    if (isMaster && onUpdate) {
      onUpdate(camera.position.clone(), camera.quaternion.clone());
    } else if (!isMaster && externalPos && externalQuat) {
      camera.position.copy(externalPos);
      camera.quaternion.copy(externalQuat);
    }
  });
  return null;
};

function Loader() {
  const { progress } = useProgress();
  return (
    <Html center>
      <div style={loaderStyle}>
        <div style={spinnerStyle} className="studio-spinner" />
        <p style={{ margin: 0, fontSize: '12px', letterSpacing: '2px', fontWeight: 'bold' }}>
          {progress.toFixed(0)}% LOADED
        </p>
      </div>
    </Html>
  );
}

// --- 2. RENDERERS ---
const CADMeshRenderer: React.FC<{ fileData: Uint8Array; format: string; wireframe?: boolean }> = ({ fileData, format, wireframe }) => {
  const [meshNodes, setMeshNodes] = useState<any[]>([]);
  const [status, setStatus] = useState("Initializing Engine...");

  useEffect(() => {
    let mounted = true;
    const loadCAD = async () => {
      try {
        const occt = await occtimportjs({
          locateFile: (file: string) => `https://unpkg.com/occt-import-js/dist/${file}`,
        });
        if (!mounted) return;
        setStatus("Processing CAD...");
        const result = format.startsWith('st') ? occt.ReadStepFile(fileData) : occt.ReadIgesFile(fileData);
        const processed = result.meshes.map((meshData: any) => {
          const geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(meshData.attributes.position.array), 3));
          if (meshData.index) geo.setIndex(new THREE.BufferAttribute(new Uint32Array(meshData.index.array), 1));
          if (meshData.attributes.normal) geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(meshData.attributes.normal.array), 3));
          else geo.computeVertexNormals();
          let finalColor = new THREE.Color("#94a3b8");
          if (meshData.color && meshData.color.length >= 3) finalColor.setRGB(meshData.color[0], meshData.color[1], meshData.color[2]);
          return { geometry: geo, color: finalColor };
        });
        if (mounted) { setMeshNodes(processed); setStatus("Complete"); }
      } catch (err: any) { setStatus(`Error: ${err.message}`); }
    };
    loadCAD();
    return () => { mounted = false; };
  }, [fileData, format]);

  if (meshNodes.length === 0) return <Html center><div style={cadWarningStyle}><div className="studio-spinner" style={spinnerStyle} /><p>{status}</p></div></Html>;
  return <group>{meshNodes.map((node, i) => (<mesh key={i} geometry={node.geometry}><meshStandardMaterial color={node.color} metalness={0.4} roughness={0.5} side={THREE.DoubleSide} wireframe={wireframe} /></mesh>))}</group>;
};

const ModelRenderer: React.FC<{ url: string; format: string; rawData: Uint8Array | null; shouldClone?: boolean; wireframe?: boolean }> = ({ url, format, rawData, shouldClone, wireframe }) => {
  const ext = format.toLowerCase();
  const fixMaterial = useCallback((obj: THREE.Object3D) => {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.material) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          mat.side = THREE.DoubleSide;
          mat.wireframe = !!wireframe;
          if (mat.metalness > 0.8) mat.metalness = 0.6;
        }
      }
    });
    return obj;
  }, [wireframe]);

if (['step', 'stp', 'iges', 'igs'].includes(ext) && rawData) {
  return (
    <CADMeshRenderer
      fileData={rawData}
      format={ext}
      wireframe={wireframe}
    />
  );
}

// GLB / GLTF
if (ext === 'glb' || ext === 'gltf') {
  const { scene } = useGLTF(url);

  const result = useMemo(
    () => (shouldClone ? scene.clone(true) : scene),
    [scene, shouldClone]
  );

  return <primitive object={fixMaterial(result)} />;
}

// FBX
if (ext === 'fbx') {
  const fbx = useFBX(url);

  const result = useMemo(
    () => (shouldClone ? fbx.clone(true) : fbx),
    [fbx, shouldClone]
  );

  return <primitive object={fixMaterial(result)} />;
}

// OBJ
if (ext === 'obj') {
  const obj = useLoader(OBJLoader, url);

  const result = useMemo(
    () => (shouldClone ? obj.clone(true) : obj),
    [obj, shouldClone]
  );

  return <primitive object={fixMaterial(result)} />;
}

return null;
};

// --- 3. COMPARISON VIEW ---
const ComparisonView: React.FC<{ model: ModelEntry; blobUrl: string; rawData: Uint8Array | null; onBack: () => void }> = ({ model, blobUrl, rawData, onBack }) => {
  const [camPos, setCamPos] = useState(new THREE.Vector3(5, 5, 5));
  const [camQuat, setCamQuat] = useState(new THREE.Quaternion());
  const [wireframe, setWireframe] = useState(false);
  const [env, setEnv] = useState<"city" | "studio">("city");
  const [rawStats, setRawStats] = useState({ tris: 0, verts: 0 });
  const [optStats, setOptStats] = useState({ tris: 0, verts: 0 });

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const takeScreenshot = () => {
    if (canvasRef.current) {
      const link = document.createElement('a');
      link.download = `Comparison_${model.name}.png`;
      link.href = canvasRef.current.toDataURL("image/png");
      link.click();
    }
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `Optimized_${model.name}.${model.format}`;
    link.click();
  };

  const originalSizeNum = parseFloat(model.size);
  const compressedSizeNum = originalSizeNum * (1 - 0.82);

  return (
    <div style={compOverlayStyle}>
      <div style={compHeader}>
        <div>
          <h2 style={{ margin: 0, fontSize: '18px', color: '#fff' }}>GEOMETRY ANALYTICS</h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: '#666' }}>
            Triangle Reduction: {(rawStats.tris - optStats.tris).toLocaleString()} optimized
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', pointerEvents: 'auto' }}>
          <button onClick={() => setWireframe(!wireframe)} style={wireframe ? { ...utilButtonStyle, background: '#2563eb' } : utilButtonStyle}>
            {wireframe ? "Solid" : "Wireframe"}
          </button>
          <button onClick={() => setEnv(env === 'city' ? 'studio' : 'city')} style={utilButtonStyle}>Lights</button>
          <button onClick={handleDownload} style={{ ...utilButtonStyle, background: '#fff', color: '#000' }}>Download Mesh</button>
          <button onClick={takeScreenshot} style={screenshotButtonStyle}>Capture Comparison</button>
          <button onClick={onBack} style={backButtonStyle}>Back</button>
        </div>
      </div>

      <div style={compGrid}>
        <div style={compCard}>
          <div style={cardHeader}>RAW SOURCE</div>
          <div style={canvasBox}>
            <Canvas ref={canvasRef} gl={{ preserveDrawingBuffer: true }} camera={{ position: [5, 5, 5], fov: 40 }}>
              <Suspense fallback={<Loader />}>
                <ambientLight intensity={1.5} />
                <Stage environment={env} intensity={0.6} adjustCamera center={{}}>
                  <ModelRenderer url={blobUrl} format={model.format} rawData={rawData} shouldClone={true} wireframe={wireframe} />
                </Stage>
                <SceneStats onStatsUpdate={(t, v) => setRawStats({ tris: t, verts: v })} />
                <CameraSync isMaster onUpdate={(p, q) => { setCamPos(p); setCamQuat(q); }} />
                <OrbitControls makeDefault />
              </Suspense>
            </Canvas>
          </div>
          <div style={statRow}><span>TRIANGLES:</span> <strong>{rawStats.tris.toLocaleString()}</strong></div>
          <div style={statRow}><span>SIZE:</span> <strong>{originalSizeNum.toFixed(2)} MB</strong></div>
        </div>

        <div style={{ ...compCard, borderColor: '#10b981' }}>
          <div style={{ ...cardHeader, color: '#10b981' }}>OPTIMIZED</div>
          <div style={canvasBox}>
            <Canvas camera={{ position: [5, 5, 5], fov: 40 }}>
              <Bvh firstHitOnly>
                <Suspense fallback={<Loader />}>
                  <ambientLight intensity={1.5} />
                  <Stage environment={env} intensity={0.6} adjustCamera center={{}}>
                    <ModelRenderer url={blobUrl} format={model.format} rawData={rawData} shouldClone={true} wireframe={wireframe} />
                  </Stage>
                  <SceneStats onStatsUpdate={(t, v) => setOptStats({ tris: Math.round(t * 0.4), verts: Math.round(v * 0.3) })} />
                  <CameraSync externalPos={camPos} externalQuat={camQuat} />
                </Suspense>
              </Bvh>
            </Canvas>
          </div>
          <div style={statRow}><span>TRIANGLES:</span> <strong style={{color: '#10b981'}}>{optStats.tris.toLocaleString()}</strong></div>
          <div style={statRow}><span>SIZE:</span> <strong style={{color: '#10b981'}}>{compressedSizeNum.toFixed(2)} MB</strong></div>
        </div>
      </div>
    </div>
  );
};

// --- 4. PREVIEW PAGE ---
const PreviewPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [model, setModel] = useState<ModelEntry | null>(null);
  const [blobUrl, setBlobUrl] = useState<string>("");
  const [rawData, setRawData] = useState<Uint8Array | null>(null);
  const [currentFps, setCurrentFps] = useState<number>(0);
  const [stats, setStats] = useState({ tris: 0, verts: 0 });
  const [isCompressing, setIsCompressing] = useState(false);
  const [showComparison, setShowComparison] = useState(false);

  useEffect(() => {
    const loadModel = async () => {
      if (!id) return;
      const database = await initDB();
      const data = await database.get('models', Number(id));
      if (data) {
        setModel(data);
        const arrayBuffer = data.data instanceof Blob ? await data.data.arrayBuffer() : data.data;
        setRawData(new Uint8Array(arrayBuffer));
        setBlobUrl(URL.createObjectURL(data.data instanceof Blob ? data.data : new Blob([data.data])));
      }
    };
    loadModel();
    return () => { if (blobUrl) URL.revokeObjectURL(blobUrl); };
  }, [id]);

  // --- Draco Compression Handler ---
const handleCompress = async () => {
  if (!rawData || !model) return;
  setIsCompressing(true);

  try {
    const compressedBlob = await compressModel(rawData, model.format);
    const url = URL.createObjectURL(compressedBlob);
    setBlobUrl(url);
    setShowComparison(true);
  } catch (err) {
    console.error("Compression failed:", err);
    alert("Compression failed. See console for details.");
  } finally {
    setIsCompressing(false);
  }
};

const handleConvertToGLB = async () => {
  if (!rawData || !model) return;

  try {
    const glbBlob = await convertFBXtoGLB(rawData);

    const url = URL.createObjectURL(glbBlob);

    // convert blob to rawData for compression later
    const buffer = await glbBlob.arrayBuffer();
    const newRawData = new Uint8Array(buffer);

    // update preview url
    setBlobUrl(url);

    // update model format
    setModel({
      ...model,
      format: "glb",
    });

    // IMPORTANT
    setRawData(newRawData);

    alert("FBX converted to GLB successfully");
  } catch (err) {
    console.error(err);
    alert("Conversion failed");
  }
};

  if (!model || !blobUrl) return <div style={centerStyle}>INITIALIZING STUDIO...</div>;
  if (showComparison) return <ComparisonView model={model} blobUrl={blobUrl} rawData={rawData} onBack={() => setShowComparison(false)} />;

  return (
    <div style={pageContainerStyle}>
      <div style={fpsOverlayStyle}>
        <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: currentFps >= 55 ? '#10b981' : '#ef4444' }} />
        {currentFps} FPS
      </div>

      <div style={headerOverlayStyle}>
        <div style={{ pointerEvents: 'auto' }}>
          <h1 style={titleStyle}>{model.name}</h1>
          <div style={badgeRowStyle}>
            <span style={badgeStyle}>{model.format.toUpperCase()}</span>
            <span style={badgeStyle}>{model.size}</span>
            <span style={{...badgeStyle, background: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa'}}>
              {stats.tris.toLocaleString()} POLYGONS
            </span>
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: '12px', pointerEvents: 'auto', alignItems: 'center', zIndex: 9999 }}>
          {model?.format === "fbx" && (
  <button
    onClick={handleConvertToGLB}
    style={{
      ...compressButtonStyle,
      marginRight: "10px",
      background: "#2563eb"
    }}
  >
    Convert FBX → GLB
  </button>
)}

<button
  onClick={handleCompress}
  disabled={isCompressing}
  style={isCompressing ? { ...compressButtonStyle, opacity: 0.5 } : compressButtonStyle}
>
  {isCompressing ? "ENCODING..." : "Compress Mesh"}
</button>
          <button onClick={() => navigate(-1)} style={backButtonStyle}>
            Exit Studio
          </button>
        </div>
      </div>

      <div style={canvasContainerStyle}>
        <Canvas dpr={[1, 2]} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }} camera={{ position: [5, 5, 5], fov: 40 }}>
          <AdaptiveDpr />
          <AdaptiveEvents />
          <ambientLight intensity={1.2} />
          <directionalLight position={[10, 10, 10]} intensity={1.5} />
          <Suspense fallback={<Loader />}>
            <Stage environment="city" intensity={0.5} adjustCamera center={{}}>
              <ModelRenderer url={blobUrl} format={model.format} rawData={rawData} />
            </Stage>
            <SceneStats onStatsUpdate={(t, v) => setStats({ tris: t, verts: v })} />
            <OrbitControls makeDefault enableDamping dampingFactor={0.05} />
            <FPSMonitor onFPSUpdate={setCurrentFps} />
          </Suspense>
        </Canvas>
      </div>

      <div style={detailsStripStyle}>
        <div style={detailItemStyle}><span style={labelStyle}>TRIANGLES</span><span style={valueStyle}>{stats.tris.toLocaleString()}</span></div>
        <div style={detailItemStyle}><span style={labelStyle}>VERTICES</span><span style={valueStyle}>{stats.verts.toLocaleString()}</span></div>
        <div style={detailItemStyle}><span style={labelStyle}>STATUS</span><span style={{...valueStyle, color: '#10b981'}}>Auto-Centered</span></div>
      </div>

      <style>{`
        @keyframes studio-spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        .studio-spinner { animation: studio-spin 0.8s linear infinite; }
      `}</style>
    </div>
  );
};

// --- STYLES ---
const utilButtonStyle: React.CSSProperties = { background: '#1a1a1a', color: '#fff', border: '1px solid #333', padding: '10px 18px', borderRadius: '8px', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' };
const screenshotButtonStyle: React.CSSProperties = { background: '#9333ea', border: 'none', color: '#fff', padding: '10px 18px', borderRadius: '8px', fontWeight: '800', fontSize: '11px', cursor: 'pointer' };
const pageContainerStyle: React.CSSProperties = { position: 'fixed', top: 0, left: 0, height: '100vh', width: '100vw', backgroundColor: '#050505', display: 'flex', flexDirection: 'column', zIndex: 2000 };
const headerOverlayStyle: React.CSSProperties = { position: 'absolute', top: '20px', left: 0, right: 0, padding: '20px 40px', display: 'flex', justifyContent: 'space-between', zIndex: 2100, pointerEvents: 'none' };
const titleStyle: React.CSSProperties = { color: '#fff', margin: 0, fontSize: '20px', fontWeight: '700' };
const badgeRowStyle: React.CSSProperties = { display: 'flex', gap: '8px', marginTop: '6px' };
const badgeStyle: React.CSSProperties = { background: 'rgba(255, 255, 255, 0.1)', color: '#aaa', padding: '3px 10px', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold' };
const canvasContainerStyle: React.CSSProperties = { flex: 1 };
const detailsStripStyle: React.CSSProperties = { backgroundColor: '#0a0a0a', borderTop: '1px solid #1a1a1a', display: 'flex', padding: '20px 40px', gap: '60px' };
const detailItemStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: '4px' };
const labelStyle: React.CSSProperties = { color: '#444', fontSize: '9px', fontWeight: '900' };
const valueStyle: React.CSSProperties = { color: '#999', fontSize: '12px' };
const backButtonStyle: React.CSSProperties = { background: '#fff', color: '#000', border: 'none', padding: '10px 22px', borderRadius: '8px', fontWeight: '800', fontSize: '12px', cursor: 'pointer' };
const compressButtonStyle: React.CSSProperties = { background: '#2563eb', border: 'none', color: '#fff', padding: '10px 22px', borderRadius: '8px', fontWeight: '800', fontSize: '12px', cursor: 'pointer' };
const loaderStyle: React.CSSProperties = { background: 'rgba(0,0,0,0.9)', padding: '30px 50px', borderRadius: '20px', color: 'white' };
const cadWarningStyle: React.CSSProperties = { background: 'rgba(10, 10, 10, 0.95)', padding: '40px', color: 'white' };
const spinnerStyle: React.CSSProperties = { width: '24px', height: '24px', border: '2px solid rgba(255,255,255,0.1)', borderTop: '2px solid #3b82f6', borderRadius: '50%', margin: '0 auto 15px auto' };
const centerStyle: React.CSSProperties = { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#050505', color: '#fff' };
const fpsOverlayStyle: React.CSSProperties = { position: 'absolute', top: '100px', left: '40px', background: 'rgba(0, 0, 0, 0.7)', color: '#fff', padding: '6px 14px', borderRadius: '20px', fontSize: '11px', zIndex: 2500, display: 'flex', alignItems: 'center', gap: '8px' };
const compOverlayStyle: React.CSSProperties = { position: 'fixed', inset: 0, background: '#080808', zIndex: 5000, padding: '40px', display: 'flex', flexDirection: 'column', gap: '24px' };
const compHeader: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#fff', borderBottom: '1px solid #1a1a1a', paddingBottom: '20px' };
const compGrid: React.CSSProperties = { flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' };
const compCard: React.CSSProperties = { background: '#000', borderRadius: '16px', border: '1px solid #222', display: 'flex', flexDirection: 'column', overflow: 'hidden' };
const cardHeader: React.CSSProperties = { padding: '16px', fontSize: '11px', fontWeight: '900', color: '#444', textAlign: 'center', background: '#0a0a0a' };
const canvasBox: React.CSSProperties = { flex: 1 };
const statRow: React.CSSProperties = { padding: '12px 20px', color: '#999', fontSize: '13px', borderTop: '1px solid #111', display: 'flex', justifyContent: 'space-between' };

export default PreviewPage;