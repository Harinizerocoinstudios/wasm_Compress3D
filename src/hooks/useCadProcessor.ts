import { useState, useEffect, useCallback } from 'react';

export const useCadProcessor = () => {
  const [isReady, setIsReady] = useState(false);
  const [wasm, setWasm] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initEngine = async () => {
      try {
        // The @vite-ignore magic stops the "Module Not Found" error
        const module = await import(/* @vite-ignore */ '../pkg/drone_processor.js');
        
        // Initialize the WASM memory
        await module.default(); 
        
        setWasm(module);
        setIsReady(true);
        console.log("✅ Drone CAD Engine (Rust) Loaded");
      } catch (err) {
        console.warn("WASM not built yet. Run 'wasm-pack build' in the drone_processor folder.");
        setError("Engine initializing...");
      }
    };

    initEngine();
  }, []);

  const processStep = useCallback(async (data: Uint8Array) => {
    if (!isReady || !wasm) return null;
    
    // This calls the real Rust function from your lib.rs
    try {
      const result = wasm.process_step_to_mesh(data);
      return {
        vertices: new Float32Array(result.vertices),
        indices: new Uint32Array(result.indices),
        normals: result.normals ? new Float32Array(result.normals) : null
      };
    } catch (e) {
      console.error("Rust processing failed:", e);
      return null;
    }
  }, [isReady, wasm]);

  return { isReady, error, processStep, processIges: processStep };
};