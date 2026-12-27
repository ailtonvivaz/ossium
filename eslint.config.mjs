import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
export default [
  ...nextVitals,
  ...nextTypescript,
  // This migration does not enable React Compiler or rewrite established
  // client state flows. Keep its new advisory diagnostics visible as warnings.
  {
    rules: {
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      'react-hooks/purity': 'warn',
    },
  },
  { ignores: ['.next/**', '.open-next/**', 'dist/**', '.wrangler/**', '.cloudflare/**', 'lib/generated/**', 'ossium.in-audit/**', 'extra/**', 'worker-configuration.d.ts'] },
];
