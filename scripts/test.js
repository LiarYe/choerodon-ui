const { spawnSync } = require('child_process');
const { mkdirSync, statSync } = require('fs');
const path = require('path');
const { parseArgs } = require('util');
const { buildArgv } = require('jest');

const root = path.resolve(__dirname, '..');
const targets = new Map([
  ['source', '.jest.js'],
  ['node', '.jest.node.js'],
  ['all', '.jest.js'],
  ['mobx', '.jest.mobx.js'],
  ['lib', '.jest.js'],
  ['es', '.jest.js'],
  ['dist', '.jest.js'],
]);
const scopePattern = /^(?:components|components-pro|components-dataset|components-shared)(?:\/[\w-]+)*$/;

async function run(args) {
  const { tokens } = parseArgs({
    args,
    options: { target: { type: 'string' }, scope: { type: 'string' } },
    strict: false,
    allowPositionals: true,
    tokens: true,
  });
  const options = new Map();
  const consumed = new Set();
  for (const token of tokens) {
    if (token.kind !== 'option' || !['target', 'scope'].includes(token.name)) continue;
    if (!token.value || token.value.startsWith('-') || options.has(token.name)) {
      throw new Error(`Provide one value for --${token.name}.`);
    }
    options.set(token.name, token.value);
    consumed.add(token.index);
    if (!token.inlineValue) consumed.add(token.index + 1);
  }

  const target = options.get('target');
  const entry = target || 'source';
  const config = targets.get(entry);
  if (!config) throw new Error(`Unknown test target "${entry}". Use ${[...targets.keys()].join(', ')}.`);

  const scope = options.get('scope')?.replace(/\\/g, '/');
  if (scope && (!scopePattern.test(scope) || !statSync(path.join(root, scope), { throwIfNoEntry: false })?.isDirectory())) {
    throw new Error(`Unknown test scope "${scope}". Use a component package or a directory inside it.`);
  }
  if (scope && (entry === 'dist' || entry === 'mobx')) {
    throw new Error(`--scope is unavailable for the ${entry} test target.`);
  }

  // Unqualified component scopes include colocated DOM and Node tests.
  const combined = entry === 'all' || (scope && !target);
  const jestArgs = combined ? ['--config', '.jest.all.js'] : ['--config', config];
  const forwarded = args.filter((_, index) => !consumed.has(index));
  const jestOptions = await buildArgv(forwarded);
  if (jestOptions.config || jestOptions.projects) {
    throw new Error('Use --target to select the Jest configuration.');
  }
  if (jestOptions.coverage && ['lib', 'es', 'dist', 'mobx'].includes(entry)) {
    throw new Error('Use --target=all, source or node for source coverage.');
  }
  if (Array.isArray(jestOptions.outputFile)) {
    throw new Error('Provide one --outputFile. For a custom report path use npm test -- --target=all --json --outputFile=<path>.');
  }
  if (jestOptions.outputFile) {
    mkdirSync(path.dirname(path.resolve(root, jestOptions.outputFile)), { recursive: true });
  }
  const narrowsTestPaths = jestOptions._.length || jestOptions.runTestsByPath || jestOptions.testPathPatterns
    || jestOptions.testNamePattern || jestOptions.findRelatedTests || jestOptions.onlyChanged
    || jestOptions.changedSince || jestOptions.lastCommit || jestOptions.selectProjects || jestOptions.ignoreProjects;
  if (scope === 'components-shared' && !narrowsTestPaths) jestArgs.push('--passWithNoTests');

  const env = {
    ...process.env,
    CHOERODON_TEST_SCOPE: scope || '',
    LIB_DIR: ['lib', 'es', 'dist'].includes(entry) ? entry : '',
  };
  const child = spawnSync(process.execPath, [require.resolve('jest/bin/jest'), ...jestArgs, ...forwarded], {
    cwd: root,
    env,
    stdio: 'inherit',
  });
  if (child.error) throw child.error;
  return child.status ?? 1;
}

run(process.argv.slice(2)).then(code => {
  process.exitCode = code;
}).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
