module.exports = {
  preset: '@react-native/jest-preset',
  testEnvironment: 'node',
  globalSetup: '<rootDir>/jest.globalSetup.js',
  testMatch: [
    '<rootDir>/src/**/*.test.{js,jsx,ts,tsx}',
    '<rootDir>/__tests__/**/*.test.{js,jsx,ts,tsx}',
    '<rootDir>/backend/**/*.test.js',
  ],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'mjs', 'json'],
  modulePathIgnorePatterns: [
    '<rootDir>/ios/',
    '<rootDir>/android/',
  ],
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/ios/',
    '<rootDir>/android/',
  ],
  watchPathIgnorePatterns: ['<rootDir>/ios/', '<rootDir>/android/'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  transform: {
    '^.+\\.(mjs|[tj]sx?)$': '<rootDir>/jest.transformer.js',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(\\.pnpm|@noble|@react-native[^/]*|@react-navigation|@notifee|@ptomasroos|react-native[^/]*)/)',
  ],
  moduleNameMapper: {
    '\\.(png|jpg|jpeg|webp)$': '<rootDir>/__mocks__/fileMock.js',
    '\\.svg$': '<rootDir>/__mocks__/svgMock.js',
  },
};