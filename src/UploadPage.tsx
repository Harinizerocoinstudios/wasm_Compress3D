import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { initDB, getAllFiles, saveFile, type ModelEntry } from './db';
import { useValidationWasm } from './hooks/useValidationWasm';

// --- CUSTOM SVG ICONS ---
const IconBox = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>;
const IconDrone = () => <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 10V4M12 4L9 2M12 4L15 2"/><path d="M12 14v6m0 0-3 2m3-2 3-2"/><path d="M2 12h6m-6 0 2-3m-2 3 2 3"/><path d="M22 12h-6m6 0-2-3m2 3-2 3"/><circle cx="12" cy="12" r="2"/></svg>;
const IconCAD = () => <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="7.5 4.21 12 6.81 16.5 4.21"/><polyline points="7.5 19.79 7.5 14.6 3 12"/><polyline points="21 12 16.5 14.6 16.5 19.79"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>;
const IconTrash = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;

const UploadPage: React.FC = () => {
  const [models, setModels] = useState<ModelEntry[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [storageUsage, setStorageUsage] = useState(0);
  
  const navigate = useNavigate();
  const { isReady, validate } = useValidationWasm(); 

  const cadFormats = ['step', 'stp', 'iges', 'igs'];
  const loadModels = useCallback(async () => {
    const all = await getAllFiles();
    setModels(all);
    const totalMB = all.reduce((acc, m) => acc + (parseFloat(m.size) || 0), 0);
    setStorageUsage(Math.min((totalMB / 1024) * 100, 100));
  }, []);

  useEffect(() => { loadModels(); }, [loadModels]);

  const handleFile = async (file: File) => {
    if (!isReady) return;
    setIsAnalyzing(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const buffer = await file.arrayBuffer();
      const isValid = await validate(new Uint8Array(buffer), ext);
      if (isValid) {
        await saveFile({
          name: file.name, size: (file.size / (1024 * 1024)).toFixed(2) + " MB",
          format: ext, type: file.type, data: file,
        });
        loadModels();
      }
    } finally { setIsAnalyzing(false); }
  };

  return (
    <div className="aero-wrapper">
      <div className="orb orb-1"></div>
      <div className="orb orb-2"></div>

      <div className="content-container">
        <header className="aero-header">
          <div className="brand">
            <h1><span>3D MODELS UPLOADER</span></h1>
            <p className="status-tag">System Ready</p>
          </div>
          
          <div className="storage-glass">
            <div className="storage-meta">
              <span>LOCAL CAPACITY</span>
              <span>{storageUsage.toFixed(1)}%</span>
            </div>
            <div className="progress-track"><div className="progress-thumb" style={{ width: `${storageUsage}%` }}></div></div>
          </div>
        </header>

        <div className={`upload-glass ${isDragging ? 'active' : ''}`}
             onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
             onDragLeave={() => setIsDragging(false)}
             onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFile(e.dataTransfer.files[0]); }}
             onClick={() => document.getElementById('file-input')?.click()}>
          <input type="file" id="file-input" hidden onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
          <div className="upload-icon-container"><IconBox /></div>
          <h3>Initialize Asset Deployment</h3>
          <p>Drop CAD/Mesh telemetry files to sync with hangar</p>
        </div>

        <div className="asset-grid">
          {models.map(m => (
            <div key={m.id} className="asset-card-glass">
              <div className="card-preview">
                <span className="format-badge">{m.format.toUpperCase()}</span>
                <div className="vector-icon">{cadFormats.includes(m.format) ? <IconCAD /> : <IconDrone />}</div>
              </div>
              <div className="card-info">
                <h4>{m.name}</h4>
                <p>{m.size} • Verified Geometry</p>
                <div className="card-footer">
                  <button className="primary-btn" onClick={() => navigate(`/preview/${m.id}`)}>LAUNCH STUDIO</button>
                  <button className="icon-btn" onClick={async () => {
                    const db = await initDB();
                    if(m.id) await db.delete('models', m.id);
                    loadModels();
                  }}><IconTrash /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        :root { --glass: rgba(255, 255, 255, 0.03); --border: rgba(255, 255, 255, 0.08); --accent: #3b82f6; }
        body { background: #050505; color: #fff; font-family: 'Inter', sans-serif; margin: 0; }
        .aero-wrapper { min-height: 100vh; padding: 60px 20px; overflow: hidden; position: relative; }
        .orb { position: absolute; width: 500px; height: 500px; border-radius: 50%; filter: blur(120px); opacity: 0.1; z-index: 0; }
        .orb-1 { background: #3b82f6; top: -10%; right: -5%; }
        .orb-2 { background: #8b5cf6; bottom: -10%; left: -5%; }

        .content-container { max-width: 1100px; margin: 0 auto; position: relative; z-index: 1; }
        .aero-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 50px; }
        .brand h1 { font-size: 24px; font-weight: 800; letter-spacing: 4px; margin: 0; }
        .brand span { font-weight: 200; color: var(--accent); }
        .status-tag { font-size: 9px; letter-spacing: 2px; color: #10b981; text-transform: uppercase; margin-top: 5px; }

        .storage-glass { background: var(--glass); border: 1px solid var(--border); backdrop-filter: blur(20px); padding: 16px; border-radius: 12px; width: 200px; }
        .storage-meta { display: flex; justify-content: space-between; font-size: 10px; font-weight: 700; color: #666; margin-bottom: 8px; }
        .progress-track { height: 3px; background: rgba(255,255,255,0.05); border-radius: 2px; }
        .progress-thumb { height: 100%; background: var(--accent); box-shadow: 0 0 10px var(--accent); transition: 1s ease; }

        .upload-glass { background: var(--glass); border: 1px dashed var(--border); backdrop-filter: blur(20px); border-radius: 20px; padding: 50px; text-align: center; cursor: pointer; transition: 0.3s; }
        .upload-glass:hover { border-color: var(--accent); background: rgba(59, 130, 246, 0.05); }
        .upload-icon-container { margin-bottom: 20px; color: var(--accent); display: flex; justify-content: center; }

        .asset-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 24px; margin-top: 40px; }
        .asset-card-glass { background: var(--glass); border: 1px solid var(--border); backdrop-filter: blur(20px); border-radius: 16px; overflow: hidden; transition: 0.3s; }
        .asset-card-glass:hover { transform: translateY(-5px); border-color: var(--accent); box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
        
        .card-preview { height: 150px; background: rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; position: relative; }
        .format-badge { position: absolute; top: 12px; left: 12px; font-size: 8px; font-weight: 900; background: #fff; color: #000; padding: 3px 7px; border-radius: 4px; }
        .vector-icon { transition: 0.5s cubic-bezier(0.4, 0, 0.2, 1); }
        .asset-card-glass:hover .vector-icon { transform: scale(1.2) rotate(-5deg); filter: drop-shadow(0 0 15px var(--accent)); }

        .card-info { padding: 20px; }
        .card-info h4 { margin: 0; font-size: 14px; font-weight: 600; color: #eee; }
        .card-info p { font-size: 11px; color: #666; margin: 5px 0 20px; }

        .card-footer { display: flex; gap: 8px; }
        .primary-btn { flex: 1; background: var(--accent); color: #fff; border: none; padding: 10px; border-radius: 8px; font-size: 10px; font-weight: 800; cursor: pointer; letter-spacing: 1px; }
        .icon-btn { width: 38px; display: flex; align-items: center; justify-content: center; background: transparent; border: 1px solid var(--border); color: #666; border-radius: 8px; cursor: pointer; transition: 0.2s; }
        .icon-btn:hover { border-color: #ef4444; color: #ef4444; }
      `}</style>
    </div>
  );
};

export default UploadPage;