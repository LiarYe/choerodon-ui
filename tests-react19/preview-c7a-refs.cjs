// Use the playwright-core NODE_PATH from preview-b5.cjs and preview.cjs --c7a-refs.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

async function check(browser, cache) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  try {
    await page.addInitScript(() => {
      // Observe native registrations without synthesizing intersection entries.
      const registrations = new Map();
      window.isMeasured = node => [...registrations.values()].some(targets => targets.has(node));
      window.IntersectionObserver = class extends IntersectionObserver {
        observe(node) {
          super.observe(node);
          if (!registrations.has(this)) registrations.set(this, new Set());
          registrations.get(this).add(node);
        }
        unobserve(node) { super.unobserve(node); registrations.get(this)?.delete(node); }
        disconnect() { super.disconnect(); registrations.delete(this); }
      };
    });
    await page.goto(process.argv[2] || 'http://localhost:4191', { timeout: 120000, waitUntil: 'domcontentloaded' });
    if (cache) await page.getByLabel('缓存渲染文本').check();
    const first = page.locator('td[data-probe="first"]');
    async function sameCell() {
      await first.waitFor();
      const td = await first.elementHandle();
      await page.waitForFunction(node => window.isMeasured(node), td);
      assert(await td.evaluate(node => window.c7a.external === node), `cache=${cache}: 外部 ref 与测量 td 不同`);
      return td;
    }
    async function released(td) {
      await page.waitForFunction(node => !node.isConnected && !window.isMeasured(node), td);
      assert(await page.evaluate(() => window.c7a.external === null), `cache=${cache}: 未清理外部 ref`);
    }
    const old = await sameCell();
    const body = page.locator('.c7n-pro-table-body');
    await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
    await released(old);
    assert(await body.evaluate(el => el.scrollTop > el.clientHeight));
    await body.evaluate(el => { el.scrollTop = 0; });
    const replacement = await sameCell();
    assert(await replacement.evaluate((node, previous) => node !== previous, old));
    await page.getByRole('button', { name: '卸载' }).click();
    await released(replacement);
    assert.deepEqual(errors, []);
    console.log(`PASS cache=${cache}: 滚出、滚回及卸载`);
  } finally { await page.close(); }
}
(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    for (const cache of [false, true]) {
      try { await check(browser, cache); } catch (error) { console.error(error); process.exitCode = 1; }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
