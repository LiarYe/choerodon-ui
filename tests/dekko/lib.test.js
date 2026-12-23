const assert = require('assert');
const { readFileSync } = require('fs');
const $ = require('dekko');
const chalk = require('chalk');

function check(dir, onlyRoot) {
  $(dir)
    .isDirectory()
    .hasFile('index.js')
    .hasFile('index.d.ts');
  if (!onlyRoot) {
    $(`${dir}/*`)
      .filter(
        filename =>
          !filename.endsWith('index.js') &&
          !filename.endsWith('index.d.ts') &&
          !filename.endsWith('.map'),
      )
      .isDirectory()
      .filter(
        filename =>
          !filename.endsWith('style') &&
          !filename.endsWith('rc-components') &&
          !filename.endsWith('_util'),
      )
      .hasFile('index.js')
      .hasFile('index.d.ts')
      .hasDirectory('style');

    $(`${dir}/*/style`)
      .hasFile('css.js')
      .hasFile('index.js');

    if (dir === 'lib') {
      $(`${dir}/style`).hasFile('v2-compatible-reset.css');
    }
  }

  // eslint-disable-next-line
  console.log(chalk.green(`✨ \`${dir}\` directory is valid.`));
}

check('dataset', true);
check('shared', true);
check('lib');
check('pro/lib');

for (const dir of ['lib', 'es']) {
  const file = `${dir}/rc-components/dialog/Dialog.js`;
  const source = readFileSync(file, 'utf8');
  assert(source.includes('data-dialog-leaving'), `${file} must include the compiled Dialog leave state`);
  assert(source.includes('data-mask-leaving'), `${file} must include the compiled mask leave state`);
}
