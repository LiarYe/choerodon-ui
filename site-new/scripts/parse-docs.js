const fs = require('fs');
const path = require('path');
const { localizedRoute } = require('../src/adapters/api-links');
const { readMarkdown, compilePages } = require('../src/adapters/markdown');
const { parseDemo } = require('../src/adapters/demo');

const root = path.resolve(__dirname, '../..');
const componentRoots = ['components', 'components-pro'];
const articleRoots = ['docs/react', 'docs/spec'];
const localizedFile = /\.(en-US|zh-CN)\.md$/;
const categoryOrder = ['Choerodon UI', 'Principles', '原则', 'Visual', '视觉', 'Patterns', '模式', 'Other', '其他', 'Pro Components', 'Components'];
const typeOrder = ['Abstract', 'General', 'Layout', 'Navigation', 'Data Entry', 'Data Display', 'Feedback', 'Localization', 'Other'];
const compare = (a, b) => a < b ? -1 : Number(a > b);
const order = (meta) => Number(meta.order) || 0;
const rank = (list, value) => Math.max(0, list.indexOf(value));

function getInputs({ addDependency = () => {}, addContextDependency = () => {}, addMissingDependency = () => {} } = {}, scanDemos = true) {
  const pages = [];
  function list(dir) {
    const absolute = path.join(root, dir);
    if (!fs.existsSync(absolute)) {
      addMissingDependency(absolute);
      return [];
    }
    addContextDependency(absolute);
    return fs.readdirSync(absolute, { withFileTypes: true }).sort((a, b) => compare(a.name, b.name));
  }
  function read(file) {
    const absolute = path.join(root, file);
    if (!fs.existsSync(absolute)) {
      addMissingDependency(absolute);
      return;
    }
    addDependency(absolute);
    return readMarkdown(absolute);
  }
  function add(file, name, kind, demos = []) {
    const doc = read(file);
    if (!doc) return;
    const locale = file.match(localizedFile)[1];
    pages.push({ ...doc, file, name, kind, locale, route: localizedRoute(name, locale), demos });
  }
  for (const dir of componentRoots) {
    for (const entry of list(dir).filter((item) => item.isDirectory())) {
      const folder = `${dir}/${entry.name}`;
      const files = list(folder).filter((item) => item.isFile() && /^index\.(en-US|zh-CN)\.md$/.test(item.name));
      const demos = scanDemos ? list(`${folder}/demo`).filter((item) => item.isFile() && item.name.endsWith('.md')).map(({ name }) => {
        const file = `${folder}/demo/${name}`;
        return parseDemo(read(file), file);
      }).sort((a, b) => a.order - b.order || compare(a.id, b.id)) : [];
      if (!files.length) continue;
      for (const { name } of files) add(`${folder}/${name}`, `/${folder}`, 'component', demos);
    }
  }
  for (const dir of articleRoots) {
    for (const { name } of list(dir).filter((item) => item.isFile() && localizedFile.test(item.name))) {
      add(`${dir}/${name}`, `/${dir}/${name.replace(localizedFile, '')}`, 'article');
    }
  }
  for (const locale of ['en-US', 'zh-CN']) add(`CHANGELOG.${locale}.md`, '/changelog', 'article');
  return pages.sort((a, b) => rank(categoryOrder, a.meta.category) - rank(categoryOrder, b.meta.category)
    || rank(typeOrder, a.meta.type) - rank(typeOrder, b.meta.type)
    || order(a.meta) - order(b.meta)
    || (a.meta.type ? compare(String(a.meta.title || '').toLowerCase(), String(b.meta.title || '').toLowerCase()) : 0)
    || compare(a.file, b.file));
}

async function generateIndex(base = '/', dependencies) {
  return compilePages(getInputs(dependencies), base);
}

module.exports = { getInputs, generateIndex };
