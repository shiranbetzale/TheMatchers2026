const fs = require('fs');
const path = require('path');

// Newer Xcode versions no longer ship Simulator.app under
// <developer dir>/Applications, but the React Native CLI opens it
// unconditionally and fails. Only open it when it exists; the simulator is
// still booted through `xcrun simctl boot` afterwards.
const searchFrom = [
  path.join(__dirname, '..', 'node_modules', '@react-native-community'),
  path.join(__dirname, '..', 'node_modules', '.pnpm'),
];
const relativeTarget = path.join(
  'build',
  'commands',
  'runCommand',
  'runOnSimulator.js',
);
const original =
  "_child_process().default.execFileSync('open', [`${activeDeveloperDir}/Applications/Simulator.app`, '--args', '-CurrentDeviceUDID', simulator.udid]);";
const patched =
  "if (require('fs').existsSync(`${activeDeveloperDir}/Applications/Simulator.app`)) {\n    " +
  original +
  '\n  }';

const findTargets = () => {
  const targets = [];

  for (const root of searchFrom) {
    if (!fs.existsSync(root)) {
      continue;
    }

    const packages = fs
      .readdirSync(root)
      .filter(name => name.startsWith('cli-platform-apple') || name.includes('cli-platform-apple@'));

    for (const name of packages) {
      const base = name.includes('@')
        ? path.join(root, name, 'node_modules', '@react-native-community', 'cli-platform-apple')
        : path.join(root, name);
      const file = path.join(base, relativeTarget);

      if (fs.existsSync(file)) {
        targets.push(file);
      }
    }
  }

  return targets;
};

const targets = findTargets();

if (!targets.length) {
  console.log('cli-platform-apple runOnSimulator.js not found, skipping patch');
  process.exit(0);
}

for (const file of targets) {
  const source = fs.readFileSync(file, 'utf8');

  if (source.includes("existsSync(`${activeDeveloperDir}/Applications/Simulator.app`)")) {
    console.log('cli-platform-apple simulator patch already applied');
  } else if (source.includes(original)) {
    fs.writeFileSync(file, source.replace(original, patched));
    console.log('Patched cli-platform-apple to skip a missing Simulator.app');
  } else {
    console.log('cli-platform-apple runOnSimulator.js changed, skipping patch');
  }
}
