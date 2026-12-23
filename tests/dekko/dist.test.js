const assert = require('assert');
const { readFileSync } = require('fs');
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

for (const file of ['dist/choerodon-ui.js', 'dist/choerodon-ui.min.js']) {
  const source = readFileSync(file, 'utf8');
  assert(source.includes('data-dialog-leaving'), `${file} must include the compiled Dialog leave state`);
  assert(source.includes('data-mask-leaving'), `${file} must include the compiled mask leave state`);
}

// eslint-disable-next-line
console.log(chalk.green('✨ `dist` directory is valid.'));
