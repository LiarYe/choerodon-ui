const { spawnSync } = require('child_process');

if (!process.env.npm_execpath) {
  throw new Error('Run npm ci --prefix site/legacy-build --legacy-peer-deps --no-audit --no-fund from the repository root.');
}
const result = spawnSync(process.execPath, [
  process.env.npm_execpath, 'ci', '--prefix', __dirname, '--legacy-peer-deps', '--no-audit', '--no-fund',
], { stdio: 'inherit' });
if (result.error) {
  throw result.error;
}
process.exitCode = result.status === null ? 1 : result.status;
