const path = require('path');
const { spawnSync } = require('child_process');

module.exports = function runDumi(command) {
  const cwd = path.resolve(__dirname, '..');
  const manifest = require.resolve('dumi/package.json', { paths: [cwd] });
  // dumi's manifest is resolved from the site workspace before loading its CLI entry.
  // eslint-disable-next-line global-require, import/no-dynamic-require
  const { bin } = require(manifest);
  const entry = path.join(path.dirname(manifest), bin);
  const result = spawnSync(process.execPath, [entry, command, ...process.argv.slice(2)], {
    cwd,
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
};
