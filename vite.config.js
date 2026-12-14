import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // A DOM in Node: document, window, events. Slow, so only for component tests.
    environment: 'jsdom',
    // Tests import describe/it/expect from "vitest" (no globals to declare).
    globals: false,
    include: ['src/**/*.test.{js,jsx}'],
    setupFiles: ['./src/test/setup.js'],
  },
})
