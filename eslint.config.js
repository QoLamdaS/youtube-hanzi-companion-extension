import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/**', 'node_modules/**'] },
  js.configs.recommended,
  { languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
  { files: ['src/**/*.js'], languageOptions: { globals: { ...globals.browser, chrome: 'readonly' } } },
  { files: ['tests/**/*.{js,mjs}'], languageOptions: { globals: { ...globals.node, ...globals.browser, chrome: 'readonly' } } },
  { files: ['scripts/**/*.mjs', '*.js'], languageOptions: { globals: globals.node } }
];
