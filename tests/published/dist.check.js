const assert = require('assert');
const { readdirSync, readFileSync } = require('fs');
const $ = require('dekko');
const chalk = require('chalk');

$('dist')
  .isDirectory()
  .hasFile('choerodon-ui.css')
  .hasFile('choerodon-ui.min.css')
  .hasFile('choerodon-ui.js')
  .hasFile('choerodon-ui.min.js')
  .hasFile('choerodon-ui-pro.css')
  .hasFile('choerodon-ui-pro.min.css')
  .hasFile('choerodon-ui-pro.js')
  .hasFile('choerodon-ui-pro.min.js')
  .hasFile('choerodon-ui-demo-data-mock.js')
  .hasFile('choerodon-ui-demo-data-mock.min.js');

const testSource = /(?:^|\/)(?:__tests__|tests|tests-react19|@testing-library)\//;
for (const file of readdirSync('dist').filter(name => name.endsWith('.js'))) {
  const { sources } = JSON.parse(readFileSync(`dist/${file}.map`, 'utf8'));
  const match = sources.find(source => testSource.test(source));
  assert(!match, `${file}: bundled test source ${match}`);
}

for (const suffix of ['', '.min', '-with-locales', '-with-locales.min']) {
  const file = `dist/choerodon-ui${suffix}.js`;
  const source = readFileSync(file, 'utf8');
  assert(source.includes('data-dialog-leaving'), `${file} must include the compiled Dialog leave state`);
  assert(source.includes('data-mask-leaving'), `${file} must include the compiled mask leave state`);
  const map = JSON.parse(readFileSync(`${file}.map`, 'utf8'));
  const dialog = map.sources.findIndex(name => name.endsWith('/rc-components/dialog/Dialog.tsx'));
  const box = map.sources.findIndex(name => name.endsWith('/rc-components/dialog/LazyRenderBox.tsx'));
  assert(dialog >= 0 && box >= 0, `${file} must use the TypeScript Dialog and LazyRenderBox`);
  const dialogSource = map.sourcesContent[dialog];
  assert(dialogSource.includes('getHostNode') && !dialogSource.includes('findDOMNode'), `${file} must use the Dialog host ref`);
}

// eslint-disable-next-line
console.log(chalk.green('✨ `dist` directory is valid.'));
