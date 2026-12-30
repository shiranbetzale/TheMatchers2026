// Lint scope: JavaScript (backend and tooling) plus TypeScript and TSX (app).
// The TypeScript rules and the React Hooks plugin come from
// @react-native/eslint-config, which is already a dev dependency, so no
// additional package is needed. The preset's other blocks (Flow handling for
// .js files) are not used, because they fail on this repository's test files.
const rnFlat = require('@react-native/eslint-config/flat');

const rnTypeScript = rnFlat.find(
  config =>
    Array.isArray(config.files) &&
    config.files.length === 2 &&
    config.files[0] === '**/*.ts' &&
    config.files[1] === '**/*.tsx',
);

const rnHooks = rnFlat.find(
  config => config.plugins && config.plugins['react-hooks'],
);

module.exports = [
  {
    ignores: [
      'android/**',
      'ios/**',
      'node_modules/**',
      'coverage/**',
      'backend/node_modules/**',
      'babel.config.js',
      'metro.config.js',
    ],
  },
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        console: 'readonly',
        module: 'readonly',
        require: 'readonly',
        process: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        __dirname: 'readonly',
      },
    },
    rules: {},
  },
  {
    ...rnTypeScript,
    files: ['**/*.ts', '**/*.tsx'],
    plugins: {
      ...(rnTypeScript.plugins || {}),
      ...(rnHooks ? {'react-hooks': rnHooks.plugins['react-hooks']} : {}),
    },
  },
];
