import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
  base: './',
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    includeAssets: ['icon.png'],
    workbox: { maximumFileSizeToCacheInBytes: 4_000_000 },
    manifest: { name: 'Hand Drawing Studio', short_name: 'Hands', display: 'standalone',
      start_url: './', background_color: '#252a33', theme_color: '#252a33',
      icons: [{ src: 'icon.png', sizes: '512x512', type: 'image/png' }] },
  })],
});
