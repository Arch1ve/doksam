import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // DOKSAM_BASE нужен только для отдельной превью-сборки; по умолчанию сайт живёт в корне.
  base: process.env.DOKSAM_BASE || '/',
  build: {
    // Vite 8 по умолчанию собирает под Safari 16.4+ (в CSS медиазапросы вида (width<=768px)).
    // Держим совместимость примерно с Safari/iOS 14.
    target: ['es2019', 'safari14', 'ios14'],
    cssTarget: ['safari14', 'ios14'],
  },
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
})
