// Start preview.cjs --react16 on 4291 and preview.cjs on 4292 (PREVIEW_PORT).
// Set NODE_PATH as in preview-b6.cjs, then: node tests-react19/preview-b1a.cjs [url16] [url19]
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

async function verify(browser, url, major) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(`${url}/#/components/avatar`);
    const version = await page.getByText(new RegExp(`^React 运行版本：${major}\\.`)).innerText();
    const group = page.locator('.c7n-avatar-group');
    assert.deepEqual(await group.locator(':scope > .c7n-avatar').allInnerTexts(), ['A', 'B']);
    await group.getByText('+1', { exact: true }).click();
    await page.locator('.c7n-avatar-group-popover').getByText('C', { exact: true }).waitFor();

    await page.getByRole('link', { name: 'Typography 文本省略' }).click();
    const paragraph = page.locator('.resize-paragraph');
    const expand = paragraph.getByText('展开', { exact: true });
    const sample = () => paragraph.evaluate(el => ({
      width: el.getBoundingClientRect().width, text: el.innerText,
    }));
    const wide = await sample();
    assert(wide.text.endsWith('此行的终点。'));
    assert.equal(await expand.isVisible(), false);
    await page.getByRole('button', { name: '收窄' }).click();
    await expand.waitFor();
    const narrow = await sample();
    assert(narrow.width < wide.width && narrow.text.length < wide.text.length);
    assert(!narrow.text.includes('此行的终点。'));
    await page.getByRole('button', { name: '放宽' }).click();
    await expand.waitFor({ state: 'hidden' });
    const restored = await sample();
    assert.deepEqual(restored, wide);
    assert.deepEqual(errors, []);
    console.log(version, JSON.stringify({ wide, narrow, restored }));
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    console.log(`Edge ${browser.version()}`);
    await verify(browser, process.argv[2] || 'http://localhost:4291', 16);
    await verify(browser, process.argv[3] || 'http://localhost:4292', 19);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
