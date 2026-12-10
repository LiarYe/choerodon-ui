const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const manifest = require('../../package.json');

const filename = path.resolve(__dirname, '../../site/legacy-build/install.js');
const source = fs.readFileSync(filename, 'utf8');
const npm = 'npm-cli.js';

function run(result, env = { npm_execpath: npm }) {
  const child = { execPath: process.execPath, env };
  let calls = 0;
  vm.runInNewContext(source, {
    __dirname: path.dirname(filename),
    process: child,
    require(name) {
      assert.strictEqual(name, 'child_process');
      return { spawnSync(executable, args, options) {
        calls += 1;
        assert.strictEqual(executable, process.execPath);
        assert.deepStrictEqual(Array.from(args), [
          npm, 'ci', '--prefix', path.dirname(filename), '--legacy-peer-deps', '--no-audit', '--no-fund',
        ]);
        assert.strictEqual(options.env, undefined); // Inherit the caller's environment.
        assert.strictEqual(options.stdio, 'inherit');
        return result;
      } };
    },
  }, { filename });
  assert.strictEqual(calls, 1);
  return child.exitCode;
}

assert.strictEqual(manifest.scripts.postinstall, undefined);
assert.strictEqual(manifest.scripts['install:site-new'], 'cd site-new && npm run install:site');
assert.strictEqual(manifest.scripts['install:legacy'], undefined);
assert.strictEqual(require('../../site-new/package.json').scripts['install:site'], 'npm install --legacy-peer-deps --no-audit --no-fund');
assert.strictEqual(run({ status: 0 }), 0);
assert.strictEqual(run({ status: 7 }), 7);
assert.strictEqual(run({ status: null, signal: 'SIGTERM' }), 1);
const failure = new Error('spawn failed');
assert.throws(() => run({ error: failure }), error => error === failure);
assert.throws(() => run({}, {}), /npm ci --prefix site\/legacy-build --legacy-peer-deps --no-audit --no-fund/);
process.stdout.write('PASS site install wiring and retained legacy installer contract\n');
