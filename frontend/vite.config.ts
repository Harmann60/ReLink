import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({ mode }) => ({
  plugins: [react(), viteSingleFile()],
  base: './',
  server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
  build: {
    target: 'es2020',
    cssCodeSplit: false,
    // Separate passes keep each HTML file usable on its own.
    ...(['guide', 'vote'].includes(mode) && { emptyOutDir: false, copyPublicDir: false, rollupOptions: { input: mode + '.html' } }),
  },
}))
