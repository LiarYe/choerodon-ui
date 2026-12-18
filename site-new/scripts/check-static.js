/* eslint-disable no-await-in-loop, no-console -- Static checks intentionally await requests and report progress in sequence. */
const { existsSync, promises: fs } = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { once } = require('events');
const { setTimeout: delay } = require('timers/promises');
const { parse } = require('parse5');
const WebSocket = require('ws');
const { getInputs } = require('./parse-docs');

const output = path.resolve(__dirname, '../../_site-new');
const base = `${(process.env.SITE_BASE || '/choerodon-ui/').replace(/\/$/, '')}/`;
const apiRoutes = ['/components/configure#API', '/components-pro/data-set-cn/#Field-Props'];
const keyRoutes = ['/', '/index-en', '/index-cn', '/docs/react/introduce', '/docs/react/introduce-cn',
  '/components/button/', '/components/button-cn/', '/components-pro/data-set/', '/components-pro/data-set-cn/',
  '/changelog', '/changelog-cn', '/404.html'];
const contentTypes = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.ico': 'image/x-icon', '.gif': 'image/gif', '.webp': 'image/webp',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
};

async function resolveFile(urlPath) {
  if (!urlPath.startsWith(base)) return;
  const name = decodeURIComponent(urlPath.slice(base.length));
  const file = path.resolve(output, name);
  if (name.includes('\\') || path.relative(output, file).split(path.sep)[0] === '..') return;
  const candidates = !name || name.endsWith('/') ? [path.join(file, 'index.html')]
    : [file, ...(!path.extname(file) ? [`${file}.html`, path.join(file, 'index.html')] : [])];
  for (const candidate of candidates) {
    const info = await fs.stat(candidate).catch((error) => {
      if (!['ENOENT', 'ENOTDIR'].includes(error.code)) throw error;
    });
    if (info?.isFile()) return candidate;
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const file = await resolveFile(url.pathname);
    if (!file) {
      res.writeHead(404).end('Not found');
      return;
    }
    const body = await fs.readFile(file);
    res.writeHead(200, {
      'content-type': contentTypes[path.extname(file)] || 'application/octet-stream',
      'x-static-file': encodeURI(path.relative(output, file).split(path.sep).join('/')),
    }).end(body);
  } catch (error) {
    res.writeHead(error instanceof URIError ? 400 : 500).end(error.message);
  }
});

function htmlReferences(html, page) {
  const elements = [];
  function visit(node) {
    if (node.tagName) elements.push(node);
    for (const child of node.childNodes || []) visit(child);
  }
  visit(parse(html));
  const attr = (node, name) => node.attrs?.find((item) => item.name === name)?.value;
  const baseUrl = elements.find((node) => node.tagName === 'base' && attr(node, 'href'));
  const documentUrl = baseUrl ? new URL(attr(baseUrl, 'href'), page) : page;
  const references = [];
  for (const node of elements) {
    const { tagName } = node;
    const rel = (attr(node, 'rel') || '').toLowerCase();
    const linkedAsset = tagName === 'link' && /\b(stylesheet|icon|preload|prefetch|modulepreload|manifest)\b/.test(rel);
    const src = attr(node, 'src') || attr(node, 'poster') || (linkedAsset && attr(node, 'href'));
    if (src) references.push({ url: new URL(src, documentUrl), type: tagName, required: true });
    const srcset = attr(node, 'srcset');
    if (srcset && !srcset.startsWith('data:')) {
      for (const entry of srcset.split(',')) {
        const srcsetUrl = entry.trim().split(/\s+/)[0];
        if (srcsetUrl) references.push({ url: new URL(srcsetUrl, documentUrl), type: tagName, required: true });
      }
    }
    const href = tagName === 'a' && attr(node, 'href');
    if (href) references.push({ url: new URL(href, documentUrl), type: tagName, required: false });
  }
  return references;
}

