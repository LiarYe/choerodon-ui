const path = require('path');
const { generateIndex } = require('../scripts/parse-docs');

module.exports = function docsLoader() {
  const done = this.async();
  for (const file of ['scripts/parse-docs.js', 'src/adapters/markdown.js', 'src/adapters/api-links.js', 'src/adapters/demo.js']) {
    this.addDependency(path.resolve(__dirname, '..', file));
  }
  // The parser modules run in Node, outside webpack's normal module graph.
  this.cacheable(false);
  generateIndex(this.getOptions().base, this).then(({ documents, links, demos }) => {
    if (this.mode === 'production') this.emitFile('doc-links.json', JSON.stringify(links, null, 2));
    const entry = (file, query = '') => `${JSON.stringify(file)}: () => import(${JSON.stringify(`../../../${file}?c7n-demo${query}`)})`;
    const registry = Object.keys(demos).map((file) => entry(file));
    const styles = Object.values(demos).filter(({ across }) => across).map(({ file }) => entry(file, '&styles'));
    done(null, `export default ${JSON.stringify(documents)};\nexport const siteBase = ${JSON.stringify(this.getOptions().base)};\nexport const demos = ${JSON.stringify(demos)};\nexport const loadDemos = {${registry.join(',\n')}};\nexport const loadStyles = {${styles.join(',\n')}};`);
  }, done);
};
