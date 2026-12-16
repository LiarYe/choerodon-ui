/* eslint-disable no-console -- CLI output is part of the check command's interface. */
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
    // Each mode is intentionally loaded only when selected.
    // eslint-disable-next-line global-require, import/no-dynamic-require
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
const { compileDemo } = require('../config/demo-loader');
const aliases = require('../config/aliases');
const manifest = require('../package.json');
const lock = require('../package-lock.json');

const root = path.resolve(__dirname, '../..');
const rootRequire = createRequire(path.join(root, 'package.json'));
const dumiVersion = lock.packages['node_modules/dumi'].version;
assert.equal(lock.packages[''].dependencies.dumi, manifest.dependencies.dumi);
assert.equal(require('dumi/package.json').version, dumiVersion);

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

const demo = path.join(root, 'components-pro/date-picker/demo/basic.md');
const markdown = fs.readFileSync(demo, 'utf8');
const styleCases = [
  ['components-pro/mentions/demo/async.md', /^\.demo-dynamic-option img\s*\{\s*width: 20px;/m],
  ['components/auto-complete/demo/certain-category.md', /^\.certain-category-search-dropdown \.c7n-select-dropdown-menu-item-group-title\s*\{/m],
  ['components/table/demo/custom-filter-panel.md', /^\.custom-filter-dropdown\s*\{/m],
  ['components/modal/demo/basic.md', /^\.modal-demo-basic-dialog p\s*\{/m],
  ['components/tooltip/demo/placement.md', /^#components-tooltip-demo-placement \.code-box-demo \.c7n-btn\s*\{/m],
];
Promise.all([
  compileDemo(markdown, demo),
  compileDemo(markdown, demo, undefined, true),
  ...styleCases.map(([relative]) => {
    const file = path.join(root, relative);
    return compileDemo(fs.readFileSync(file, 'utf8'), file);
  }),
]).then(([output, styles, ...styleOutputs]) => {
  const [preview, metadata] = output.split('\nexport const demo = ');
  assert.match(preview, /export default function \(\) \{ return \(<Row/);
  assert.doesNotMatch(preview, /createRoot\s*\(/);
  assert.match(metadata, /createRoot\(document\.getElementById\('container'\)\)\.render\(/);
  for (const name of ['row', 'col', 'date-picker', 'quarter-picker']) {
    const styleImport = `import '../../../components-pro/${name}/style';`;
    assert.ok(styles.split('\n').includes(styleImport), `缺少样式入口 ${name}`);
    assert.ok(preview.includes(styleImport), `预览缺少样式入口 ${name}`);
  }
  styleCases.forEach(([relative, selector], index) => {
    const [, serializedCss] = styleOutputs[index].match(/^export const css = (.+);$/m);
    assert.match(JSON.parse(serializedCss), selector, `${relative}: demo CSS selector was changed`);
  });
  console.log('React 19 demo source, generated preview, component styles and demo CSS selectors OK');
}).catch((error) => { console.error(error); process.exitCode = 1; });
