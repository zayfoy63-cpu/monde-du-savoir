import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Le client vit dans /client. En dev, Vite tourne sur le port 3000 et
// proxifie les appels API vers le serveur Express (port 3001).
export default defineConfig({
  root: 'client',
  publicDir: false,
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '^/api/.*': 'http://localhost:3001',
      '/uploads': 'http://localhost:3001',
    },
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
});
