const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const postcss = require('postcss');
const { JSDOM } = require('jsdom');
const SideEffectsFlagPlugin = require('webpack/lib/optimize/SideEffectsFlagPlugin');
const manifest = require('../../package.json');

const root = path.resolve(__dirname, '../..');
const directory = path.join(root, 'dist');
const files = fs.readdirSync(directory);
const scripts = ['', '-pro', '-with-locales', '-pro-with-locales', '-demo-data-mock']
  .flatMap(entry => ['', '.min'].map(suffix => `${manifest.name}${entry}${suffix}.js`));
scripts.forEach(file => assert(files.includes(file), file));
assert(!files.some(file => /\.variables.*\.js/.test(file)));
// Lazy chunks are scripts too, but do not expose a standalone UMD library.
files.filter(file => file.endsWith('.js')).forEach(file => {
  const source = fs.readFileSync(path.join(directory, file), 'utf8');
  new vm.Script(source, { filename: file });
  assert(source.includes('sourceMappingURL='));
});
files.filter(file => /\.(js|css)$/.test(file)).forEach(file => {
  const map = JSON.parse(fs.readFileSync(path.join(directory, `${file}.map`), 'utf8'));
  assert.strictEqual(map.version, 3);
  assert.strictEqual(map.file, file);
  assert(map.sources.length > 0);
});
['choerodon-ui', 'choerodon-ui-pro'].forEach(name => {
  ['', '.min', '.variables', '.variables.min'].forEach(suffix => {
    const css = fs.readFileSync(path.join(directory, `${name}${suffix}.css`), 'utf8');
    assert(css.length > 100000);
    assert(css.includes(name.endsWith('-pro') ? '.c7n-pro-' : '.c7n-'));
    const selectors = new Set();
    postcss.parse(css).walkRules(rule => {
      assert(rule.selector.trim(), `${name}${suffix}: empty selector`);
      rule.selectors.forEach(selector => selectors.add(selector));
    });
    const expected = name.endsWith('-pro')
      ? ['.c7n-pro-btn', '.c7n-pro-btn-primary.c7n-pro-btn-raised', '.c7n-pro-table']
      : ['.c7n-btn', '.c7n-btn-flat.c7n-btn-primary', '.c7n-alert', '.c7n-select'];
    expected.forEach(selector => assert(selectors.has(selector), `${name}${suffix}: missing ${selector}`));
    if (suffix.includes('variables')) assert(css.includes('var(--'));
  });
});
[
  'dist/choerodon-ui.min.js', 'lib/button/style/index.js', 'es/button/style/css.js',
  'pro/lib/table/style/index.js', 'pro/es/table/style/css.js',
  'lib/style/themes/default.less', 'es/style/v2-compatible-reset.css',
  'components/configure/index.tsx', 'components/configure/index.js',
  'lib/configure/index.js', 'es/configure/index.js',
].forEach(file => {
  assert(SideEffectsFlagPlugin.moduleHasSideEffects(file, manifest.sideEffects, new Map()), file);
});
assert(!SideEffectsFlagPlugin.moduleHasSideEffects('es/button/index.js', manifest.sideEffects, new Map()));

