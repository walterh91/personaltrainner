import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,woff2}'] },
      // Nombre e ícono provisorios: todavía no hay nombre ni logo.
      manifest: {
        name: 'Entrenamiento',
        short_name: 'Entreno',
        lang: 'es-AR',
        display: 'standalone',
        start_url: '/',
        theme_color: '#2743e0',
        background_color: '#eef1f8',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
});
