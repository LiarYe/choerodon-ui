const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');

const root = path.resolve(__dirname, '../..');
const rootRequire = createRequire(path.join(root, 'package.json'));
const less = rootRequire('less');
const postcss = rootRequire('postcss');
const NpmImportPlugin = rootRequire('less-plugin-npm-import');
const colors = {
  '#e6f7ff': 'color(~`colorPalette("@{primary-color}", 1)`)',
  '#bae7ff': 'color(~`colorPalette("@{primary-color}", 2)`)',
  '#40a9ff': 'color(~`colorPalette("@{primary-color}", 5)`)',
  '#1890ff': '@primary-color',
  '#096dd9': 'color(~`colorPalette("@{primary-color}", 7)`)',
  '#46a6ff': 'tint(@primary-color, 20%)',
  '#8cc8ff': 'tint(@primary-color, 50%)',
  'rgba(24, 144, 255, 0.2)': 'fade(@primary-color, 20%)',
};

module.exports = async function generateColorLess() {
  const dir = path.join(root, 'components');
  const entries = fs.readdirSync(dir).sort().map(name => path.join(dir, name, 'style/index.less')).filter(file => fs.existsSync(file));
  entries.unshift(path.join(dir, 'style/index.less'));
  entries.push(path.resolve(__dirname, '../src/pages/documentation.less'));
  const source = entries.map(file => `@import "${file.replace(/\\/g, '/')}";`).join('\n');
  const { css } = await less.render(source, { javascriptEnabled: true, plugins: [new NpmImportPlugin({ prefix: '~' })] });
  const sheet = postcss.parse(css);
  sheet.walkAtRules(rule => rule.remove());
  sheet.walkComments(comment => comment.remove());
  sheet.walkRules(rule => {
    rule.walkDecls(decl => {
      if (!/color|background|border|box-shadow/.test(decl.prop)) decl.remove();
    });
    if (!rule.nodes.length || rule.selector.startsWith('.main-color .palatte-')) rule.remove();
  });
  let declarations = sheet.toString();
  for (const [color, expression] of Object.entries(colors)) declarations = declarations.replaceAll(color, expression);
  const functions = ['bezierEasing', 'tinyColor', 'colorPalette'].map(name =>
    fs.readFileSync(path.join(dir, 'style/color', `${name}.less`), 'utf8').replace(/@import "(?:bezierEasing|tinyColor)";/g, ''));
  return ['@primary-color: #1890ff;', ...functions, declarations].join('\n');
};
