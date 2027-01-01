import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Installable PWA. App state lives in localStorage and photos in IndexedDB,
// so once the shell is cached the app works without a signal.
// A private build reads real farm data from a file outside the repository: ROTA_FARM_JSON=C:/.../farm.json.
// Without it the app is the public demo and '@farm-data' is null.
const farmJson = process.env.ROTA_FARM_JSON ? resolve(process.env.ROTA_FARM_JSON) : resolve(import.meta.dirname, './src/farm.none.json')

export default defineConfig({
  resolve: { alias: { '@farm-data': farmJson, '@': resolve(import.meta.dirname, './src') } },
  server: { fs: { allow: [import.meta.dirname, farmJson] } },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Rota Unica (demo)',
        short_name: 'Rota Unica',
        description: 'Public demo with fake data only.',
        theme_color: '#2e7d32',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        icons: [{ src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg}'],
        importScripts: ['push-sw.js'], // phone notifications
      },
    }),
  ],
})
