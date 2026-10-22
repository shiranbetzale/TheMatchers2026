const babel = require('@babel/core');
const babelJest = require('babel-jest').default;

const options = {configFile: './babel.config.js', babelrc: false};
const hoistingTransformer = babelJest.createTransformer(options);

const isTestFile = filename => /\.test\.[jt]sx?$/.test(filename);
const usesEsmImports = src => /^import\s/m.test(src);

// Test files that use ES `import` need jest.mock() hoisted above their
// imports (babel-jest does that). Other test files are written with require()
// after jest.mock() and reference out-of-scope variables in mock factories,
// which the hoisting plugin rejects, so they are transformed without it.
module.exports = {
  ...hoistingTransformer,
  process(src, filename, transformOptions) {
    if (isTestFile(filename) && usesEsmImports(src)) {
      return hoistingTransformer.process(src, filename, transformOptions);
    }

    const result = babel.transformSync(src, {filename, ...options});

    return {code: result?.code || src};
  },
};
