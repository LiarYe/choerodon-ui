#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { version } = require('../package.json');

const root = path.resolve(__dirname, '..');

function write(relative, content) {
  fs.writeFileSync(path.join(root, relative), content);
  process.stdout.write(`Wrote ${relative}\n`);
}

const versionLiteral = JSON.stringify(version);
const versionDeclaration = `declare const version: ${versionLiteral};\nexport default version;\n`;
const commonJSVersion = `"use strict";\nObject.defineProperty(exports, "__esModule", { value: true });\nexports.default = ${versionLiteral};\n`;
for (const [directory, versionModule] of [['lib', commonJSVersion], ['es', `export default ${versionLiteral};\n`]]) {
  const entry = `${directory}/version/index`;
  // The old map describes the compiler's output before the version was inlined.
  fs.rmSync(path.join(root, `${entry}.js.map`), { force: true });
  write(`${entry}.js`, versionModule);
  write(`${entry}.d.ts`, versionDeclaration);
}

function writeLessEntries(source, isPro) {
  const stylePrefix = isPro ? '../../pro/lib/' : '../';
  const imports = isPro ? ['@import "./themes/css-vars.less";'] : [];
  for (const component of fs.readdirSync(path.join(root, source)).sort()) {
    for (const child of ['', 'combo-customization-settings/', 'customization-settings/', 'query-bar/']) {
      const relative = `${component}/${child}style/index.less`;
      if (fs.existsSync(path.join(root, source, relative))) {
        imports.push(`@import "${stylePrefix}${relative}";`);
      }
    }
  }
  write(`lib/style/${source}.less`, `${imports.join('\n')}\n`);
  const name = isPro ? 'choerodon-ui-pro' : 'choerodon-ui';
  write(`dist/${name}.less`, `@import "../lib/style/index.less";\n@import "../lib/style/${source}.less";\n`);
}

writeLessEntries('components', false);
writeLessEntries('components-pro', true);

write('pro/index.js', `"use strict";\nconst pro = require('./lib');\nmodule.exports = (pro.__esModule && pro.default) || pro;\n`);
write('pro/index.d.ts', `export * from './lib';\n`);
