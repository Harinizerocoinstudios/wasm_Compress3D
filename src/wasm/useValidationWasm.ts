import { useState, useEffect } from 'react';
import init, { validate_3d_header } from '../wasm/validator'; // Path to your compiled rust-wasm

export const useValidationWasm = () => {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    init().then(() => setIsReady(true));
  }, []);

  return { isReady, validate: validate_3d_header };
};