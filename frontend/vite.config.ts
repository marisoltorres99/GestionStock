import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En desarrollo, Vite reenvía /api al backend .NET (perfil "http" de launchSettings.json).
// "npm run build" deja el frontend compilado en el wwwroot del backend, que lo sirve en producción.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:5080',
    },
  },
  build: {
    outDir: '../backend/GestionStock.Api/wwwroot',
    emptyOutDir: true,
  },
})
