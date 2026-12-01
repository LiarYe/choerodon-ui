const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { files, inventory, revision } = require('../tests/legacy-renderer');

const [directory, ...requested] = process.argv.slice(2);
const instructions = `React 16 baseline (${revision}):\n  git worktree add --detach ../c7n-baseline16 ${revision}\n  npm --prefix ../c7n-baseline16 ci --legacy-peer-deps\n  node scripts/test-react16.js ../c7n-baseline16 [suite paths...]\n  # Historical Node demo snapshots (same baseline checkout):\n  npm --prefix ../c7n-baseline16 run compile\n  npm --prefix ../c7n-baseline16 run test-node`;
if (!directory || directory === '--list') {
  console.log(instructions);
  Object.entries(inventory).forEach(([reason, suites]) => suites.forEach(file => console.log(`${reason}: ${file}`)));
  process.exitCode = directory ? 0 : 1;
} else {
  const cwd = fs.realpathSync(directory);
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  if (git('rev-parse', 'HEAD') !== revision || git('status', '--porcelain', '--untracked-files=no')) {
    throw new Error(`A clean baseline checkout is required.\n${instructions}`);
  }
  ['react', 'react-dom'].forEach(name => {
    const { version } = require(path.join(cwd, 'node_modules', name, 'package.json'));
    if (version !== '16.14.0') throw new Error(`${name}: expected baseline 16.14.0, got ${version}`);
  });
  const suites = requested.length ? requested : files;
  suites.forEach(file => {
    if (!files.includes(file)) throw new Error(`Not an isolated renderer suite: ${file}`);
  });
  execFileSync(process.execPath, [path.join(cwd, 'node_modules/jest/bin/jest.js'), '--config', '.jest.mobx-source.js', '--runInBand', '--ci', '--runTestsByPath', ...suites], {
    cwd, stdio: 'inherit', env: { ...process.env, REACT: '16', LIB_DIR: 'components', NODE_ENV: 'test' },
  });
}
