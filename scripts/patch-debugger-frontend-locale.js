const fs = require('fs');
const path = require('path');

const localesDir = path.join(
  __dirname,
  '..',
  'node_modules',
  '@react-native',
  'debugger-frontend',
  'dist',
  'third-party',
  'front_end',
  'core',
  'i18n',
  'locales',
);

const fallbackSource = path.join(localesDir, 'en-US.json');

if (!fs.existsSync(fallbackSource)) {
  console.log('@react-native/debugger-frontend locales folder not found, skipping patch');
  process.exit(0);
}

// The RN DevTools frontend only ships en-US.json and zh.json, but its own
// i18n module lists dozens of locales (including the OS's system locale) as
// "supported". Opening the debugger UI on a machine whose locale isn't one
// of those two crashes dev-middleware with ENOENT while serving the missing
// locale file. Stub every missing locale with the en-US strings so the
// debugger UI falls back to English instead of crashing.
const supportedLocales = [
  'af', 'am', 'ar', 'as', 'az', 'be', 'bg', 'bn', 'bs', 'ca', 'cs', 'cy',
  'da', 'de', 'el', 'en-GB', 'es-419', 'es', 'et', 'eu', 'fa', 'fi', 'fil',
  'fr-CA', 'fr', 'gl', 'gu', 'he', 'hi', 'hr', 'hu', 'hy', 'id', 'is', 'it',
  'ja', 'ka', 'kk', 'km', 'kn', 'ko', 'ky', 'lo', 'lt', 'lv', 'mk', 'ml',
  'mn', 'mr', 'ms', 'my', 'ne', 'nl', 'no', 'or', 'pa', 'pl', 'pt-PT', 'pt',
  'ro', 'ru', 'si', 'sk', 'sl', 'sq', 'sr-Latn', 'sr', 'sv', 'sw', 'ta',
  'te', 'th', 'tr', 'uk', 'ur', 'uz', 'vi', 'zh-HK', 'zh-TW', 'zu',
];

let patchedCount = 0;

for (const locale of supportedLocales) {
  const targetFile = path.join(localesDir, `${locale}.json`);

  if (!fs.existsSync(targetFile)) {
    fs.copyFileSync(fallbackSource, targetFile);
    patchedCount += 1;
  }
}

if (patchedCount > 0) {
  console.log(
    `Patched @react-native/debugger-frontend: added ${patchedCount} missing locale file(s) (fallback to en-US)`,
  );
} else {
  console.log('@react-native/debugger-frontend locale files already present');
}
