import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/Dnevix/',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5180, strictPort: true },
})
