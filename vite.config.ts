import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import cesium from 'vite-plugin-cesium'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react(), cesium()],
  resolve: {
    alias: { '@': resolve(__dirname, 'src') },
  },
})
