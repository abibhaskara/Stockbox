import preact from '@preact/preset-vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The Editor Add-on serves one HTML file through HtmlService, so JS and CSS are inlined (ADR-004).
export default defineConfig({
  plugins: [preact(), tailwindcss(), viteSingleFile()],
  build: { outDir: 'dist', emptyOutDir: true },
});
