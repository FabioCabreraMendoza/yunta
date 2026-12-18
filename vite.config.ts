/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages sirve el sitio en https://<usuario>.github.io/yunta/
// VITE_BASE permite cambiarlo (p. ej. "/" para un dominio propio).
export default defineConfig({
  base: process.env.VITE_BASE ?? '/yunta/',
  plugins: [react(), tailwindcss()],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
})
