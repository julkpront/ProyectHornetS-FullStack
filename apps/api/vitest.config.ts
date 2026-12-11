import { defineConfig } from 'vitest/config';

// Carga el .env de la raíz (si existe) para que los tests encuentren TEST_DATABASE_URL.
try {
  process.loadEnvFile('../../.env');
} catch {
  // Sin .env: en CI las variables vienen del propio workflow.
}

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    // Los tests de base de datos comparten la misma BD de pruebas: uno detrás de otro.
    fileParallelism: false,
    testTimeout: 15_000,
  },
});
