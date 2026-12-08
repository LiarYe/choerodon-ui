const path = require('path');
const { getInputs } = require('../scripts/parse-docs');

module.exports = (api) => {
  api.addTmpGenerateWatcherPaths(() => [
    '../components/*/index.*.md', '../components-pro/*/index.*.md',
    '../components/*/demo/*.md', '../components-pro/*/demo/*.md',
    '../docs/{react,spec}/*.*.md', '../CHANGELOG.*.md',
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
    const inputs = getInputs();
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
