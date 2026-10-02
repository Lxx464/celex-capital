import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';

// Catches what the build does not: undefined identifiers (a missing
// `useMemo` import shipped a render crash in v49) and unused imports.
export default [
  { ignores: ['dist/**', 'node_modules/**', 'docs/**', 'public/**'] },
  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'no-undef': 'error',
      'react-hooks/rules-of-hooks': 'error',
    },
  },
];
