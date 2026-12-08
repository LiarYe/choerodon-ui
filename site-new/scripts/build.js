const fs = require('fs');
const path = require('path');
const runDumi = require('./cli');
const generateColorLess = require('./color-less');

async function build() {
  const colors = await generateColorLess();
  runDumi('build');
  if (!process.exitCode) fs.writeFileSync(path.resolve(__dirname, '../../_site-new/color.less'), colors);
}

build().catch(error => { console.error(error); process.exitCode = 1; });
