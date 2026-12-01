/**
 * eslint.config.js – ESLint "flat config".
 *
 * WHAT: ESLint reads our code and reports likely bugs (unused variables, broken hook rules,
 *       inaccessible markup…) before the code ever runs.
 * WHY:  Catching mistakes automatically is cheaper than finding them in the browser.
 * HOW:  `npm run lint` checks everything, `npm run lint:fix` fixes what it safely can.
 *       Formatting (spaces, quotes) is Prettier's job, so `eslint-config-prettier`
 *       switches off every ESLint rule that would argue with Prettier.
 */
import js from '@eslint/js'; // ESLint's own recommended JavaScript rules
import globals from 'globals'; // lists of known global variables (window, document, process…)
import reactHooks from 'eslint-plugin-react-hooks'; // enforces the "Rules of Hooks"
import reactRefresh from 'eslint-plugin-react-refresh'; // keeps Fast Refresh working in dev
import jsxA11y from 'eslint-plugin-jsx-a11y'; // accessibility (a11y) checks for JSX
import prettier from 'eslint-config-prettier'; // turns off style rules Prettier handles

export default [
  // Folders ESLint should never look at (generated output and installed packages)
  { ignores: ['node_modules/**', 'dist/**', 'coverage/**'] },

  // Base: the recommended JavaScript rules
  js.configs.recommended,

  // Accessibility: labels on inputs, alt text on images, keyboard-friendly clicks…
  jsxA11y.flatConfigs.recommended,

  // Our app code runs in the browser and uses ES modules + JSX
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } }, // allow <Tags/> inside .jsx files
      globals: { ...globals.browser },
    },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // A .jsx file should only export components, otherwise Fast Refresh must reload the page
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // Allow unused names that start with "_" (e.g. an ignored function argument)
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },

  // Config files and scripts run in Node.js, not in the browser
  {
    // shadcn/ui files export helpers (e.g. buttonVariants) next to their components
    files: ['src/components/ui/**/*.{js,jsx}'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    files: ['*.config.js'],
    languageOptions: { globals: { ...globals.node } },
  },

  // Tests run in Vitest: they know describe/it/expect/vi and Node globals
  {
    files: ['tests/**/*.{js,jsx}'],
    languageOptions: { globals: { ...globals.node, ...globals.vitest } },
    rules: { 'react-refresh/only-export-components': 'off' },
  },

  // Must be LAST so it can switch off conflicting style rules
  prettier,
];
