import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  // host: true deixa abrir a app no telemóvel pela rede wifi de casa
  server: { host: true, port: 5173 },
  test: {
    environment: 'node',
    setupFiles: ['fake-indexeddb/auto'],
  },
})
