import preact from '@preact/preset-vite';
import tailwindcss from '@tailwindcss/vite';
import { dirname } from 'node:path';
import { createRequire } from 'node:module';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// @stockbox/ui and its dependencies (Radix, lucide…) import `react`; they live outside this app,
// where `preact` is not resolvable, so alias to absolute paths of this app's preact copy.
const require = createRequire(import.meta.url);
const preactDir = dirname(require.resolve('preact/package.json'));
const compat = `${preactDir}/compat/dist/compat.mjs`;
const jsxRuntime = `${preactDir}/jsx-runtime/dist/jsxRuntime.mjs`;

// The Editor Add-on serves one HTML file through HtmlService, so JS and CSS are inlined (ADR-004).
export default defineConfig({
  plugins: [preact({ reactAliasesEnabled: false }), tailwindcss(), viteSingleFile()],
  resolve: {
    alias: [
      { find: /^react\/jsx-(dev-)?runtime$/, replacement: jsxRuntime },
      { find: /^react-dom\/(client|test-utils)$/, replacement: compat },
      { find: /^react-dom$/, replacement: compat },
      { find: /^react$/, replacement: compat },
      { find: /^preact$/, replacement: `${preactDir}/dist/preact.mjs` },
      { find: /^preact\/hooks$/, replacement: `${preactDir}/hooks/dist/hooks.mjs` },
    ],
    dedupe: ['preact'],
  },
  build: { outDir: 'dist', emptyOutDir: true },
});
