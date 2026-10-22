module.exports = api => {
  const isTest = api.env('test');

  return {
    presets: ['module:@react-native/babel-preset'],
    plugins: [
      // Tests set process.env.APP_ENV at runtime, so it must not be inlined.
      ...(isTest
        ? []
        : [['transform-inline-environment-variables', {include: ['APP_ENV']}]]),
      ['react-native-reanimated/plugin', {globals: ['__scanCodes']}],
    ],
  };
};