async function check(origin) {
  const inputs = getInputs();
  const iframeRoutes = inputs.flatMap((doc) => doc.demos.map(({ id }) => `/iframe/${id}${doc.route}`));
  if (!iframeRoutes.length) throw new Error('未在文档索引中找到 iframe 路由');
  const routes = [...new Set([...keyRoutes, ...apiRoutes, ...inputs.map(({ route }) => route), ...iframeRoutes])];
  const errors = new Set();
  const pages = new Set();
  const resources = new Map();
  const missing = `${base}__static_check_missing__`;
  const missingPaths = [missing, `${missing}.js`];
  if (base !== '/') missingPaths.push('/index.html');
  for (const url of missingPaths) {
    const response = await fetch(`${origin}${url}`);
    if (response.status !== 404) errors.add(`${url} 应返回 404，实际 ${response.status}`);
    await response.text();
  }

  async function checkAsset(url, type) {
    if (url.origin !== origin) return;
    if (!url.pathname.startsWith(base)) throw new Error(`逃出部署前缀: ${url.pathname}`);
    const resourceKey = `${url.pathname}${url.search}`;
    if (!resources.has(resourceKey)) resources.set(resourceKey, (async () => {
      const response = await fetch(new URL(resourceKey, origin));
      const contentType = response.headers.get('content-type') || '';
      const body = await response.text();
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${resourceKey}`);
      return { contentType, body };
    })());
    const { contentType, body } = await resources.get(resourceKey);
    if (type === 'iframe' ? !contentType.startsWith('text/html') : contentType.startsWith('text/html')) {
      throw new Error(`资源 Content-Type 不符: ${resourceKey} (${contentType})`);
    }
    if (contentType.startsWith('text/css')) {
      for (const [, value] of body.matchAll(/url\(\s*['"]?([^)'"\s]+)['"]?\s*\)/gi)) {
        if (!value.startsWith('#')) {
          const target = new URL(value, url);
          if (target.pathname !== url.pathname && !target.pathname.endsWith('.css')) await checkAsset(target, 'css-url');
        }
      }
    }
  }

  await checkAsset(new URL(`${base}color.less`, origin), 'less').catch((error) => errors.add(error.message));
  let passed = 0;
  for (const route of routes) {
    const url = new URL(`${base}${route.slice(1)}`, origin);
    try {
      if (!pages.has(url.pathname)) {
        const response = await fetch(url, { redirect: 'manual' });
        const html = await response.text();
        if (response.status !== 200 || !response.headers.get('content-type')?.startsWith('text/html')) {
          throw new Error(`HTTP ${response.status}，没有独立 HTML`);
        }
        if (route !== '/' && response.headers.get('x-static-file') === 'index.html') {
          throw new Error('返回了首页 HTML');
        }
        const references = htmlReferences(html, url);
        pages.add(url.pathname);
        if (!references.some(({ type, url: ref }) => type === 'script' && ref.origin === origin)) {
          errors.add(`${route}: 无本地脚本入口`);
        }
        for (const { url: ref, type, required } of references) {
          if (ref.origin !== origin) continue;
          if (!ref.pathname.startsWith(base)) {
            errors.add(`${route}: ${type} ${ref.pathname} 逃出部署前缀`);
          } else if (required) {
            try { await checkAsset(ref, type); } catch (error) { errors.add(`${route}: ${error.message}`); }
          } else if (ref.hash && !(await resolveFile(ref.pathname))) {
            errors.add(`${route}: 锚点链接目标没有静态文件 ${ref.pathname}${ref.hash}`);
          }
        }
      }
      passed += 1;
      if (keyRoutes.includes(route) || apiRoutes.includes(route)) console.log(`通过 ${base}${route.slice(1)}`);
    } catch (error) {
      errors.add(`${route}: ${error.message}`);
    }
  }
  console.log(`静态路由 ${passed}/${routes.length}，其中要求检查 ${iframeRoutes.length} 个 iframe 路由，已请求 ${resources.size} 个本地资源 URL。`);
  if (errors.size) throw new Error(`静态验收发现 ${errors.size} 项问题\n${[...errors].join('\n')}`);
}

// Keep Chromium discovery in sync with check-hmr.js. That script also uses CDP via ws.
function discoverBrowser() {
  const candidates = [process.env.STATIC_BROWSER, process.env.HMR_BROWSER];
  if (process.platform === 'win32') {
    for (const dir of [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean)) {
      candidates.push(path.join(dir, 'Microsoft/Edge/Application/msedge.exe'), path.join(dir, 'Google/Chrome/Application/chrome.exe'));
    }
  } else if (process.platform === 'darwin') {
    candidates.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge');
  } else {
    candidates.push('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge');
  }
  const executable = candidates.find((file) => file && existsSync(file));
  if (!executable) throw new Error('找不到 Chrome、Chromium 或 Edge。可用 STATIC_BROWSER 或 HMR_BROWSER 指定可执行文件。');
  return executable;
}

const stepTimeout = Number(process.env.STATIC_STEP_TIMEOUT_MS || 45000);

async function waitFor(label, test, timeout = stepTimeout) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const value = await test();
    if (value) return value;
    await delay(200);
  }
  throw new Error(`${label} 超时 (${timeout} ms)`);
}

async function connectBrowser(socket) {
  await once(socket, 'open');
  const pending = new Map();
  let id = 0;
  socket.on('message', (data) => {
    const message = JSON.parse(data);
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    clearTimeout(request.timer);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message.result);
  });
  socket.on('error', (error) => console.error(`浏览器连接: ${error.message}`));
  socket.on('close', () => {
    for (const { timer, reject } of pending.values()) {
      clearTimeout(timer);
      reject(new Error('浏览器连接已关闭'));
    }
    pending.clear();
  });
  return (method, params = {}) => new Promise((resolve, reject) => {
    if (socket.readyState !== WebSocket.OPEN) { reject(new Error('浏览器连接已关闭')); return; }
    id += 1;
    const requestId = id;
    const timer = setTimeout(() => {
      pending.delete(requestId);
      reject(new Error(`浏览器命令超时: ${method}`));
    }, 10000);
    pending.set(requestId, { timer, resolve, reject });
    socket.send(JSON.stringify({ id: requestId, method, params }));
  });
}

async function checkBrowser(origin) {
  const executable = discoverBrowser();
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'c7n-static-chromium-'));
  let browser;
  let socket;
  try {
    browser = spawn(executable, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-gpu',
      '--window-size=1440,1000', '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0',
      `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
    let browserError;
    browser.on('error', (error) => { browserError = error; });
    const port = await waitFor('浏览器调试端口', async () => {
      if (browserError) throw browserError;
      if (browser.exitCode !== null) throw new Error(`浏览器已退出 (${browser.exitCode})`);
      const contents = await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8').catch((error) => {
        if (error.code !== 'ENOENT') throw error;
        return '';
      });
      return Number(contents.split('\n')[0]);
    }, 12000);
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(5000) })).json();
    socket = new WebSocket(targets.find(({ type }) => type === 'page').webSocketDebuggerUrl, { handshakeTimeout: 5000 });
    const send = await connectBrowser(socket);
    await runBrowserChecks(origin, send);
  } finally {
    socket?.close();
    browser?.kill();
    await fs.rm(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 });
  }
}

