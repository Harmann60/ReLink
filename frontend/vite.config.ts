import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: './',
  server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
  build: { target: 'es2020', cssCodeSplit: false },
})
