const fs = require('fs');
const path = require('path');
const parser = require('@babel/parser');

const root = path.resolve(__dirname, '../..');

// Resolve less from the workspace root because site-new does not declare it directly.
// eslint-disable-next-line import/no-dynamic-require
const less = require(require.resolve('less', { paths: [root] }));

const NpmImportPlugin = require('less-plugin-npm-import');
const postcss = require('postcss');

const adapters = ['api-links', 'demo', 'markdown']
  .map((file) => path.resolve(__dirname, '../src/adapters', `${file}.js`));

function transformMount({ source, line }, file) {
  let program;
  try {
    ({ program } = parser.parse(source, {
      sourceType: 'module', sourceFilename: file, startLine: line,
      plugins: ['jsx', 'typescript', 'decorators-legacy', 'exportDefaultFrom'],
    }));
  } catch (error) { throw new Error(`${file}:${error.loc?.line ?? line}:${error.loc?.column ?? 0}: ${error.message}`); }
  const declarations = program.body.filter(({ type }) => type === 'ImportDeclaration');
  const createRoots = new Map();
  const reactDOM = new Set(['ReactDOM']);
  for (const node of declarations) {
    for (const specifier of node.specifiers) {
      if (node.source.value === 'react-dom/client' && specifier.imported?.name === 'createRoot') {
        createRoots.set(specifier.local.name, node);
      }
      if (node.source.value === 'react-dom' && specifier.type !== 'ImportSpecifier') {
        reactDOM.add(specifier.local.name);
      }
    }
  }
  const calls = program.body.filter((node) => {
    if (node.type !== 'ExpressionStatement' || node.expression.type !== 'CallExpression') return false;
    const { callee, arguments: args } = node.expression;
    if (callee.type !== 'MemberExpression' || callee.computed || callee.property.name !== 'render') return false;
    const { object } = callee;
    return (args.length >= 2 && object.type === 'Identifier' && reactDOM.has(object.name)) ||
      (args.length === 1 && object.type === 'CallExpression' && object.arguments.length === 1 && createRoots.has(object.callee.name));
  });
  if (calls.length !== 1) {
    throw new Error(`${file}:${line}: 需要一个顶层 ReactDOM.render(element, container) 或 createRoot(container).render(element) 调用`);
  }
  const [mount] = calls;
  const [element] = mount.expression.arguments;
  const importsReact = declarations.some((node) => node.specifiers.some((s) => s.local.name === 'React'));
  const react = importsReact ? '' : `import React from 'react';\n`;
  const edits = [{ start: mount.start, end: mount.end, text: `export default function () { return (${source.slice(element.start, element.end)}); }` }];
  const rootImport = createRoots.get(mount.expression.callee.object.callee?.name);
  if (rootImport?.specifiers.length === 1) {
    edits.push({ start: rootImport.start, end: rootImport.end, text: '' });
  }
  const styles = new Set([`${file.split('/').slice(0, 2).join('/')}/style`]);
  const redirects = { 'bisheng/router': 'dumi', 'react-router': 'c7n-react-router-3', 'react-router-dom': 'c7n-react-router-dom-5' };
  for (const node of declarations) {
    const request = node.source.value;
    const replacement = redirects[request] || (request.startsWith('../../../site/theme/mock/')
      ? request.replace('../../../site/theme/mock/', '../../../site-new/src/mocks/') : undefined);
    if (replacement) edits.push({ start: node.source.start, end: node.source.end, text: JSON.stringify(replacement) });
    if (request === 'choerodon-ui' || request === 'choerodon-ui/pro') {
      const collection = request.endsWith('/pro') ? 'components-pro' : 'components';
      for (const specifier of node.specifiers) {
        const name = specifier.imported?.name?.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase();
        if (name) styles.add(`${collection}/${name}/style`);
      }
    }
  }
  const imports = [...styles].map((entry) => {
    const dir = path.join(root, entry);
    if (['tsx', 'ts', 'jsx', 'js'].some((ext) => fs.existsSync(path.join(dir, `index.${ext}`)))) {
      return `import '../../../${entry}';`;
    }
    return fs.existsSync(path.join(dir, 'index.less')) ? `import '../../../${entry}/index.less';` : '';
  }).filter(Boolean).join('\n');
  const explicitStyles = declarations.filter(({ specifiers, source: request }) => (
    specifiers.length === 0 && /\.(css|less)$|\/style(?:\/index)?$/.test(request.value)
  )).map(({ start, end }) => source.slice(start, end)).join('\n');
  const code = edits.sort((a, b) => b.start - a.start).reduce((text, edit) => text.slice(0, edit.start) + edit.text + text.slice(edit.end), source);
  return { code: `${imports}\n${react}${code}`, imports: `${imports}\n${explicitStyles}` };
}

async function compileDemo(markdown, filename, addDependency = () => {}, stylesOnly = false) {
  // eslint-disable-next-line global-require
  const { readMarkdown } = require('../src/adapters/markdown');
  // eslint-disable-next-line global-require
  const { parseDemo, demoAnchor } = require('../src/adapters/demo');
  const file = path.relative(root, filename).replace(/\\/g, '/');
  const document = readMarkdown(filename, markdown);
  const demo = parseDemo(document, file);
  const { code, imports } = transformMount(demo, file);
  if (stylesOnly) return imports;
  const scope = `#${demoAnchor(demo)}`;
  const sheets = await Promise.all(demo.styles.map(async ({ lang, source, line }) => {
    try {
      let css = source;
      if (lang === 'less') {
        const result = await less.render(source, {
          filename, javascriptEnabled: true, plugins: [new NpmImportPlugin({ prefix: '~' })],
        });
        result.imports.forEach(addDependency);
        css = result.css;
      }
      const tree = postcss.parse(css, { from: filename });
      tree.walkRules((rule) => {
        if (rule.parent.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) return;
        rule.selectors = rule.selectors.map((selector) => selector.includes(scope) ? selector : `${scope} ${selector}`);
      });
      return tree.toString();
    } catch (error) { throw new Error(`${file}:${line + (error.line || 1) - 1}: ${error.message}`); }
  }));
  const data = { ...demo, meta: document.meta };
  return `${code}\nexport const css = ${JSON.stringify(sheets.join('\n'))};\nexport const demo = { ...${JSON.stringify(data)}, css };`;
}

module.exports = function demoLoader(markdown) {
  const done = this.async();
  this.cacheable(false);
  for (const file of adapters) {
    this.addDependency(file);
    delete require.cache[file];
  }
  compileDemo(markdown, this.resourcePath, this.addDependency, this.resourceQuery.includes('&styles')).then((code) => done(null, code), done);
};
module.exports.compileDemo = compileDemo;
