import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      strategies: "injectManifest",
      srcDir: "client/src",
      filename: "sw.js",
      includeAssets: ["favicon.png", "apple-touch-icon.png"],
      manifest: {
        name: "MurMur",
        short_name: "MurMur",
        description: "Your people. Your conversations. Your space.",
        theme_color: "#000000",
        background_color: "#000000",
        display: "standalone",
        orientation: "portrait",
        scope: "/",
        start_url: "/",
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any maskable" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" }
        ]
      },
      injectManifest: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"]
      },
      devOptions: { enabled: true, type: "module" }
    })
  ],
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
