import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Relative asset URLs, so the build works at a domain root or in a subfolder.
  base: './',
  plugins: [
    react(),
    // Writes the web manifest (name, icon, full-screen display) and a service
    // worker that caches the app, so it installs and opens without a signal.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'icon.svg'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,webp}', '**/sofia-sans-latin-*.woff2'],
        importScripts: ['push.js'],
      },
      manifest: {
        name: 'The Grammy Committee',
        short_name: 'Grammys',
        description: "Friends' choice ballot for the 2027 Grammys",
        display: 'standalone',
        background_color: '#222520',
        theme_color: '#ffffff',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
