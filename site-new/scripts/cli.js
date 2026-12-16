const path = require('path');
const { spawn, spawnSync } = require('child_process');
const os = require('os');
const { createLogger, logPathEnv } = require('./dev-monitor');

module.exports = function runDumi(command, { monitor = false } = {}) {
  const cwd = path.resolve(__dirname, '..');
  const manifest = require.resolve('dumi/package.json', { paths: [cwd] });
  // dumi's manifest is resolved from the site workspace before loading its CLI entry.
  // eslint-disable-next-line global-require, import/no-dynamic-require
  const { bin } = require(manifest);
  const entry = path.join(path.dirname(manifest), bin);

  if (!monitor) {
    const result = spawnSync(process.execPath, [entry, command, ...process.argv.slice(2)], {
      cwd,
      stdio: 'inherit',
    });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
    return;
  }

  const startedAt = Date.now();
  const logPath = path.join(os.tmpdir(), `choerodon-ui-dev-${process.pid}-${startedAt}.jsonl`);
  const log = createLogger(logPath);
  log('dev-start', { command, cwd, childEntry: entry });
  process.stdout.write(`开发站点监控日志：${logPath}\n`);

  const child = spawn(process.execPath, ['--require', require.resolve('./dev-monitor'), entry, command, ...process.argv.slice(2)], {
    cwd,
    stdio: ['inherit', 'pipe', 'pipe'],
    env: { ...process.env, [logPathEnv]: logPath },
  });
  child.on('spawn', () => log('dev-child-start', { childPid: child.pid }));
  const oomMessage = 'Allocation failed - JavaScript heap out of memory';
  let stderrTail = '';
  let workerOom = false;
  ['stdout', 'stderr'].forEach((stream) => {
    child[stream].setEncoding('utf8');
    child[stream].on('data', text => {
      log(stream, { childPid: child.pid, text });
      if (stream !== 'stderr' || workerOom) return;
      const combined = stderrTail + text;
      workerOom = combined.includes(oomMessage);
      stderrTail = combined.slice(-(oomMessage.length - 1));
    });
    child[stream].pipe(process[stream], { end: false });
  });
  child.on('error', (error) => {
    log('dev-child-error', { message: error.message, code: error.code });
    console.error(error);
    process.exitCode = 1;
  });
  child.on('exit', code => {
    process.exitCode = code ?? 1;
  });

  function forwardSignal(signal) {
    log('dev-signal', { signal });
    // On Windows Ctrl+C already reaches Dumi in the shared console; kill() would force it to exit.
    if (process.platform === 'win32' && signal === 'SIGINT') return;
    if (!child.killed && child.exitCode === null && child.signalCode === null) child.kill(signal);
  }

  process.once('SIGINT', forwardSignal);
  process.once('SIGTERM', forwardSignal);
  // Wait for stderr to drain before recording the final status, including native V8 failures.
  child.on('close', (code, signal) => {
    process.off('SIGINT', forwardSignal);
    process.off('SIGTERM', forwardSignal);
    if (workerOom && code === 0) process.exitCode = 1;
    log('dev-exit', { childPid: child.pid, code, signal, workerOom, durationMs: Date.now() - startedAt });
  });
};
