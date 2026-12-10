/* eslint-disable no-await-in-loop, no-inner-declarations, no-console -- Ordered polling and CLI progress output are intentional. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const net = require('net');
const { spawn, spawnSync } = require('child_process');
const { once } = require('events');
const { setTimeout: delay } = require('timers/promises');
const WebSocket = require('ws');

const site = path.resolve(__dirname, '..');
const root = path.dirname(site);
const modalRoute = '/iframe/across-iframe/components-pro/modal/';
const iframeButton = "document.querySelector('.c7n-iframe-outer iframe')?.contentDocument?.querySelector('.c7n-iframe-content button')";
const marker = `c7n-hmr-${process.pid}-${Date.now()}`;
const demo = 'components/button/demo/basic.md';
const api = 'components/button/index.en-US.md';
const tsx = 'components/button/Button.tsx';
const less = 'components/button/style/index.less';
const iframe = 'components-pro/modal/demo/across-iframe.md';
const added = `components/button/demo/${marker}.md`;
const theme = 'site-new/src/pages/documentation.less';
const samplePaths = [demo, api, tsx, less, theme, iframe, added];
const startTimeout = Number(process.env.HMR_START_TIMEOUT_MS || 1200000);
const compileTimeout = Number(process.env.HMR_COMPILE_TIMEOUT_MS || startTimeout);
const stepTimeout = Number(process.env.HMR_STEP_TIMEOUT_MS || 60000);
const card = '#components-button-demo-basic';
const button = `${card} .c7n-demo-preview button`;
const originals = new Map();
const mutations = new Map();

function status() {
  const git = spawnSync('git', ['status', '--porcelain=v1', '--untracked-files=all', '--', ...samplePaths], { cwd: root, encoding: 'utf8' });
  if (git.error || git.status !== 0) throw git.error || new Error(git.stderr);
  return git.stdout;
}

function current(file) {
  try { return fs.readFileSync(path.join(root, file)); } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

function same(left, right) {
  return left === right || Boolean(left && right && left.equals(right));
}

function change(file, transform) {
  const before = originals.get(file);
  if (!same(current(file), before)) throw new Error(`${file} 在验收期间被其他进程修改`);
  const after = Buffer.from(transform(before?.toString('utf8')));
  if (same(before, after)) throw new Error(`${file} 找不到替换样本`);
  fs.writeFileSync(path.join(root, file), after, { flag: before ? 'w' : 'wx' });
  mutations.set(file, after);
}

function restore(file) {
  if (!mutations.has(file)) return;
  const before = originals.get(file);
  const contents = current(file);
  if (!same(contents, before)) {
    if (!same(contents, mutations.get(file))) throw new Error(`${file} 在验收期间被其他进程修改，请检查样本 ${marker}`);
    if (before) fs.writeFileSync(path.join(root, file), before);
    else fs.unlinkSync(path.join(root, file));
  }
  mutations.delete(file);
}

function discoverBrowser() {
  const candidates = [process.env.HMR_BROWSER];
  if (process.platform === 'win32') {
    for (const dir of [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean)) {
      candidates.push(path.join(dir, 'Microsoft/Edge/Application/msedge.exe'), path.join(dir, 'Google/Chrome/Application/chrome.exe'));
    }
  } else if (process.platform === 'darwin') {
    candidates.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge');
  } else {
    candidates.push('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge');
  }
  const browser = candidates.find((file) => file && fs.existsSync(file));
  if (!browser) throw new Error('找不到 Chrome、Chromium 或 Edge。可用 HMR_BROWSER 指定可执行文件，或执行 npm run check:manual。');
  return browser;
}

async function waitFor(label, test, timeout = stepTimeout) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const result = await test();
    if (result) return result;
    await delay(300);
  }
  throw new Error(`${label} 超时 (${timeout} ms)`);
}

async function freePort() {
  const server = net.createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((resolve) => { server.close(resolve); });
  return port;
}

async function connect(url) {
  const socket = new WebSocket(url, { handshakeTimeout: 5000 });
  await once(socket, 'open');
  const pending = new Map();
  let id = 0;
  socket.on('message', (data) => {
    const message = JSON.parse(data);
    const request = pending.get(message.id);
    if (request) {
      pending.delete(message.id);
      clearTimeout(request.timer);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    }
  });
  socket.on('error', (error) => console.error(`浏览器连接: ${error.message}`));
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      if (socket.readyState !== WebSocket.OPEN) { reject(new Error('浏览器连接已关闭')); return; }
      id += 1;
      const requestId = id;
      const timer = setTimeout(() => {
        pending.delete(requestId);
        reject(new Error(`浏览器命令超时: ${method}`));
      }, method === 'Page.navigate' ? startTimeout : 10000);
      pending.set(requestId, { timer, resolve, reject });
      socket.send(JSON.stringify({ id: requestId, method, params }));
    });
  }
  return { send, close: () => socket.close() };
}

async function run() {
  const executable = discoverBrowser();
  const before = status();
  for (const file of samplePaths) originals.set(file, current(file));
  if (originals.get(added)) throw new Error(`临时文件已存在: ${added}`);
  for (const file of samplePaths.slice(0, -1)) {
    if (!originals.get(file)) throw new Error(`缺少 HMR 样本: ${file}`);
  }
  console.log('请在生产构建退出后运行。本次通过仓库根目录 npm start 启动独立端口的开发服务器。');
  let dev;
  let browser;
  let cdp;
  let profile;
  const errors = [];
  const interrupt = new AbortController();
  const stop = () => interrupt.abort(new Error('验收被中断'));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  const poll = (label, test, timeout) => waitFor(label, () => {
    interrupt.signal.throwIfAborted();
    if (dev.exitCode !== null || dev.signalCode !== null) throw new Error(`npm start 已退出 (${dev.exitCode ?? dev.signalCode})`);
    return test();
  }, timeout);
  try {
    const port = Number(process.env.HMR_PORT || await freePort());
    const origin = `http://127.0.0.1:${port}`;
    const windows = process.platform === 'win32';
    dev = spawn(windows ? 'cmd.exe' : 'npm', windows ? ['/d', '/c', 'npm start'] : ['start'], {
      cwd: root,
      detached: !windows,
      env: { ...process.env, BROWSER: 'none', HOST: '127.0.0.1', PORT: String(port), SITE_BASE: '/', NODE_ENV: 'development', SITE_SMOKE_ONLY: '0', C7N_HMR_CHECK: '1' },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    let revision = 0;
    let completed;
    let partial = '';
    dev.stdout.setEncoding('utf8');
    dev.stdout.on('data', (chunk) => {
      process.stdout.write(chunk);
      const lines = (partial + chunk).split('\n');
      partial = lines.pop();
      for (const line of lines) {
        if (line.trim() === '[c7n-hmr] start') revision += 1;
        const done = line.trim().match(/^\[c7n-hmr\] done (\{.*\})$/);
        if (done) completed = { revision, ...JSON.parse(done[1]) };
      }
    });
    async function rebuild(label, write) {
      const previousRevision = revision;
      write();
      const result = await poll(`${label} webpack 编译`, () => (
        completed?.revision > previousRevision && completed.revision === revision && completed
      ), compileTimeout);
      if (result.errors) throw new Error(`${label} webpack 编译失败 (${result.hash})`);
      console.log(`${label} webpack 编译完成 (${result.hash})`);
    }
    let devError;
    dev.on('error', (error) => { devError = error; });
    console.log(`等待 ${origin}/components/button/（冷启动各阶段最多 ${startTimeout} ms）`);
    const startupSignal = AbortSignal.any([interrupt.signal, AbortSignal.timeout(startTimeout)]);
    const entry = await poll('开发页面 HTML 和入口脚本地址', async () => {
      if (devError) throw devError;
      try {
        const response = await fetch(`${origin}/components/button/`, { signal: startupSignal });
        if (!response.ok || !response.headers.get('content-type')?.startsWith('text/html')) {
          await response.body?.cancel();
          return false;
        }
        const html = await response.text();
        const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)];
        return scripts.map((match) => new URL(match[1], response.url)).find((url) => url.origin === origin && /\.js$/.test(url.pathname));
      } catch { return false; }
    }, startTimeout);
    console.log(`等待冷编译入口 ${entry.pathname}`);
    const entrySignal = AbortSignal.any([interrupt.signal, AbortSignal.timeout(startTimeout)]);
    await poll('开发入口 JS', async () => {
      try {
        const response = await fetch(entry, { signal: entrySignal });
        if (!response.ok || !/javascript|ecmascript/i.test(response.headers.get('content-type') || '')) {
          await response.body?.cancel();
          return false;
        }
        let bytes = 0;
        for await (const chunk of response.body) bytes += chunk.byteLength;
        return bytes > 0;
      } catch { return false; }
    }, startTimeout);

    profile = fs.mkdtempSync(path.join(os.tmpdir(), 'c7n-hmr-edge-'));
    browser = spawn(executable, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-gpu',
      '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
    let browserError;
    browser.on('error', (error) => { browserError = error; });
    const debuggingPort = await poll('浏览器调试端口', () => {
      if (browserError) throw browserError;
      if (browser.exitCode !== null) throw new Error(`浏览器已退出 (${browser.exitCode})`);
      const contents = fs.existsSync(path.join(profile, 'DevToolsActivePort')) && fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8');
      return contents && Number(contents.split('\n')[0]);
    }, 12000);
    const targets = await (await fetch(`http://127.0.0.1:${debuggingPort}/json/list`, { signal: AbortSignal.timeout(5000) })).json();
    cdp = await connect(targets.find(({ type }) => type === 'page').webSocketDebuggerUrl);

    async function evaluate(expression) {
      const { result, exceptionDetails } = await cdp.send('Runtime.evaluate', { expression, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result.value;
    }
    async function checkDom(label, expression, baseline, timeout) {
      return poll(label, async () => {
        // 刷新时 CDP 的执行上下文可能短暂不可用，demo 也需要进入视口后才会挂载。
        let state;
        try {
          state = await evaluate(`(() => {
            const documentOrigin = performance.timeOrigin;
            const navigation = performance.getEntriesByType('navigation')[0]?.type;
            if (${baseline !== undefined} && (documentOrigin === ${baseline} || navigation !== 'reload')) return null;
            document.querySelector(${JSON.stringify(card)})?.scrollIntoView();
            return (${expression}) ? documentOrigin : null;
          })()`);
        } catch (error) {
          if (/context|navigat|浏览器命令超时: Runtime\.evaluate/i.test(error.message)) return false;
          throw error;
        }
        return state;
      }, timeout);
    }
    const query = (selector) => `document.querySelector(${JSON.stringify(selector)})`;
    const text = (selector, value) => `${query(selector)}?.textContent.includes(${JSON.stringify(value)})`;
    const navigate = async (route) => {
      const { errorText } = await cdp.send('Page.navigate', { url: `${origin}${route}` });
      if (errorText) throw new Error(`无法打开 ${route}: ${errorText}`);
    };
    async function step(label, test) {
      try { await test(); console.log(`通过 ${label}`); }
      catch (error) {
        interrupt.signal.throwIfAborted();
        errors.push(`${label}: ${error.message}`);
        console.error(`失败 ${errors[errors.length - 1]}`);
      }
    }
    const initialButton = text(button, 'Rasied');
    async function buttonPage(timeout) {
      return checkDom('初始化 Button demo', initialButton, undefined, timeout);
    }
    async function verify(label, file, transform, expression, route = '/components/button/') {
      await step(label, async () => {
        const isButtonPage = route === '/components/button/';
        const initial = isButtonPage ? initialButton : `${iframeButton}?.textContent.includes('Open')`;
        if (!isButtonPage) await navigate(route);
        const baseline = await checkDom(`初始化 ${label}`, initial);
        let changedDocument;
        try {
          interrupt.signal.throwIfAborted();
          await rebuild(label, () => change(file, transform));
          changedDocument = await checkDom(label, expression, baseline);
        } finally {
          if (mutations.has(file)) await rebuild(`恢复 ${file}`, () => restore(file));
        }
        // 恢复也会触发整页刷新；下一用例必须在恢复后的新文档里取基线。
        await checkDom(`恢复 ${label}`, initial, changedDocument);
      });
    }
    await navigate('/components/button/');
    await buttonPage(startTimeout);
    console.log(`开发入口 ${entry.pathname} 和 Button 首屏已加载，开始 HMR 验收`);
    await verify('demo Markdown 更新渲染与源码', demo, (value) => value.replace('>Rasied</Button>', `>${marker}</Button>`),
      `${text(button, marker)} && ${text(`${card} pre code`, marker)}`);
    await verify('API Markdown 更新文章与目录', api, (value) => value.replace('## When To Use', `## ${marker}`),
      `${text('article.c7n-doc-content', marker)} && ${text('.c7n-doc-toc', marker)}`);
    await verify('Button TSX 更新预览 DOM', tsx, (value) => value.replace('ref={this.saveRef}', `data-c7n-hmr="${marker}" ref={this.saveRef}`),
      `${query(button)}?.getAttribute('data-c7n-hmr') === ${JSON.stringify(marker)}`);
    await verify('Button Less 更新计算样式', less, (value) => `${value}\n.c7n-btn { --c7n-hmr-check: ${marker}; }\n`,
      `${query(button)} && getComputedStyle(${query(button)}).getPropertyValue('--c7n-hmr-check').trim() === ${JSON.stringify(marker)}`);
    await verify('站点主题 Less 更新计算样式', theme, (value) => `${value}\n.c7n-doc-content { --c7n-theme-check: ${marker}; }\n`,
      `${query('.c7n-doc-content')} && getComputedStyle(${query('.c7n-doc-content')}).getPropertyValue('--c7n-theme-check').trim() === ${JSON.stringify(marker)}`);
    await step('新增并删除 demo 卡片', async () => {
      const baseline = await buttonPage();
      const temporaryCard = query(`#components-button-demo-${marker}`);
      let addedDocument;
      try {
        interrupt.signal.throwIfAborted();
        await rebuild('新增 demo', () => change(added, () => originals.get(demo).toString('utf8').replace('en-US: Type', `en-US: ${marker}`)));
        addedDocument = await checkDom('新增 demo 卡片', temporaryCard, baseline);
      } finally {
        if (mutations.has(added)) await rebuild('删除 demo', () => restore(added));
      }
      await checkDom('删除 demo 卡片', `${query(card)} && !${temporaryCard}`, addedDocument);
    });
    await verify('iframe demo 更新预览', iframe, (value) => value.replace('>Open</Button>', `>${marker}</Button>`),
      `${iframeButton}?.textContent.includes(${JSON.stringify(marker)})`, modalRoute);
  } catch (error) {
    errors.push(error.message);
  } finally {
    try {
      for (const file of mutations.keys()) {
        try { restore(file); } catch (error) { errors.push(error.message); }
      }
      cdp?.close();
      browser?.kill();
      if (dev?.pid && dev.exitCode === null && dev.signalCode === null) {
        if (process.platform === 'win32') {
          const stopped = spawnSync('taskkill', ['/pid', String(dev.pid), '/t', '/f'], { encoding: 'utf8' });
          if (stopped.status !== 0) errors.push(`清理开发服务器失败: ${stopped.error?.message || stopped.stderr}`);
        } else {
          process.kill(-dev.pid, 'SIGTERM');
        }
      }
      if (status() !== before || samplePaths.some((file) => !same(originals.get(file), current(file)))) {
        errors.push('HMR 样本与运行前的内容或 Git 状态不同');
      } else console.log('HMR 样本内容和 Git 状态已恢复到运行前');
      if (profile) {
        try { await fs.promises.rm(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 }); }
        catch (error) { errors.push(`清理浏览器临时配置失败: ${error.message}`); }
      }
    } finally {
      process.off('SIGINT', stop);
      process.off('SIGTERM', stop);
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
}

run().catch((error) => { console.error(error.message); process.exitCode = 1; });
