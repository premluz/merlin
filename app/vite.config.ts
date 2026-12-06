import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Floor = first versions with native light-dark(). Below it the minifier
    // rewrites light-dark() into @media (prefers-color-scheme) variables, so
    // the app's own color-scheme claim (Dark default, the Theme menu) is
    // ignored and the OS — or an embedding page — decides the scheme.
    cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
  },
  test: {
    css: true,
    // vitest 4's defaultExclude is just node_modules/.git — tsc -b's
    // composite build emits compiled tests into dist/, which vitest
    // would otherwise pick up and run a second time.
    exclude: ['**/node_modules/**', '**/.git/**', '**/dist/**'],
  },
});
