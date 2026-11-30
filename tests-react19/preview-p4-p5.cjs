/* eslint-disable no-await-in-loop -- each interaction depends on the preceding editor state */
// Start preview.cjs first; use the same Edge driver as preview-p3.cjs.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    for (const origin of process.argv.slice(2)) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(new URL('/#/p4-p5', origin).href, { timeout: 120000 });
      const first = page.getByLabel('主编辑器');
      const other = page.getByLabel('对照编辑器');
      const click = name => page.getByRole('button', { name, exact: true }).click();
      await first.locator('strong').waitFor();
      await first.click();
      await page.keyboard.press('Control+Home');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Home');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.insertText('改');
      await click('保存全文');
      const saved = JSON.parse(await page.getByLabel('已保存的操作').textContent());
      assert(saved.some(op => op.attributes?.bold && op.insert === '历史标题'));
      assert(saved.some(op => typeof op.insert === 'string' && op.insert.includes('正改文')));
      assert(saved.some(op => op.insert.image && op.attributes.width === '28'));
      await click('重载全文');
      await first.getByText('正改文').waitFor();
      assert.equal(await first.locator('img').count(), 1);
      assert.equal(await page.locator('section .ql-editor').last().locator('img').count(), 1);
      const transfer = (target, type) => target.evaluate((element, event) => {
        const data = new DataTransfer();
        data.items.add(new File(['pixel'], 'pixel.png', { type: 'image/png' }));
        element.dispatchEvent(event === 'paste'
          ? new ClipboardEvent(event, { clipboardData: data, bubbles: true, cancelable: true })
          : new DragEvent(event, { dataTransfer: data, bubbles: true, cancelable: true }));
      }, type);
      let count = 1;
      for (const event of ['paste', 'drop']) {
        await other.focus();
        await transfer(other, event);
        await first.focus();
        await transfer(first, event);
        await first.locator('img').nth(count++).waitFor({ state: 'attached' });
        assert.equal(await first.locator('img').count(), count);
        assert.equal(await other.locator('img').count(), 0);
      }
      await click('禁用编辑');
      assert.equal(await first.getAttribute('contenteditable'), 'false');
      await transfer(first, 'paste');
      await transfer(first, 'drop');
      await click('保存全文');
      assert.equal(JSON.parse(await page.getByLabel('已保存的操作').textContent()).filter(op => op.insert.image).length, count);
      await click('启用编辑');
      await click('外部赋值');
      assert.equal(await first.textContent(), '外部赋值');
      await click('清空');
      assert.equal(await first.textContent(), '');
      assert.equal(await other.textContent(), '独立文档');
      await click('外部赋值');
      const toolbars = page.locator('section .ql-toolbar');
      assert.equal(await toolbars.count(), 2);
      await first.focus();
      await page.keyboard.press('Control+a');
      await toolbars.first().locator('.ql-italic').click();
      assert.equal(await first.locator('em').textContent(), '外部赋值');
      assert.equal(await other.locator('em').count(), 0);
      await other.focus();
      await page.keyboard.press('Control+a');
      await toolbars.last().locator('.ql-bold').click();
      assert.equal(await other.locator('strong').textContent(), '独立文档');
      assert.equal(await first.locator('strong').count(), 0);
      assert.equal(await first.locator('em').textContent(), '外部赋值');
      assert.deepEqual(errors, []);
      process.stdout.write(`PASS: ${await page.getByText(/React 运行版本/).textContent()} 编辑、保存重载、Viewer、粘拖、禁用与双工具栏\n`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
