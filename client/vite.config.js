import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Vite forwards browser API requests to Express while development servers run separately.
export default defineConfig({
  devtools: {
    apply: 'serve',
  },
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
