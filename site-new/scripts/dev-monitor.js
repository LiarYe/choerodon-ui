const fs = require('fs');
const os = require('os');
const { channel } = require('diagnostics_channel');
const v8 = require('v8');
const { isMainThread } = require('worker_threads');

const logPathEnv = 'CHOERODON_UI_DEV_LOG';

function createLogger(file) {
  let writable = true;
  return (event, details) => {
    if (!writable) return;
    try {
      fs.appendFileSync(file, `${JSON.stringify({
        time: new Date().toISOString(), pid: process.pid, event, ...details,
      })}\n`, { mode: 0o600 });
    } catch (error) {
      writable = false;
      console.error(`无法写入开发站点监控日志 ${file}: ${error.message}`);
    }
  };
}

// Dumi forwards its Node flags and environment to the dev worker on each fork.
if (module.isPreloading && isMainThread && process.argv[1] && process.env[logPathEnv]) {
  const log = createLogger(process.env[logPathEnv]);

  const profileWorker = process.env.C7N_DEV_HEAP_PROFILE === '1'
    && /[/\\]forkedDev\.js$/.test(process.argv[1]);
  // eslint-disable-next-line global-require -- 仅在启用堆分析时加载 inspector。
  const session = profileWorker && new (require('inspector').Session)();
  const thresholds = [0.25, 0.4, 0.55, 0.7, 0.8];
  let profiling = false;
  if (session) {
    session.connect();
    session.post('HeapProfiler.startSampling', { samplingInterval: 512 * 1024 }, (error) => {
      profiling = !error;
      if (error) log('heap-profile-error', { message: error.message });
    });
  }

  // #region debug-point B:attribute directory scans to the registering watcher
  let drainWatchScans;
  if (process.env.C7N_DEV_WATCH_TRACE === '1' && /[/\\]forkedDev\.js$/.test(process.argv[1])) {
    /* eslint-disable global-require -- 仅在启用监听追踪时加载 chokidar 及其内部实现。 */
    const { FSWatcher } = require('chokidar');
    const NodeFsHandler = require('chokidar/lib/nodefs-handler');
    /* eslint-enable global-require */
    const originalAdd = FSWatcher.prototype.add;
    const originalScan = FSWatcher.prototype._readdirp;
    const originalRead = NodeFsHandler.prototype._handleRead;
    const watchers = new WeakMap();
    let nextWatcher = 0;
    let readContext;
    const roots = new Map();
    let scans = 0;
    let untracked = 0;
    FSWatcher.prototype.add = function tracedAdd(...args) {
      const [paths] = args;
      if (!watchers.has(this)) {
        watchers.set(this, ++nextWatcher);
        log('watch-register', { watcher: nextWatcher, paths });
      }
      return originalAdd.apply(this, args);
    };
    NodeFsHandler.prototype._handleRead = function tracedRead(...args) {
      const [, initialAdd, , target] = args;
      const previous = readContext;
      readContext = { initialAdd, target };
      try {
        return originalRead.apply(this, args);
      } finally {
        readContext = previous;
      }
    };
    FSWatcher.prototype._readdirp = function tracedScan(...args) {
      const [root] = args;
      const stream = originalScan.apply(this, args);
      if (!stream) return stream;
      scans += 1;
      const watcher = watchers.get(this);
      const key = `${watcher}:${root}`;
      let row = roots.get(key);
      if (!row && roots.size < 1024) {
        row = { watcher, root, scans: 0, initial: 0, targeted: 0 };
        roots.set(key, row);
      }
      if (row) {
        row.scans += 1;
        if (readContext?.initialAdd) row.initial += 1;
        if (readContext?.target) row.targeted += 1;
      } else {
        untracked += 1;
      }
      return stream;
    };
    drainWatchScans = (heapUsed) => {
      if (!scans) return;
      const topRoots = [...roots.values()].sort((a, b) => b.scans - a.scans).slice(0, 12);
      log('watch-scan-window', { scans, untracked, heapUsed, roots: topRoots });
      roots.clear();
      scans = 0;
      untracked = 0;
    };
  }
  // #endregion debug-point B

  let httpStarted = 0;
  let httpFinished = 0;
  let heapLow = Infinity;
  let lastGrowthProfile = 0;
  let growthProfiles = 0;
  // #region debug-point A:区分请求活动、编译和运行期堆突增
  if (profileWorker) {
    channel('http.server.request.start').subscribe(() => { httpStarted += 1; });
    channel('http.server.response.finish').subscribe(() => { httpFinished += 1; });
  }

  const sampleMemory = () => {
    const memory = process.memoryUsage();
    const heapLimit = v8.getHeapStatistics().heap_size_limit;
    log('memory', {
      ...memory, heapLimit, systemFree: os.freemem(), systemTotal: os.totalmem(),
      ...(profileWorker && { httpStarted, httpFinished }),
    });
    drainWatchScans?.(memory.heapUsed);
    if (!profiling) return;
    heapLow = Math.min(heapLow, memory.heapUsed);
    const now = Date.now();
    const growth = memory.heapUsed - heapLow;
    const threshold = memory.heapUsed >= thresholds[0] * heapLimit ? thresholds.shift() : undefined;
    const grew = growthProfiles < 8 && growth >= 384 * 1024 * 1024 && now - lastGrowthProfile >= 120000;
    if (threshold === undefined && !grew) return;
    if (threshold === undefined) growthProfiles += 1;
    lastGrowthProfile = now;
    heapLow = memory.heapUsed;
    session.post('HeapProfiler.getSamplingProfile', (error, result) => {
      if (error) {
        log('heap-profile-error', { message: error.message });
        return;
      }
      const label = threshold ?? `growth-${now}`;
      const file = `${process.env[logPathEnv]}.${process.pid}.${label}.heapprofile`;
      try {
        fs.writeFileSync(file, JSON.stringify(result.profile), {
          mode: 0o600,
        });
        log('heap-profile', { file, threshold, growth, heapUsed: memory.heapUsed });
      } catch (writeError) {
        log('heap-profile-error', { message: writeError.message });
      }
    });
  };

  log('process-start', { parentPid: process.ppid, entry: process.argv[1] });
  sampleMemory();
  setInterval(sampleMemory, profileWorker ? 5000 : 30000).unref();
  process.on('exit', code => {
    sampleMemory();
    log('process-exit', { code });
  });
}

module.exports = { createLogger, logPathEnv };
