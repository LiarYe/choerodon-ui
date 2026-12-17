const path = require('path');
const { compileDemoCss } = require('./demo-loader');

module.exports = function docsLoader() {
  const done = this.async();
  for (const file of ['scripts/parse-docs.js', 'src/adapters/markdown.js', 'src/adapters/api-links.js', 'src/adapters/demo.js']) {
    const absolute = path.resolve(__dirname, '..', file);
    this.addDependency(absolute);
  }
  // Webpack tracks these files, but the Node parser runs outside its module graph.
  // eslint-disable-next-line global-require
  const { generateIndex } = require('../scripts/parse-docs');
  // 文档和示例增删会由 docs-routes 更新路由表；内容变化由具体 Markdown 文件触发。
  // 避免递归监听组件目录，让无关的 TSX、Less 修改使整个文档索引失效。
  if (this.mode === 'development') this.addDependency(path.resolve(__dirname, '../.dumi/tmp/core/route.tsx'));
  generateIndex(this.getOptions().base, this).then(async ({ documents, links, demos }) => {
    await Promise.all(Object.values(demos).map(async (demo) => {
      demo.css = await compileDemoCss(demo, (file) => this.addDependency(file));
    }));
    if (this.mode === 'production') this.emitFile('doc-links.json', JSON.stringify(links, null, 2));
    const entry = (file, query = '') => `${JSON.stringify(file)}: () => import(${JSON.stringify(`../../../${file}?c7n-demo${query}`)})`;
    const registry = Object.keys(demos).map((file) => entry(file));
    const styles = Object.values(demos).filter(({ across }) => across).map(({ file }) => entry(file, '&styles'));
    done(null, `export default ${JSON.stringify(documents)};\nexport const siteBase = ${JSON.stringify(this.getOptions().base)};\nexport const demos = ${JSON.stringify(demos)};\nexport const loadDemos = {${registry.join(',\n')}};\nexport const loadStyles = {${styles.join(',\n')}};`);
  }).catch(done);
};
