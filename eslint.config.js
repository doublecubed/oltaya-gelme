import js from '@eslint/js';
import tseslint from 'typescript-eslint';

// Layer boundaries (docs/architecture.md §3). motor/ and hakem/ must run under Node
// and inside a Cloud Function later, so they may not touch the DOM, Preact, Firebase,
// the clock or Math.random.
const pureLayer = {
  'no-restricted-imports': ['error', {
    patterns: [
      { group: ['preact', 'preact/*', '@preact/*'], message: 'motor/ and hakem/ must not import Preact.' },
      { group: ['firebase', 'firebase/*', '@firebase/*'], message: 'motor/ and hakem/ must not import Firebase. Use the Depo adapter.' },
      { group: ['**/ekran/**', '**/ag/**'], message: 'motor/ and hakem/ must not depend on ekran/ or ag/.' },
    ],
  }],
  'no-restricted-properties': ['error',
    { object: 'Math', property: 'random', message: 'Use the seeded RNG (motor/rng.ts).' },
    { object: 'Date', property: 'now', message: 'Use the action server timestamp.' },
  ],
  'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'setTimeout', 'setInterval'],
};

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'functions/lib'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { files: ['src/motor/**/*.ts', 'src/hakem/**/*.ts'], ignores: ['**/*.test.ts'], rules: pureLayer },
  {
    files: ['src/motor/**/*.ts'],
    rules: { 'no-restricted-syntax': ['error', { selector: "NewExpression[callee.name='Date']", message: 'No clock in motor/.' }] },
  },
  {
    files: ['src/ekran/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ group: ['firebase', 'firebase/*'], message: 'Screens talk to Firebase only through ag/.' }] }],
    },
  },
);
