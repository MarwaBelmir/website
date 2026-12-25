import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const api = `http://localhost:${loadEnv(mode, '..', '').PORT || 4080}`
  return {
    plugins: [vue()],
    server: { port: 5180, strictPort: true, proxy: { '/api': api, '/uploads': api } },
  }
})
