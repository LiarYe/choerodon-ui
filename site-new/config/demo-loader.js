const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const parser = require('@babel/parser');
const less = require(require.resolve('less', { paths: [root] }));
const NpmImportPlugin = require('less-plugin-npm-import');
const postcss = require('postcss');
const { readMarkdown } = require('../src/adapters/markdown');
const { parseDemo, demoAnchor } = require('../src/adapters/demo');

function transformMount({ source, line }, file) {
  let program;
  try {
    ({ program } = parser.parse(source, {
      sourceType: 'module', sourceFilename: file, startLine: line,
      plugins: ['jsx', 'typescript', 'decorators-legacy', 'exportDefaultFrom'],
    }));
  } catch (error) { throw new Error(`${file}:${error.loc.line}:${error.loc.column}: ${error.message}`); }
  const calls = program.body.filter((node) => {
    if (node.type !== 'ExpressionStatement' || node.expression.type !== 'CallExpression') return false;
    const { callee } = node.expression;
    return callee.type === 'MemberExpression' && !callee.computed &&
      callee.object.name === 'ReactDOM' && callee.property.name === 'render';
  });
  if (calls.length !== 1 || calls[0].expression.arguments.length !== 2) {
    throw new Error(`${file}:${line}: 需要一个顶层两参数 ReactDOM.render 调用`);
  }
  const [mount] = calls;
  const [element] = mount.expression.arguments;
  const importsReact = program.body.some((node) => node.type === 'ImportDeclaration' && node.specifiers.some((s) => s.local.name === 'React'));
  const react = importsReact ? '' : `import React from 'react';\n`;
  const edits = [{ start: mount.start, end: mount.end, text: `export default function () { return (${source.slice(element.start, element.end)}); }` }];
  const styles = new Set([`${file.split('/').slice(0, 2).join('/')}/style`]);
  const redirects = { 'bisheng/router': 'dumi', 'react-router': 'c7n-react-router-3', 'react-router-dom': 'c7n-react-router-dom-5' };
  for (const node of program.body.filter(({ type }) => type === 'ImportDeclaration')) {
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
  const imports = [...styles].filter((entry) => fs.existsSync(path.join(root, entry, 'index.less')))
    .map((entry) => `import '../../../${entry}';`).join('\n');
  const code = edits.sort((a, b) => b.start - a.start).reduce((text, edit) => text.slice(0, edit.start) + edit.text + text.slice(edit.end), source);
  return { code: `${imports}\n${react}${code}`, imports };
}

let markdownRenderer;
async function renderContent(content) {
  if (!markdownRenderer) {
    markdownRenderer = Promise.all([
      import('unified'), import('remark-parse'), import('remark-gfm'), import('remark-rehype'),
      import('hast-util-raw'), import('rehype-stringify'),
    ]).then(([{ unified }, { default: parse }, { default: gfm }, { default: rehype }, { raw }, { default: stringify }]) =>
      unified().use(parse).use(gfm).use(rehype, { allowDangerousHtml: true, clobberPrefix: '' }).use(() => raw).use(stringify));
  }
  const renderer = await markdownRenderer;
  const render = (text) => String(renderer.processSync(text));
  return typeof content === 'string' ? render(content)
    : Object.fromEntries(Object.entries(content).map(([locale, text]) => [locale, render(text)]));
}

async function compileDemo(markdown, filename, addDependency = () => {}, stylesOnly = false) {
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
  const data = { ...demo, meta: document.meta, content: await renderContent(demo.content) };
  return `${code}\nexport const css = ${JSON.stringify(sheets.join('\n'))};\nexport const demo = { ...${JSON.stringify(data)}, css };`;
}

module.exports = function demoLoader(markdown) {
  const done = this.async();
  for (const file of ['../src/adapters/demo', '../src/adapters/markdown']) this.addDependency(require.resolve(file));
  compileDemo(markdown, this.resourcePath, this.addDependency, this.resourceQuery.includes('&styles')).then((code) => done(null, code), done);
};
module.exports.compileDemo = compileDemo;
