import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['@react-three/drei', '@react-three/fiber'],
    include: [
      'use-sync-external-store/shim/with-selector.js',
      'use-sync-external-store',
      'three',
      'zustand'
    ]
  }
})
