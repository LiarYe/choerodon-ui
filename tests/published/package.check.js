const assert = require('assert');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const glob = require('glob');
const pkg = require('../../package.json');
const transformLess = require('../../tools/transformLess');

const root = path.resolve(__dirname, '../..');
const builds = {
  lib: 'components',
  es: 'components',
  'pro/lib': 'components-pro',
  'pro/es': 'components-pro',
  dataset: 'components-dataset',
  shared: 'components-shared',
};
const fixtureDirectory = /(?:^|\/)(?:__tests__|__snapshots__|__mocks__|tests|tests-react19|test-utils|demo)(?:\/|$)/;
const testFile = /(?:\.(?:test|spec)\.[jt]sx?$|\.snap$)/;
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const exists = file => fs.existsSync(path.join(root, file));
const sameFile = (left, right) => fs.readFileSync(path.join(root, left)).equals(fs.readFileSync(path.join(root, right)));
const helpers = ['bind', 'buildURL', 'utils'].map(name => `dataset/axios/_helpers/${name}.js`);
const versionModules = ['es/version/index.js', 'lib/version/index.js'];

function readInventory() {
  assert(process.env.npm_execpath, 'Use npm run verify:package to select the npm CLI');
  return JSON.parse(execFileSync(process.execPath, [
    process.env.npm_execpath, 'pack', '--dry-run', '--ignore-scripts', '--json',
    '--cache', path.join(root, '.npm-cache'),
  ], { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }))[0];
}

function checkInventory(inventory) {
  assert.strictEqual(inventory.name, pkg.name);
  assert.strictEqual(inventory.version, pkg.version);
  const files = new Set(inventory.files.map(file => file.path));
  const directories = [...Object.keys(builds), 'dist', 'outer-scripts'];
  const rootFiles = ['package.json', 'README.md', 'LICENSE', 'pro/index.js', 'pro/index.d.ts'];
  for (const file of files) {
    assert(rootFiles.includes(file) || directories.some(dir => file.startsWith(`${dir}/`)), `Unexpected package file ${file}`);
    assert(!fixtureDirectory.test(file) && !testFile.test(file), `Test file in package ${file}`);
    assert(!/\.(?:jsx|tsx)$/.test(file) && (!file.endsWith('.ts') || file.endsWith('.d.ts')), `Uncompiled source in package ${file}`);
  }
  for (const file of [...rootFiles, ...['main', 'module', 'unpkg', 'main-pro', 'module-pro', 'unpkg-pro', 'typings'].map(key => pkg[key])]) {
    assert(files.has(file), `Missing package entry ${file}`);
  }
  for (const directory of directories) {
    for (const relative of glob.sync(`${directory}/**/*`, { cwd: root, nodir: true, dot: true })) {
      assert(files.has(relative), `Build output omitted from npm package ${relative}`);
    }
  }
  return files;
}

function checkModules(files) {
  for (const [output, source] of Object.entries(builds)) {
    for (const relative of glob.sync('**/*.{ts,tsx}', { cwd: path.join(root, source), nodir: true })) {
      if (relative.endsWith('.d.ts') || fixtureDirectory.test(relative) || testFile.test(relative)) continue;
      const stem = `${output}/${relative.replace(/\.tsx?$/, '')}`;
      for (const extension of ['.js', '.d.ts']) {
        assert(files.has(`${stem}${extension}`), `Missing output ${stem}${extension} for ${source}/${relative}`);
      }
    }
    const modules = [...files].filter(file => file.startsWith(`${output}/`) && file.endsWith('.js'));
    for (const file of modules) {
      if (helpers.includes(file)) {
        assert(sameFile(file, `components-${file}`), `Dataset helper changed ${file}`);
      } else if (versionModules.includes(file)) {
        assert(read(file).includes(JSON.stringify(pkg.version)), `${file} must contain the published version`);
        assert(!exists(`${file}.map`) && !read(file).includes('sourceMappingURL'), `${file} has an obsolete source map`);
        assert(read(file.replace(/\.js$/, '.d.ts')).includes(JSON.stringify(pkg.version)), `${file} declaration version mismatch`);
      } else {
        assert(files.has(`${file}.map`), `Missing source map for ${file}`);
        assert(read(file).includes(`sourceMappingURL=${path.basename(file)}.map`), `Broken source map link in ${file}`);
        const map = JSON.parse(read(`${file}.map`));
        const relative = file.slice(output.length + 1);
        assert.strictEqual(map.file, path.posix.basename(relative), `Unexpected source map name for ${file}`);
        const stem = relative.replace(/\.js$/, '').replace(/(^|\/)style\/css$/, '$1style/index');
        const implementation = ['.ts', '.tsx', '.jsx'].find(extension => exists(`${source}/${stem}${extension}`));
        assert(implementation, `Unknown module source for ${file}`);
        const mapSource = implementation === '.jsx' ? `${stem.replace(/^rc-components\//, '')}.jsx` : `${stem}.js`;
        assert(map.sources.includes(mapSource), `Unexpected source path for ${file}`);
        if (implementation === '.jsx') {
          // The compile pipeline rewrites references to the matching Pro output before writing the map.
          const pro = path.posix.relative(path.posix.dirname(file), `pro/${output}`);
          const expected = read(`${source}/${stem}.jsx`).split(`${pkg.name}/pro/lib`).join(pro);
          assert.strictEqual(map.sourcesContent[map.sources.indexOf(mapSource)], expected, `Wrong JSX content for ${file}`);
        }
      }
    }
    if (output === 'lib' || output === 'es') {
      const rc = 'components/rc-components';
      const legacy = glob.sync('**/*.jsx', { cwd: path.join(root, rc), nodir: true, ignore: ['dialog/**', 'tree/**'] });
      for (const file of legacy) {
        if (fixtureDirectory.test(file) || testFile.test(file)) continue;
        const module = `${output}/rc-components/${file.replace(/\.jsx$/, '.js')}`;
        assert(files.has(module), `Missing legacy RC output ${module}`);
      }
    }
    for (const relative of [...files].filter(file => file.startsWith(`${output}/`) && /\.(png|svg)$/.test(file))) {
      assert(sameFile(relative, `${source}/${relative.slice(output.length + 1)}`), `Asset does not match source ${relative}`);
    }
    for (const file of [...files].filter(entry => entry.startsWith(`${output}/`))) {
      const relative = file.slice(output.length + 1);
      if (file.endsWith('.d.ts')) {
        assert(exists(`${source}/${relative}`) || files.has(file.replace(/\.d\.ts$/, '.js')), `Unexpected declaration ${file}`);
      } else if (file.endsWith('.js.map')) {
        assert(files.has(file.slice(0, -4)), `Orphan JavaScript source map ${file}`);
      } else if (file.endsWith('.css')) {
        assert(exists(`${source}/${relative.replace(/\.css$/, '.less')}`), `Unknown CSS source for ${file}`);
      } else if (file.endsWith('.less') && !['lib/style/components.less', 'lib/style/components-pro.less'].includes(file)) {
        assert(exists(`${source}/${relative}`), `Unknown Less source for ${file}`);
      } else {
        assert(/\.(?:js|less|svg|png)$/.test(file), `Unexpected compiled file ${file}`);
      }
    }
  }
}

