import js from '@eslint/js';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import { analyze } from 'eslint-scope';
import * as espree from 'espree';
import { KEYS } from 'eslint-visitor-keys';
import globals from 'globals';

/**
 * ESLint's own parser and scope analyser (both installed with ESLint), with
 * the analyser's `jsx` option on: a component named in JSX counts as a
 * reference, so `no-undef` reports one that was never imported (a missing
 * MapPin import crashed the homepage's footer, phase H3) and `no-unused-vars`
 * one imported but never used. No React lint plugin needed.
 */
const jsxAwareParser = {
  meta: { name: 'espree-jsx-scope' },
  parseForESLint(code, options) {
    const ast = espree.parse(code, options);
    const scopeManager = analyze(ast, {
      ecmaVersion: typeof options.ecmaVersion === 'number' ? options.ecmaVersion : 2022,
      sourceType: options.sourceType,
      jsx: true,
      childVisitorKeys: KEYS,
      fallback: 'iteration',
    });
    return { ast, scopeManager, visitorKeys: KEYS };
  },
};

export default [
  { ignores: ['dist', 'dist-e2e', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  jsxA11y.flatConfigs.recommended,
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      parser: jsxAwareParser,
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['*.config.js', 'e2e/**/*.js', 'src/**/*.test.{js,jsx}', 'src/test/**/*.{js,jsx}'],
    languageOptions: { globals: { ...globals.node } },
  },
];