async function runBrowserChecks(origin, send) {
  const url = (route) => `${origin}${base}${route.slice(1)}`;
  const quote = JSON.stringify;
  const article = 'article.c7n-doc-content';
  const query = (selector, root = 'document') => `${root}?.querySelector(${quote(selector)})`;
  const matching = (selector, value, root = 'document') =>
    `[...(${root}?.querySelectorAll(${quote(selector)}) || [])].find((el) => el.textContent.trim() === ${quote(value)})`;
  const preview = (id) => `#${id} .c7n-demo-preview`;
  const frame = (selector) => `(${query(selector)})?.contentDocument`;

  async function evaluate(expression) {
    try {
      const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result?.value;
    } catch (error) {
      if (/execution context was destroyed|cannot find context|inspected target navigated/i.test(error.message)) return undefined;
      throw error;
    }
  }

  const visible = (expression) => `Boolean((${expression})?.checkVisibility({ visibilityProperty: true }))`;
  const expect = (label, expression) => waitFor(label, () => evaluate(expression));
  const show = (label, expression) => expect(label, visible(expression));
  // Keep the origin, deployment prefix and fragment exact; the router normalizes trailing slashes.
  const locationIs = (route, href = 'location.href') => `(${href})?.replace(/\\/(?=[?#]|$)/, '') === ${quote(url(route).replace(/\/(?=[?#]|$)/, ''))}`;

  async function click(label, expression) {
    // The element is scoped to a rendered preview, article, or frame, never to the source code panel.
    await expect(label, `(() => {
      const el = ${expression};
      if (!el?.checkVisibility({ visibilityProperty: true }) || el.matches(':disabled')) return false;
      el.click();
      return true;
    })()`);
  }

  async function navigate(route) {
    const { errorText } = await send('Page.navigate', { url: url(route) });
    if (errorText) throw new Error(`${route}: ${errorText}`);
    await expect(`到达 ${route}`, locationIs(route));
  }

  async function reload() {
    const before = await expect('记录当前文档', 'performance.timeOrigin');
    await send('Page.reload', { ignoreCache: true });
    await expect('浏览器重新加载文档', `performance.timeOrigin !== ${before} && performance.getEntriesByType('navigation')[0]?.type === 'reload'`);
  }

  async function reveal(id) {
    await expect(`滚动到示例 ${id}`, `(() => {
      const el = document.getElementById(${quote(id)});
      if (!el) return false;
      el.scrollIntoView({ block: 'center' });
      return true;
    })()`);
  }

  let total = 0;
  const errors = [];
  async function step(label, test) {
    total += 1;
    try {
      await test();
      console.log(`浏览器通过 ${label}`);
    } catch (error) {
      errors.push(`${label}: ${error.message}`);
      console.error(`浏览器失败 ${errors[errors.length - 1]}`);
    }
  }

  await step('英文兼容首页、默认英文首页及首页和介绍页语言切换', async () => {
    const englishHome = matching('main.c7n-home[lang="en-US"] h2', 'Choerodon UI Features');
    await navigate('/index-en');
    await show('英文兼容首页正文', englishHome);
    await navigate('/');
    await show('默认英文首页正文', englishHome);
    await click('从首页切换中文', matching('header nav a', '简体中文'));
    await expect('中文首页 URL', locationIs('/index-cn'));
    await show('中文首页正文', matching('main.c7n-home[lang="zh-CN"] h2', 'Choerodon UI 特性'));
    await click('从首页切回英文', matching('header nav a', 'English'));
    await expect('切回默认英文首页 URL', locationIs('/'));
    await show('切回默认英文首页正文', englishHome);
    await click('Getting Started 链接', matching('main.c7n-home a', 'Getting Started'));
    await expect('英文介绍 URL', locationIs('/docs/react/introduce'));
    await show('英文介绍正文', matching(`${article}[lang="en-US"] .markdown h2`, 'Installation'));
    await click('从介绍切换中文', matching('header nav a', '简体中文'));
    await expect('中文介绍 URL', locationIs('/docs/react/introduce-cn'));
    await show('中文介绍正文', matching(`${article}[lang="zh-CN"] .markdown h2`, '安装'));
    await click('从介绍切回英文', matching('header nav a', 'English'));
    await expect('切回英文介绍 URL', locationIs('/docs/react/introduce'));
    await show('切回英文介绍正文', matching(`${article}[lang="en-US"] .markdown h2`, 'Installation'));
    await click('从介绍页进入组件', matching('header nav a', 'Components'));
    await expect('英文 Button URL', locationIs('/components/button/'));
    await show('英文 Button 正文', matching(`${article}[lang="en-US"] h1`, 'Button'));
    await reload();
    await expect('刷新后仍在英文 Button 页', locationIs('/components/button/'));
    await show('刷新后的英文 Button 正文', matching(`${article}[lang="en-US"] h1`, 'Button'));
  });

  await step('窄屏首页 Logo 与主导航', async () => {
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
    try {
      await navigate('/index-cn');
      await expect('Logo 图片成功加载且可见', `(() => {
        const logo = ${query('header img[alt="Choerodon UI"]')};
        return ${visible('logo')} && logo.naturalWidth > 0;
      })()`);
      await expect('移动端导航在视口内换行', `(() => {
        const links = [...document.querySelectorAll('.c7n-doc-site header nav a')];
        const bounds = links.map((link) => link.getBoundingClientRect());
        return links.length >= 7 && bounds.every((rect) => rect.width > 0 && rect.left >= 0 && rect.right <= innerWidth)
          && new Set(bounds.map((rect) => rect.top)).size > 1;
      })()`);
      await click('窄屏组件入口', matching('header nav a', '组件'));
      await expect('到达中文 Button', locationIs('/components/button-cn/'));
      await show('中文 Button 正文', matching(`${article} h1`, 'Button 按钮'));
    } finally {
      await send('Emulation.clearDeviceMetricsOverride');
    }
  });

  for (const [index, source, heading] of [
    [0, '/components/config-provider/', 'API'],
    [1, '/components-pro/table-cn/', 'Field Props'],
  ]) {
    const route = apiRoutes[index];
    const target = new URL(url(route));
    const id = decodeURIComponent(target.hash.slice(1));
    const pathname = target.pathname.replace(/\/$/, '');
    const atTarget = `location.origin === ${quote(origin)} && location.pathname.replace(/\\/$/, '') === ${quote(pathname)} && location.hash === ${quote(target.hash)}`;
    const anchor = `document.getElementById(${quote(id)})`;
    const renderedAnchor = `(() => {
      const el = ${anchor};
      const heading = el?.closest('h2, h3');
      if (!heading?.closest(${quote(`${article} .markdown`)}) || heading.textContent.trim() !== ${quote(heading)}) return false;
      const { top, bottom } = heading.getBoundingClientRect();
      return bottom > 0 && top < innerHeight;
    })()`;
    await step(`${route} 直达、点击正文链接、整页刷新`, async () => {
      await navigate(route);
      await expect('直达 API 标题和锚点位置', renderedAnchor);
      await navigate(source);
      await click('点击指向旧 API 锚点的正文链接', `[...document.querySelectorAll(${quote(`${article} .markdown a`)})].find((el) =>
        el.origin === ${quote(origin)} && el.pathname.replace(/\\/$/, '') === ${quote(pathname)} && el.hash === ${quote(target.hash)})`);
      await expect('点击后到达 API 锚点', `(${atTarget}) && ${renderedAnchor}`);
      await reload();
      await expect('刷新后恢复 API 锚点', `(${atTarget}) && ${renderedAnchor}`);
    });
  }

  await step('基础 Button 真实按钮、刷新示例重新挂载、整页刷新', async () => {
    const route = '/components/button/';
    const id = 'components-button-demo-basic';
    const action = (label) => query(`#${id} button.c7n-demo-action[aria-label="${label}"]`);
    const button = matching(`${preview(id)} button.c7n-btn`, 'Rasied');
    await navigate(route);
    await reveal(id);
    await show('实际 Button', button);
    await evaluate(`window.__staticCheckButton = ${button}; true`);
    const refreshPoint = await expect('刷新按钮位置', `(() => {
      const button = ${action('Refresh demo')};
      if (!button) return false;
      button.scrollIntoView({ block: 'center' });
      const { x, y, width, height } = button.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    })()`);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...refreshPoint });
    const tooltip = query('.c7n-tooltip:not(.c7n-tooltip-hidden)');
    await show('刷新提示可见', tooltip);
    await evaluate(`window.__staticCheckRefreshTop = (${action('Refresh demo')}).getBoundingClientRect().top; true`);
    for (let index = 0; index < 3; index += 1) {
      for (const type of ['mousePressed', 'mouseReleased']) {
        await send('Input.dispatchMouseEvent', { type, ...refreshPoint, button: 'left', clickCount: 1 });
      }
      await expect('示例重新挂载且刷新提示贴近按钮', `(() => {
        const trigger = (${action('Refresh demo')}).getBoundingClientRect();
        const overlay = (${tooltip})?.getBoundingClientRect();
        return ${visible(button)} && !window.__staticCheckButton.isConnected && ${visible(tooltip)}
          && Math.abs(trigger.top - window.__staticCheckRefreshTop) < 1 && overlay
          && Math.min(Math.abs(overlay.bottom - trigger.top), Math.abs(overlay.top - trigger.bottom)) < 10;
      })()`);
      await evaluate(`window.__staticCheckButton = ${button}; true`);
    }
    await reload();
    await expect('刷新后 Button URL', locationIs(route));
    await reveal(id);
    await show('刷新后实际 Button', button);
    await expect('收起时隐藏复制按钮', `!(${action('Copy source')})?.getClientRects().length`);
    await click('展开原始源码', action('View source'));
    await expect('展开的源码保留公共包导入', `(() => {
      const toggle = ${action('Hide source')};
      const source = document.getElementById(toggle?.getAttribute('aria-controls'));
      const caption = toggle?.closest('.c7n-demo-caption');
      const code = source?.querySelector('pre code');
      return toggle?.getAttribute('aria-expanded') === 'true' && ${visible('code')} && code.textContent.includes("from 'choerodon-ui'")
        && code.textContent.includes("from 'react-dom/client'") && code.textContent.includes('createRoot(')
        && code.querySelector('.token.keyword') && caption.nextElementSibling === source
        && source.getBoundingClientRect().top >= caption.getBoundingClientRect().bottom - 1
        && getComputedStyle(caption.querySelector('h3')).whiteSpace === 'nowrap';
    })()`);
    await send('Page.bringToFront');
    await send('Browser.grantPermissions', { origin, permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] });
    const point = await expect('复制按钮位置', `(() => {
      const button = ${action('Copy source')};
      if (!button) return false;
      button.scrollIntoView({ block: 'center' });
      const { x, y, width, height } = button.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    })()`);
    for (const type of ['mousePressed', 'mouseReleased']) {
      await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
    }
    const copied = matching('.c7n-message-success', 'Copied');
    const copyFailed = matching('.c7n-message-error', 'Copy failed');
    const clipboard = await expect('复制结果', `(${copied})?.textContent || (${copyFailed})?.textContent`);
    if (clipboard !== 'Copied') throw new Error('浏览器未能写入剪贴板');
    const standalone = '/iframe/basic/components/button/';
    await expect('独立入口保留旧 URL 和链接属性', `(() => {
      const link = ${query(`#${id} a.c7n-demo-action[aria-label="Open standalone demo"]`)};
      return ${visible('link')} && link.href === ${quote(url(standalone))} && link.target === 'single-demo'
        && link.relList.contains('noopener') && link.relList.contains('noreferrer');
    })()`);
    await navigate(standalone);
    await show('独立入口实际渲染', matching(`main.c7n-iframe-content#${id} button.c7n-btn`, 'Rasied'));
  });

  // 阻止样式来源示例挂载，验证 Markdown 样式不依赖该示例的预览模块。
  await send('Page.enable');
  const { identifier: skipBasicDemo } = await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.IntersectionObserver = class extends window.IntersectionObserver {
      observe(target) {
        if (!target.matches('#components-badge-demo-basic, #components-carousel-demo-basic')) super.observe(target);
      }
    };
  ` });
  for (const [route, id, scope] of [
    ['/components/badge/', 'components-badge-demo-size', preview('components-badge-demo-size')],
    ['/iframe/size/components/badge/', 'components-badge-demo-size', 'main.c7n-iframe-content#components-badge-demo-size'],
  ]) {
    await step(`${route} Badge size 继承共享样式`, async () => {
      await navigate(route);
      if (route.startsWith('/components/')) await reveal(id);
      await expect('两个 Badge 的占位元素为 42×42px，右间距为 20px', `(() => {
        const badges = [...document.querySelectorAll(${quote(`${scope} .c7n-badge:not(.c7n-badge-status)`)})];
        return badges.length === 2 && badges.every((badge) => {
          const head = badge.querySelector('a.head-example');
          if (!${visible('badge')} || !${visible('head')}) return false;
          const { width, height } = getComputedStyle(head);
          return width === '42px' && height === '42px' && getComputedStyle(badge).marginRight === '20px';
        });
      })()`);
    });
  }

  const carouselStyles = `[...document.querySelectorAll('[data-demo-component="/components/carousel"] > style')].map((style) => style.textContent)`;
  const carouselSlideCheck = (scope) => `(() => {
    const slide = ${query(`${scope} .c7n-slick-slide`)};
    const title = slide?.querySelector('h3');
    if (!${visible('slide')} || !title) return false;
    const { height, backgroundColor } = getComputedStyle(slide);
    return height === '160px' && backgroundColor === 'rgb(54, 77, 121)' && getComputedStyle(title).color === 'rgb(255, 255, 255)';
  })()`;
  let componentStyles;
  await step('/components/carousel-cn/#components-carousel-demo-autoplay Carousel autoplay 继承共享样式', async () => {
    await navigate('/components/carousel-cn/#components-carousel-demo-autoplay');
    await reveal('components-carousel-demo-autoplay');
    await expect('轮播为 160px 高、蓝色背景、白色标题',
      carouselSlideCheck(preview('components-carousel-demo-autoplay')));
    componentStyles = await expect('组件页已加载其他普通示例的样式', `(() => {
      const styles = ${carouselStyles};
      return styles.some((css) => css.includes('#components-carousel-demo-vertical')) && JSON.stringify(styles);
    })()`);
    if (!await evaluate(`(${query(preview('components-carousel-demo-basic'))})?.childElementCount === 0`)) {
      throw new Error('样式来源示例应存在但尚未挂载');
    }
  });
  await step('/iframe/autoplay/components/carousel-cn/ Carousel autoplay 继承共享样式', async () => {
    await navigate('/iframe/autoplay/components/carousel-cn/');
    await expect('轮播为 160px 高、蓝色背景、白色标题',
      carouselSlideCheck('main.c7n-iframe-content#components-carousel-demo-autoplay'));
    if (!componentStyles) throw new Error('未能从组件页取得样式顺序基准');
    await expect('独立页加载全部普通示例样式，且顺序与组件页一致',
      `JSON.stringify(${carouselStyles}) === ${quote(componentStyles)}`);
  });

  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: skipBasicDemo });

  await step('Breadcrumb 普通预览和显式 iframe 的 Markdown 样式互相隔离', async () => {
    for (const [route, own, excluded] of [
      ['/components/breadcrumb/', '.menu-dropdown', '.demo-nav'],
      ['/iframe/overlay/components/breadcrumb/', '.menu-dropdown', '.demo-nav'],
      ['/iframe/router/components/breadcrumb/', '.demo-nav', '.menu-dropdown'],
    ]) {
      await navigate(route);
      await expect('只渲染当前文档应有的样式', `(() => {
        const styles = [...document.querySelectorAll('[data-demo-component="/components/breadcrumb"] > style')];
        return styles.some((style) => style.textContent.includes(${quote(own)}))
          && !styles.some((style) => style.textContent.includes(${quote(excluded)}));
      })()`);
    }
  });

  await step('独立 Upload 示例的文件列表定位在上传按钮下方', async () => {
    const anchor = query('main.c7n-iframe-content .c7n-upload-select');
    await navigate('/iframe/viewMode/components/upload/');
    const point = await expect('上传按钮位置', `(() => {
      const rect = (${anchor})?.getBoundingClientRect();
      return rect?.width && { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    })()`);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
    await expect('文件列表可见且与上传按钮左对齐', `(() => {
      const popup = ${query('.c7n-upload-popup')};
      if (!${visible('popup')} || !popup.textContent.includes('document.pdf')) return false;
      const rect = popup.getBoundingClientRect();
      const trigger = (${anchor}).getBoundingClientRect();
      return getComputedStyle(popup).position === 'absolute'
        && Math.abs(rect.left - trigger.left) < 2 && Math.abs(rect.top - trigger.bottom) < 10;
    })()`);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
    await expect('移开鼠标后上传浮层关闭', `!${visible(query('.c7n-upload-popup'))}`);
  });

  await step('独立 Avatar 示例的省略头像按悬停和点击展开', async () => {
    const masks = 'document.querySelectorAll("main.c7n-iframe-content .c7n-avatar-group-popover-mask")';
    const popup = query('.c7n-avatar-group-popover:not(.c7n-popover-hidden)');
    await navigate('/iframe/group/components/avatar/');
    for (const [index, action] of ['悬停', '点击'].entries()) {
      const anchor = `${masks}[${index}]`;
      const point = await expect(`${action}触发点`, `(() => {
        const rect = (${anchor})?.getBoundingClientRect();
        return rect?.width && { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      })()`);
      if (index === 0) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
      else {
        for (const type of ['mousePressed', 'mouseReleased']) {
          await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
        }
      }
      await expect(`${action}展开两个头像且浮层贴近触发点`, `(() => {
        const overlay = ${popup};
        if (!${visible('overlay')} || overlay.querySelectorAll('.c7n-avatar').length !== 2) return false;
        const rect = overlay.getBoundingClientRect();
        const trigger = (${anchor}).getBoundingClientRect();
        return getComputedStyle(overlay).position === 'absolute'
          && Math.abs(rect.left + rect.width / 2 - trigger.left - trigger.width / 2) < 2
          && Math.min(Math.abs(rect.bottom - trigger.top), Math.abs(rect.top - trigger.bottom)) < 10;
      })()`);
      if (index === 0) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
      else {
        for (const type of ['mousePressed', 'mouseReleased']) {
          await send('Input.dispatchMouseEvent', { type, x: 1, y: 1, button: 'left', clickCount: 1 });
        }
      }
      await expect(`${action}浮层关闭`, `!${visible(popup)}`);
    }
  });

  await step('Icon 图标目录没有列表圆点', async () => {
    await navigate('/components/icon-cn/');
    await expect('图标项列表样式为 none', `(() => {
      const items = [...document.querySelectorAll('.c7n-doc-icon-list > li')];
      return items.length > 0 && items.every((item) => getComputedStyle(item).listStyleType === 'none');
    })()`);
  });

  await step('Affix 随窗口滚动固定并复位', async () => {
    const button = matching(`${preview('components-affix-demo-basic')} button`, 'Affix top');
    await navigate('/components/affix-cn/');
    await show('Affix top 按钮', button);
    await evaluate('window.scrollTo(0, document.documentElement.scrollHeight)');
    await expect('Affix top 固定在离视口顶部 10px 处', `(() => {
      const fixed = (${button})?.closest('.c7n-affix');
      return scrollY > 0 && fixed && getComputedStyle(fixed).position === 'fixed'
        && Math.abs(fixed.getBoundingClientRect().top - 10) < 1;
    })()`);
    await evaluate('window.scrollTo(0, 0)');
    await expect('Affix top 回到文档流', `scrollY === 0 && !(${button})?.closest('.c7n-affix')`);
  });

  await step('BackTop 随窗口滚动出现并返回页顶', async () => {
    const id = 'components-back-top-demo-basic';
    const backTop = query(`${preview(id)} .c7n-back-top`);
    await navigate('/components/back-top-cn/');
    await reveal(id);
    await expect('BackTop 示例已加载', `(${query(`${preview(id)} strong`)})?.textContent.includes('gray')`);
    await evaluate('window.scrollTo(0, document.documentElement.scrollHeight)');
    await click('点击 BackTop', backTop);
    await expect('窗口回到顶部且按钮隐藏', `scrollY === 0 && !${visible(backTop)}`);
  });

  await step('Anchor 示例点击后滚动到 API 章节', async () => {
    const id = 'components-anchor-demo-basic';
    await navigate('/components/anchor-cn/');
    await reveal(id);
    await click('点击 Anchor 的 API 项', matching(`${preview(id)} .c7n-anchor-link-title`, 'API'));
    await expect('API 章节进入视口', `(() => {
      const heading = document.getElementById('API')?.closest('h2');
      if (!heading) return false;
      const { top, bottom } = heading.getBoundingClientRect();
      return scrollY > 0 && bottom > 0 && top < innerHeight;
    })()`);
  });

  await step('基础 Table 渲染表头与 John Brown 数据行', async () => {
    const id = 'components-table-demo-basic';
    await navigate('/components/table/');
    await reveal(id);
    await show('Table Name 表头', matching(`${preview(id)} .c7n-table th`, 'Name'));
    await show('Table John Brown 数据', matching(`${preview(id)} .c7n-table tbody td a`, 'John Brown'));
  });

  await step('Pro Table / Mock 分页，首屏 Deborah，下一页 Laura', async () => {
    const id = 'components-pro-table-demo-basic';
    const scope = preview(id);
    await navigate('/components-pro/table/');
    await reveal(id);
    // These email values are in different pages of the browser MockJS fixture.
    const first = matching(`${scope} .c7n-pro-table tbody td`, 'Deborah');
    await show('Mock 第一页数据', first);
    await click('Pro Table 下一页', query(`${scope} .c7n-pro-pagination-pager-next`));
    await expect('Mock 第二页数据替换第一页', `${visible(matching(`${scope} .c7n-pro-table tbody td`, 'Laura'))} && !(${first})`);
  });

  await step('PerformanceTable basic 渲染表头、Mock 数据与导入的 Less 样式', async () => {
    const id = 'components-pro-performance-table-demo-basic';
    const verifyTable = async (scope) => {
      const table = `${scope} .c7n-performance-table`;
      const bodyCell = matching(`${table} .c7n-performance-table-body-row-wrapper [role="gridcell"]`, 'Florencio');
      await show('PerformanceTable Id 表头', matching(`${table} [role="columnheader"]`, 'Id'));
      await show('PerformanceTable Mock 首行姓名', bodyCell);
      await expect('Less 设置实际数据单元格为绝对定位', `(() => {
        const cell = ${bodyCell};
        return Boolean(cell && getComputedStyle(cell).position === 'absolute');
      })()`);
    };
    await navigate('/iframe/basic/components-pro/performance-table/');
    await verifyTable(`main.c7n-iframe-content#${id}`);
    await navigate('/components-pro/performance-table/');
    await reveal(id);
    await verifyTable(preview(id));
  });

  await step('DataSet 渲染 name1，点击 toData 后输出转换结果', async () => {
    const id = 'components-pro-data-set-demo-basic';
    const result = `document.querySelectorAll(${quote(`${preview(id)} .CodeMirror`)})[1]?.CodeMirror?.getValue()`;
    await navigate('/components-pro/data-set-cn/');
    await reveal(id);
    await show('DataSet 表格记录', matching(`${preview(id)} .c7n-pro-table tbody td`, 'name1'));
    await expect('结果编辑器初始为空', `(${result}) === ''`);
    await click('执行 DataSet toData', matching(`${preview(id)} button`, 'toData'));
    await expect('转换结果首条记录为 name1', `(() => {
      try { return JSON.parse(${result})?.[0]?.name === 'name1'; } catch { return false; }
    })()`);
  });

  await step('Pro Modal across：组件页和独立页的外层弹窗都有 Pro Table 样式', async () => {
    const title = matching('.c7n-pro-modal-title', 'Across Iframe');
    const cell = query('.c7n-pro-modal .c7n-pro-table-cell-inner');
    const verifyModal = async (inner) => {
      await click('子 iframe Open 按钮', matching('main.c7n-iframe-content button', 'Open', inner));
      await show('外层文档中的弹窗标题', title);
      await expect('子 iframe 没有弹窗标题', `!(${matching('.c7n-pro-modal-title', 'Across Iframe', inner)})`);
      await expect('父文档的 Pro Table 单元格应用了组件样式', `(() => {
        const cell = ${cell};
        return cell && getComputedStyle(cell).position === 'relative' && getComputedStyle(cell).display === 'block';
      })()`);
    };

    const id = 'components-pro-modal-demo-across-iframe';
    await navigate(`/components-pro/modal-cn/#${id}`);
    await reveal(id);
    await verifyModal(frame(`${preview(id)} iframe.c7n-demo-frame`));
    const route = '/iframe/across-iframe/components-pro/modal/';
    const inner = frame('main.c7n-iframe-outer iframe.c7n-demo-frame');
    await navigate(route);
    await expect('内层 iframe URL 和 across 标记', `(() => {
      const href = ${inner}?.URL;
      if (!href) return false;
      const child = new URL(href);
      return ${locationIs(route, 'child.origin + child.pathname')} && child.searchParams.get('inner') === '1';
    })()`);
    await verifyModal(inner);
  });

  await step('Pro CodeArea 跨 iframe 示例加载显式导入的主题', async () => {
    const id = 'components-pro-code-area-demo-theme';
    const inner = frame(`${preview(id)} iframe.c7n-demo-frame`);
    await navigate('/components-pro/code-area-cn/');
    await reveal(id);
    await click('切换 Eclipse 主题', query('main.c7n-iframe-content label.c7n-pro-switch-wrapper', inner));
    await show('iframe 编辑器切换到 Eclipse 主题', query('.CodeMirror.cm-s-eclipse', inner));
    await expect('外层文档也加载了显式主题样式', `[...document.styleSheets].some((sheet) => {
      if (sheet.href && new URL(sheet.href).origin !== location.origin) return false;
      return [...sheet.cssRules].some((rule) => rule.selectorText?.includes('.cm-s-eclipse'));
    })`);
  });

  await step('普通 Alert iframe：渲染公告并关闭其中一条', async () => {
    const id = 'components-alert-demo-banner';
    const route = '/iframe/banner/components/alert/';
    const inner = frame(`${preview(id)} iframe.c7n-demo-frame`);
    const alert = `main.c7n-iframe-content#${id} .c7n-alert`;
    await navigate('/components/alert/');
    await reveal(id);
    await expect('普通 iframe 加载静态路由', locationIs(route, `${inner}?.URL?.split('?')[0]`));
    const warning = matching(`${alert} .c7n-alert-message`, 'Warning text', inner);
    await show('iframe 公告实际渲染', warning);
    await click('关闭可关闭公告', query(`${alert} .c7n-alert-close-icon`, inner));
    await expect('可关闭公告消失、其他公告仍显示', `${visible(warning)} && !(${query(`${alert} .c7n-alert-close-icon`, inner)})`);
  });

  console.log(`真实浏览器检查 ${total - errors.length}/${total}。`);
  if (errors.length) throw new Error(`浏览器验收发现 ${errors.length} 项问题\n${errors.join('\n')}`);
}

async function main() {
  if (!process.argv.includes('--serve') && !(await resolveFile(base))) {
    throw new Error(`缺少 ${output} 的首页。先完成 npm --prefix site-new run build。`);
  }
  const port = Number(process.env.STATIC_PORT || (process.argv.includes('--serve') ? 4173 : 0));
  await new Promise((resolve, reject) => { server.once('error', reject).listen(port, '127.0.0.1', resolve); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  console.log(`无 fallback 静态服务 ${origin}${base}`);
  if (process.argv.includes('--serve')) return;
  try {
    await check(origin);
    await checkBrowser(origin);
  } finally {
    server.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
