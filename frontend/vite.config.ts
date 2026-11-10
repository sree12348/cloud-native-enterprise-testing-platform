
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8080',
      '/actuator': 'http://localhost:8080',
      '/hello': 'http://localhost:8080',
      '/invalid-endpoint': 'http://localhost:8080',
    },
  },
})
