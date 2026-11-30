import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  publicDir: "public",
  optimizeDeps: {
    include: ["jsqr", "qrcode"]
  },
  build: {
    commonjsOptions: {
      include: [/jsqr/, /qrcode/, /node_modules/],
      transformMixedEsModules: true
    }
  },
  server: {
    port: 5173,
    host: true,          // bind to 0.0.0.0 so LAN devices can reach it
    allowedHosts: true,  // allow tunnel hosts (localtunnel, ngrok, etc.)
    cors: true,          // reflect Origin on all dev-server responses
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
      "/socket.io": {
        target: "http://localhost:5000",
        changeOrigin: true,
        ws: true,          // proxy WebSocket upgrade too
      },
    },
  },
});
