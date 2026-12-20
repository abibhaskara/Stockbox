import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Kasir tablet PWA (Step 12c). Service worker, offline queue and printer arrive in 12c.3.
export default defineConfig({
  plugins: [react(), tailwindcss()],
});
