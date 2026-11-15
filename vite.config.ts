import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => ({
  // No GitHub Pages a app fica em https://<utilizador>.github.io/diario-fitness/
  base: mode === 'production' ? '/diario-fitness/' : '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icone-apple.png'],
      manifest: {
        name: 'Diário Fitness',
        short_name: 'Diário',
        description: 'Diário pessoal de treino e macros.',
        lang: 'pt-PT',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#101418',
        theme_color: '#101418',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  // host: true deixa abrir a app no telemóvel pela rede wifi de casa
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
  test: {
    environment: 'node',
    setupFiles: ['fake-indexeddb/auto'],
  },
}))