async function checkCommonJsEntries() {
  const cache = path.join(root, '.jest-cache');
  fs.mkdirSync(cache, { recursive: true });
  const workspace = fs.mkdtempSync(path.join(cache, 'package-entry-'));
  const modules = path.join(workspace, 'node_modules');
  const linkedPackage = path.join(modules, pkg.name);
  // Make package self-references resolve in Node the same way they do after installation.
  try {
    fs.mkdirSync(modules);
    fs.symlinkSync(root, linkedPackage, process.platform === 'win32' ? 'junction' : 'dir');
    const script = `
      const assert = require('assert/strict');
      const name = ${JSON.stringify(pkg.name)};
      const ui = require(name);
      const pro = require(name + '/pro');
      const dataset = require(name + '/dataset');
      const shared = require(name + '/shared');
      assert.strictEqual(ui.version, ${JSON.stringify(pkg.version)});
      assert(ui.Button, 'Missing Button export');
      assert(pro.Table, 'Missing Table export');
      assert.strictEqual(typeof dataset.default, 'function', 'Missing default DataSet export');
      assert(shared.Util, 'Missing Shared Util export');
    `;
    execFileSync(process.execPath, ['--preserve-symlinks', '-e', script], { cwd: workspace, stdio: 'inherit' });
  } finally {
    const resolvedCache = fs.realpathSync(cache);
    const resolvedWorkspace = fs.realpathSync(workspace);
    assert.strictEqual(path.dirname(resolvedWorkspace), resolvedCache);
    assert(path.basename(resolvedWorkspace).startsWith('package-entry-'));
    // Removing a symbolic link or junction within this temporary directory leaves its target intact.
    await fs.promises.rm(resolvedWorkspace, { recursive: true, force: true, maxRetries: 5 });
  }
}

async function checkStyles(files) {
  for (const file of ['lib/style/components.less', 'lib/style/components-pro.less', 'dist/choerodon-ui.less', 'dist/choerodon-ui-pro.less']) {
    assert(files.has(file), `Missing Less entry ${file}`);
    const imports = [...read(file).matchAll(/@import\s+"([^"]+)"/g)];
    assert(imports.length > 0, `Empty Less entry ${file}`);
    for (const [, request] of imports) {
      const dependency = path.posix.join(path.posix.dirname(file), request);
      assert(files.has(dependency), `${file} imports a missing package file ${dependency}`);
    }
  }
  for (const output of ['lib', 'es']) {
    const file = `${output}/style/themes/default.less`;
    assert(files.has(file) && /^@c7n-root-entry-name:\s*defaultVars;/m.test(read(file)), `Wrong default theme in ${file}`);
  }
  for (const suffix of ['', '.min', '-with-locales', '-with-locales.min']) {
    const file = `dist/choerodon-ui-pro${suffix}.css`;
    const css = read(file);
    assert(files.has(file) && css.includes('.ql-toolbar.ql-snow') && css.includes('.yarl__container'), `Missing browser editor or preview styles in ${file}`);
  }
  const entries = [['dist/choerodon-ui.less', '.c7n-btn'], ['dist/choerodon-ui-pro.less', '.c7n-pro-table']];
  await Promise.all(entries.map(async ([file, selector]) => {
    const css = await transformLess(file, { cwd: root });
    assert(css.includes(selector), `Missing ${selector} when rendering ${file}`);
  }));
}

async function main() {
  const inventory = readInventory();
  const files = checkInventory(inventory);
  checkModules(files);
  await checkCommonJsEntries();
  await checkStyles(files);
  console.log(`Verified ${files.size} npm package files (${inventory.unpackedSize} bytes unpacked).`); // eslint-disable-line no-console
}

main().catch(error => {
  console.error(error.stack); // eslint-disable-line no-console
  process.exitCode = 1;
});
