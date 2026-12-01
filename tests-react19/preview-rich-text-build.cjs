// From the repo root: node tests-react19/preview-rich-text-build.cjs <compiled-root> <es|lib> <port|ssr>
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const webpack = require('webpack');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

const [compiledRoot, format, action] = process.argv.slice(2);
assert(compiledRoot && ['es', 'lib'].includes(format) && (action === 'ssr' || Number(action) > 0));
const ssr = action === 'ssr';
const root = path.resolve(compiledRoot);
const out = fs.mkdtempSync(path.join(os.tmpdir(), `c7n-rich-text-${format}-`));
const pro = path.join(root, 'pro', format);
const entry = path.join(pro, 'rich-text', 'index.js');
const configure = path.join(root, format, 'configure', 'index.js');

function publishedDeclarations(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(item => {
    const file = path.join(dir, item.name);
    if (item.isDirectory()) return publishedDeclarations(file);
    return item.isFile() && item.name.endsWith('.d.ts') ? [file] : [];
  });
}
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const declarations = pkg.files.flatMap(name => {
  const dir = path.join(root, name);
  return fs.existsSync(dir) ? publishedDeclarations(dir) : [];
});
assert(declarations.includes(path.join(path.dirname(entry), 'index.d.ts')));
for (const file of declarations) {
  const body = fs.readFileSync(file, 'utf8');
  assert(!/['"](?:react-quill\/lib|parchment\/|quill\/(?:core|blots|modules))/.test(body), file);
}
console.log(`${format}: ${declarations.length} published declaration files checked`);
const react = name => path.dirname(require.resolve(`${name}/package.json`, { paths: [path.resolve(__dirname, '..')] }));

function verifySsr(render) {
  assert.equal(typeof window, 'undefined');
  assert.equal(typeof document, 'undefined');
  const load = Module._load;
  let wrapperLoads = 0;
  Module._load = function loadChecked(id, ...args) {
    if (id === 'react-quill-new' || /[\\/]react-quill-new[\\/].*\.js$/.test(id)) {
      wrapperLoads += 1;
      throw new Error('SSR attempted to execute react-quill-new');
    }
    return load.call(this, id, ...args);
  };
  try {
    assert.match(render(), /SSR 正文/);
    assert.equal(wrapperLoads, 0);
    console.log(`${format}: PASS SSR 正文; react-quill-new JS loads: ${wrapperLoads}`);
  } finally {
    Module._load = load;
  }
}

if (ssr && format === 'lib') {
  const modules = path.join(out, 'node_modules');
  fs.mkdirSync(modules);
  fs.symlinkSync(root, path.join(modules, 'choerodon-ui'), process.platform === 'win32' ? 'junction' : 'dir');
  // Resolve and consume the compiled package through its public package name.
  const { execFileSync } = require('node:child_process');
  const consumer = path.join(out, 'cjs-consumer.js');
  fs.writeFileSync(consumer, `
    const assert = require('node:assert/strict');
    const Module = require('node:module');
    const fs = require('node:fs');
    const path = require('node:path');
    const packageEntry = require.resolve('choerodon-ui/pro/lib/rich-text');
    assert.equal(fs.realpathSync(packageEntry), fs.realpathSync(${JSON.stringify(entry)}));
    assert.equal(typeof window, 'undefined');
    assert.equal(typeof document, 'undefined');
    const css = Module._extensions['.css'];
    Module._extensions['.css'] = () => {};
    let loads = 0;
    const load = Module._load;
    Module._load = function(id, ...args) {
      if (id === 'react-quill-new' || /[\\\\/]react-quill-new[\\\\/].*\\\\.js$/.test(id)) { loads += 1; throw new Error('SSR attempted wrapper'); }
      return load.call(this, id, ...args);
    };
    try {
      assert.equal(fs.realpathSync(require.resolve('choerodon-ui/lib/configure')), fs.realpathSync(${JSON.stringify(configure)}));
      require('choerodon-ui/lib/configure');
      const fromPackage = Module.createRequire(packageEntry);
      const React = fromPackage('react');
      const { renderToString } = fromPackage('react-dom/server');
      const RichText = require('choerodon-ui/pro/lib/rich-text').default;
      const resources = Object.keys(require.cache).sort();
      assert(!resources.some(file => /[\\\\/]react-quill-new[\\\\/].*\\\\.js$/.test(file)));
      fs.writeFileSync(${JSON.stringify(path.join(out, 'modules.json'))}, JSON.stringify(resources, null, 2));
      const html = renderToString(React.createElement(RichText.RichTextViewer, { deltaOps: [{ insert: 'SSR 正文\\n第二行' }] }));
      assert.match(html, /SSR 正文/); assert.match(html, /第二行/); assert.equal(loads, 0);
      console.log('lib: PASS native package SSR; react-quill-new JS loads: 0; entry: ' + packageEntry);
    } finally { Module._load = load; if (css) Module._extensions['.css'] = css; else delete Module._extensions['.css']; }
  `);
  execFileSync(process.execPath, [consumer], { env: { ...process.env, NODE_PATH: modules }, stdio: 'inherit' });
  return;
}
const request = file => JSON.stringify(file);
const boot = ssr ? `
  require(${request(configure)});
  const React = require('react');
  const { renderToString } = require('react-dom/server');
  const RichText = require(${request(entry)}).default;
  module.exports = renderToString(React.createElement(RichText.RichTextViewer, { deltaOps: [{ insert: 'SSR 正文' }] }));
` : `
  import ${request(configure)};
  import React from 'react';
  import { createRoot } from 'react-dom/client';
  import P3 from ${request(path.join(__dirname, 'preview/p3.jsx'))};
  import P4P5 from ${request(path.join(__dirname, 'preview/p4-p5.jsx'))};
  createRoot(document.getElementById('root')).render(React.createElement(React.Fragment, null,
    React.createElement('p', { 'data-rich-text-entry': ${request(path.relative(root, entry).split(path.sep).join('/'))} }, 'React 运行版本：' + React.version),
    React.createElement(location.hash === '#/p3' ? P3 : P4P5)));
`;
const bootFile = path.join(out, 'entry.js');
fs.writeFileSync(bootFile, boot);
const compiler = webpack({
  mode: 'development',
  context: out,
  target: ssr ? 'node' : 'web',
  entry: bootFile,
  output: { path: out, publicPath: '/', filename: 'preview.js', ...(ssr && { library: { type: 'commonjs2' } }) },
  resolve: {
    extensions: ['.js', '.jsx', '.json'],
    modules: ['node_modules', path.join(root, 'node_modules')],
    alias: { 'choerodon-ui': root, react: react('react'), 'react-dom': react('react-dom') },
  },
  ...(ssr && { externals: { 'react-quill-new': 'commonjs react-quill-new' } }),
  module: { rules: [
    { test: /\.jsx$/, loader: require.resolve('babel-loader'), options: {
      babelrc: false, configFile: false, presets: [require.resolve('@babel/preset-react')],
    } },
    ssr ? { test: /\.css$/, type: 'asset/source' } : {
      test: /\.css$/, use: [MiniCssExtractPlugin.loader, require.resolve('css-loader')],
    },
    { test: /\.svg$/, type: 'asset/resource' },
  ] },
  plugins: [
    new webpack.NormalModuleReplacementPlugin(/^choerodon-ui\/pro\/lib\/(rich-text|data-set)$/, resource => {
      resource.request = path.join(pro, resource.request.split('/').pop(), 'index.js');
    }),
    ...(!ssr ? [new MiniCssExtractPlugin({ filename: 'preview.css' })] : []),
  ],
});

compiler.run((error, stats) => compiler.close(() => {
  if (error || stats.hasErrors()) {
    console.error(error || stats.toString('errors-warnings'));
    process.exitCode = 1;
    return;
  }
  const resources = [...new Set([...stats.compilation.modules].map(mod => mod.resource).filter(Boolean))].sort();
  const manifest = path.join(out, 'modules.json');
  fs.writeFileSync(manifest, JSON.stringify(resources, null, 2));
  assert(resources.includes(entry));
  assert(!resources.some(file => /[\\/]components-pro[\\/]rich-text[\\/]/.test(file)));
  const componentFiles = resources.filter(file => /[\\/]pro[\\/](?:es|lib)[\\/]rich-text[\\/]/.test(file));
  assert(componentFiles.every(file => file.startsWith(pro + path.sep)));
  console.log(`${format}: ${entry}; ${componentFiles.length} rich-text modules; ${manifest}`);
  if (ssr) {
    assert(!resources.some(file => /[\\/]react-quill-new[\\/].*\.js$/.test(file)));
    verifySsr(() => require(path.join(out, 'preview.js')));
  } else {
    for (const expected of [/react-quill-new.*quill\.snow\.css/, /yet-another-react-lightbox.*styles\.css/, /yet-another-react-lightbox.*plugins[\\/]zoom/]) {
      assert(resources.some(file => expected.test(file)), `Missing ${expected}`);
    }
    const html = path.join(__dirname, 'preview/index.html');
    http.createServer((req, res) => {
      const name = new URL(req.url, 'http://localhost').pathname;
      const file = name === '/' ? html : path.join(out, path.basename(name));
      const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }[path.extname(file)];
      if (!type || !fs.existsSync(file)) return res.writeHead(404).end();
      res.writeHead(200, { 'Content-Type': type });
      return fs.createReadStream(file).pipe(res);
    }).listen(Number(action), 'localhost', () => console.log(`${format}: http://localhost:${action}`));
  }
}));
