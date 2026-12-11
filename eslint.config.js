// Configuración de ESLint (formato "flat config").
import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import security from 'eslint-plugin-security';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/coverage/**', '**/node_modules/**'] },

  js.configs.recommended,
  ...tseslint.configs.strict,
  // Detecta patrones peligrosos: eval, regex vulnerables, child_process, etc.
  security.configs.recommended,

  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-ignore': true }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      eqeqeq: ['error', 'always'],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      // Convención del equipo: toda función async lleva await + try/catch, aunque el catch solo relance.
      'no-useless-catch': 'off',
    },
  },

  // Backend: Node. Prohibido console.log (se usa pino).
  {
    files: ['apps/api/**/*.ts'],
    languageOptions: { globals: globals.node },
    rules: { 'no-console': 'error' },
  },

  // Frontend: navegador + reglas de hooks de React. Prohibido dangerouslySetInnerHTML.
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.flat.recommended.rules,
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'Prohibido dangerouslySetInnerHTML salvo aprobación de Ciberseguridad.',
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'localStorage', message: 'Prohibido guardar tokens en el navegador.' },
        { name: 'sessionStorage', message: 'Prohibido guardar tokens en el navegador.' },
      ],
    },
  },

  // Tests: se permite más flexibilidad.
  {
    files: ['**/test/**/*.ts'],
    rules: { '@typescript-eslint/no-non-null-assertion': 'off' },
  },
);
