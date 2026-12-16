const path = require('path');

const parserFiles = ['scripts/parse-docs.js', 'src/adapters/markdown.js', 'src/adapters/api-links.js', 'src/adapters/demo.js']
  .map((file) => path.resolve(__dirname, '..', file));

// 解析器在 Webpack 模块图之外运行。仅在源码变化时刷新一次，并解除旧模块引用。
function refreshParser(compiler) {
  if (!parserFiles.some((file) => compiler.modifiedFiles?.has(file) || compiler.removedFiles?.has(file))) return;
  const loaders = [require.resolve('./demo-loader'), require.resolve('./docs-loader')];
  for (const parent of [module, ...loaders.map((file) => require.cache[file])]) {
    if (parent) parent.children = parent.children.filter((child) => !parserFiles.includes(child.filename));
  }
  for (const file of parserFiles) delete require.cache[file];
}

module.exports = (api) => {
  api.chainWebpack((config) => {
    config.plugin('c7n-parser').use(class {
      apply(compiler) {
        compiler.hooks.watchRun.tap('C7nParser', refreshParser);
      }
    });
  });
  api.addTmpGenerateWatcherPaths(() => [
    '../components/*/{index.{en-US,zh-CN}.md,demo/*.md}',
    '../components-pro/*/{index.{en-US,zh-CN}.md,demo/*.md}',
    '../docs/{react,spec}/*.{en-US,zh-CN}.md', '../CHANGELOG.{en-US,zh-CN}.md',
  ].map((pattern) => ({ path: path.resolve(api.cwd, pattern).replace(/\\/g, '/'), events: ['add', 'unlink'] })));

  api.modifyRoutes({ stage: 100, fn(routes) {
    const pageFile = path.resolve(api.cwd, 'src/pages/Documentation.tsx').replace(/\\/g, '/');
    const parentId = routes['dumi-context-layout'].id;
    const redirects = {
      'resource/download': 'download', 'resource/reference': 'reference', 'spec/feature': 'values',
      'pattern/advanced-search': 'overview', 'pattern/complex-table': 'overview', 'pattern/from': 'overview',
      'pattern/list': 'overview', 'pattern/navigation': 'navigation', 'pattern/table': 'overview',
    };
    for (const [from, to] of Object.entries(redirects)) {
      for (const suffix of ['', '-cn']) {
        const absPath = `/docs/${from}${suffix}`;
        const id = `c7n-redirect:${absPath}`;
        routes[id] = { id, absPath, path: absPath.slice(1), redirect: `/docs/spec/${to}${suffix}`, parentId };
      }
    }
    // 解析器缓存刷新后，生成路由时需要重新获取当前模块。
    // eslint-disable-next-line global-require
    const inputs = require('../scripts/parse-docs').getInputs();
    const iframeFile = path.resolve(api.cwd, 'src/pages/Iframe.tsx').replace(/\\/g, '/');
    for (const doc of inputs) {
      for (const demo of doc.demos) {
        const absPath = `/iframe/${demo.id}${doc.route}`;
        const id = `c7n-iframe:${absPath}`;
        routes[id] = { id, path: absPath.slice(1), absPath, file: iframeFile, parentId };
      }
    }
    // The index route takes precedence over Dumi's DocLayout at '/'.
    routes['c7n-doc:/'] = { id: 'c7n-doc:/', path: '', index: true, absPath: '/', file: pageFile, parentId };
    for (const absPath of ['/index-cn', '/index-en', ...inputs.map(({ route }) => route)]) {
      const id = `c7n-doc:${absPath}`;
      routes[id] = { id, path: absPath.slice(1), absPath, file: pageFile, parentId };
    }
    return routes;
  } });
};