const removedReactDomMember = /(?:\.\s*(?:findDOMNode|unmountComponentAtNode|unstable_renderSubtreeIntoContainer)\b|\[\s*['"](?:findDOMNode|unmountComponentAtNode|unstable_renderSubtreeIntoContainer)['"]\s*\]|\b(?:ReactDOM|_?reactDom\d*)\s*(?:\.\s*default\s*)?(?:\.\s*render\b|\[\s*['"]render['"]\s*\]))/i;
const removedReactDomImport = /import\s*\{[^}]*\b(?:findDOMNode|unmountComponentAtNode|unstable_renderSubtreeIntoContainer|render)\b[^}]*\}\s*from\s*['"]react-dom['"]/;

['dist', 'lib', 'es', 'pro/lib', 'pro/es', 'dataset', 'shared'].forEach(output => {
  const directoryPath = path.join(root, output);
  const artifacts = fs.readdirSync(directoryPath, { recursive: true }).filter(file => /\.js(?:\.map)?$/.test(file));
  assert(artifacts.some(file => file.endsWith('.js')) && artifacts.some(file => file.endsWith('.js.map')),
    `${output}: missing compiled JavaScript or source maps`);
  artifacts.concat(output === 'pro/lib' ? [path.join('..', 'index.js')] : []).forEach(file => {
    const filename = path.join(output, file);
    const source = fs.readFileSync(path.join(root, filename), 'utf8');
    if (file.endsWith('.map')) {
      const map = JSON.parse(source);
      (map.sourcesContent || []).forEach((content, index) => {
        if (!content) return;
        assert(!removedReactDomMember.test(content) && !removedReactDomImport.test(content),
          `${filename}: removed React DOM API in ${map.sources[index]}`);
      });
    } else {
      assert(!removedReactDomMember.test(source) && !removedReactDomImport.test(source),
        `${filename}: removed React DOM API`);
    }
  });
});

const dependencies = {
  mobx: 'mobx/dist/mobx.umd.production.min.js',
  moment: 'moment/min/moment.min.js',
};
const sources = Object.fromEntries(Object.entries(dependencies).map(([name, request]) => [
  name, fs.readFileSync(require.resolve(request), 'utf8'),
]));

const needsNavigator = !global.navigator;

function installHost(window) {
  // The Node-loaded renderer needs the same DOM as the bundle under test.
  global.window = window;
  global.document = window.document;
  if (needsNavigator) global.navigator = window.navigator;
  window.React = require('react');
  window.ReactDOM = { ...require('react-dom'), ...require('react-dom/client') };
  Object.values(sources).forEach(source => window.eval(source));
}

async function closeHost(window) {
  // Let the React scheduler finish its queued work before removing the DOM.
  await new Promise(resolve => setImmediate(resolve));
  window.close();
  delete global.window;
  delete global.document;
  if (needsNavigator) delete global.navigator;
}

function evaluateBundle(window, file) {
  // Webpack locates lazy chunks relative to the script that loaded the entry.
  const script = window.document.createElement('script');
  script.src = `/dist/${file}`;
  window.document.head.appendChild(script);
  window.eval(fs.readFileSync(path.join(directory, file), 'utf8'));
}

function assertProDefaults(window, value, label) {
  const context = value.Table.contextType._currentValue;
  const getConfig = key => context.getConfig(key);
  assert.strictEqual(typeof getConfig('tableColumnAlign'), 'function', `${label}: tableColumnAlign`);
  assert.strictEqual(typeof getConfig('renderEmpty'), 'function', `${label}: renderEmpty`);
  assert.strictEqual(getConfig('prefixCls'), 'c7n', `${label}: prefixCls`);
  assert.strictEqual(getConfig('proPrefixCls'), 'c7n-pro', `${label}: proPrefixCls`);
  assert.strictEqual(getConfig('tableRowHeight'), 30, `${label}: tableRowHeight`);
  const dataSet = new value.DataSet({
    fields: [{ name: 'amount', type: 'number' }],
    data: [{ amount: 42 }],
  });
  assert.strictEqual(getConfig('tableColumnAlign')({}, dataSet.getField('amount'), dataSet.current), 'right', `${label}: numeric alignment`);
  const container = window.document.createElement('div');
  window.document.body.appendChild(container);
  const tableRoot = require('react-dom/client').createRoot(container);
  try {
    window.ReactDOM.flushSync(() => tableRoot.render(window.React.createElement(value.Table, {
      dataSet,
      pagination: false,
      columns: [{ name: 'amount', header: 'Amount' }],
    })));
    assert(container.querySelector('.c7n-pro-table'), `${label}: mounted table`);
    assert(container.textContent.includes('42'), `${label}: rendered record`);
  } finally {
    tableRoot.unmount();
    container.remove();
  }
}

async function testFormats(file) {
  for (const format of ['global', 'commonjs', 'amd']) {
    const dom = new JSDOM('', { url: 'http://localhost/', runScripts: 'outside-only' });
    const { window } = dom;
    try {
      installHost(window);
      const modules = {
        react: window.React, 'react-dom': require('react-dom'), 'react-dom/client': require('react-dom/client'),
        mobx: window.mobx, moment: window.moment,
      };
      let value;
      if (format === 'commonjs') {
        window.exports = {};
        window.module = { exports: window.exports };
        window.require = name => {
          assert(Object.prototype.hasOwnProperty.call(modules, name), name);
          return modules[name];
        };
      } else if (format === 'amd') {
        window.define = (names, factory) => {
          value = factory(...names.map(name => {
            assert(Object.prototype.hasOwnProperty.call(modules, name), name);
            return modules[name];
          }));
        };
        window.define.amd = {};
      }
      evaluateBundle(window, file);
      const pro = file.includes('-pro');
      const locales = file.includes('-with-locales');
      const name = locales ? (pro ? 'choerodon-ui/pro' : 'choerodon-ui') : file.slice(0, -3);
      if (format === 'global') value = window[name];
      if (format === 'commonjs') value = window.module.exports;
      assert(value && value.Button && value.Table, `${file}: ${format} exports`);
      if (locales) {
        assert(value.locales && value.locales.zh_CN && value.locales.en_US, `${file}: ${format} locales`);
      }
      if (pro) assertProDefaults(window, value, `${file}: ${format}`);
      console.log(`PASS actual dist ${file}: ${format}, components${locales ? ' + locales' : ''}`);
    } finally {
      await closeHost(window);
    }
  }
}
async function testLoadOrders(file) {
  for (const order of ['pro-only', 'base-pro', 'pro-base']) {
    const dom = new JSDOM('', { url: 'http://localhost/', runScripts: 'outside-only' });
    const { window } = dom;
    try {
      installHost(window);
      const base = file.replace('-pro', '');
      const sequence = order === 'pro-only' ? [file] : order === 'base-pro' ? [base, file] : [file, base];
      sequence.forEach(name => evaluateBundle(window, name));
      const name = file.includes('-with-locales') ? 'choerodon-ui/pro' : file.slice(0, -3);
      assertProDefaults(window, window[name], `${file}: ${order}`);
      console.log(`PASS actual dist ${file}: ${order}, default UI config + Table mount`);
    } finally {
      await closeHost(window);
    }
  }
}
async function main() {
  for (const file of scripts.filter(name => !name.includes('demo-data-mock'))) await testFormats(file);
  for (const file of scripts.filter(name => name.includes('-pro'))) await testLoadOrders(file);
  console.log('PASS actual dist JavaScript syntax, source maps, CSS-only themes, styles and publication sideEffects');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
