import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Tests del frontend: se ejecutan en jsdom, un navegador simulado dentro de Node.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
