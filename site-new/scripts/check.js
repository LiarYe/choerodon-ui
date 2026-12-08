const modes = new Map([
  ['--docs', './check-docs'],
  ['--static', './check-static'],
  ['--production', './check-static'],
  ['--serve', './check-static'],
  ['--hmr', './check-hmr'],
  ['--manual', './check-manual'],
]);
const args = process.argv.slice(2);
if (args.length) {
  if (args.length === 1 && modes.has(args[0])) {
    require(modes.get(args[0]));
  } else {
    const usage = '用法：node scripts/check.js [--docs|--static|--production|--serve|--hmr|--manual]';
    if (args.length === 1 && args[0] === '--help') console.log(usage);
    else {
      console.error(usage);
      process.exitCode = 1;
    }
  }
  return;
}

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');
const aliases = require('../config/aliases');
const manifest = require('../package.json');
const lock = require('../package-lock.json');

const root = path.resolve(__dirname, '../..');
const rootRequire = createRequire(path.join(root, 'package.json'));
assert.equal(require('dumi/package.json').version, manifest.dependencies.dumi);
assert.equal(lock.packages['node_modules/dumi'].version, manifest.dependencies.dumi);

const dependencies = ['react', 'react-dom', 'react-is', 'mobx', 'mobx-react', 'mobx-react-lite'];
for (const name of dependencies) {
  const manifestPath = rootRequire.resolve(`${name}/package.json`);
  const directory = path.dirname(manifestPath);
  const linkedDirectory = aliases[name];
  assert.equal(typeof linkedDirectory, 'string', `缺少 ${name} 的 Webpack 别名`);
  assert.equal(fs.realpathSync(linkedDirectory), fs.realpathSync(directory));
  const { version } = rootRequire(manifestPath);
  if (name === 'react' || name === 'react-dom' || name === 'react-is') {
    assert.match(version, /^19\./);
  }
  console.log(`${name}@${version}: ${manifestPath}`);
}
assert.equal(typeof rootRequire('react-dom/client').createRoot, 'function');

for (const name of ['choerodon-ui', 'choerodon-ui/pro', 'choerodon-ui/lib', 'choerodon-ui/pro/lib', 'choerodon-ui/dataset', 'choerodon-ui/shared']) {
  const target = aliases[`${name}$`] || aliases[name];
  assert.equal(typeof target, 'string', `缺少 ${name} 的 Webpack 别名`);
  assert.ok(fs.existsSync(target), `${name}: ${target} 不存在`);
  const relative = path.relative(root, target);
  assert.ok(/^components(?:-pro|-dataset|-shared)?(?:[\\/]|$)/.test(relative), `${name}: ${target} 未指向根源码`);
  console.log(`${name}: ${target}`);
}
console.log(`dumi@${manifest.dependencies.dumi}: ${require.resolve('dumi/package.json')}`);
