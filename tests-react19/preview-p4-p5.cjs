/* eslint-disable no-await-in-loop -- each interaction depends on the preceding editor state */
// Start preview.cjs first; use the same Edge driver as preview-p3.cjs.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    const origins = process.argv.slice(2).filter(arg => arg !== '--api-only');
    assert(origins.length, 'Pass at least one preview URL');
    for (const target of origins) {
      const [, format, origin] = /^(es|lib)=(.+)$/.exec(target) || [null, null, target];
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(new URL('/#/p4-p5', origin).href, { timeout: 120000 });
      const runtime = page.getByText(/React 运行版本：19\./);
      await runtime.waitFor();
      assert.equal(await runtime.getAttribute('data-rich-text-entry'), format ? `pro/${format}/rich-text/index.js` : null, `Unexpected rich-text entry for ${target}`);
      console.log(`Verified rich-text entry: ${format || 'source'} (${origin})`);
      const first = page.getByLabel('主编辑器');
      const other = page.getByLabel('对照编辑器');
      const click = name => page.getByRole('button', { name, exact: true }).click();
      await first.locator('strong').waitFor();
      assert.equal(await first.getAttribute('data-placeholder'), '编辑历史文档');
      const hook = page.getByLabel('主工具栏');
      assert(await hook.getAttribute('id'));
      assert.equal(await hook.locator('.ql-italic').count(), 1);
      // The root preview loads Pro styles, which deliberately remove the container border.
      assert.equal(await hook.evaluate(el => getComputedStyle(el).borderBottomStyle), 'solid');
      if (format) assert.equal(await first.evaluate(el => getComputedStyle(el.closest('.ql-snow')).borderTopStyle), 'solid');
      await click('聚焦并读取编辑器');
      assert(await first.evaluate(el => el === document.activeElement));
      assert.equal(JSON.parse(await page.getByLabel('编辑器全文').textContent())[0].insert, '历史标题');
      assert.deepEqual(errors, []);
      console.log(`PASS ${origin}: synchronous instanceMarker, placeholder, toolbar hook, ref focus/getContents and Snow border`);
      if (process.argv.includes('--api-only')) { await page.close(); continue; }
      await first.click();
      await page.keyboard.press('Control+Home');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Home');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.insertText('改');
      await click('保存全文');
      const expectedOps = [
        { insert: '历史标题', attributes: { bold: true } },
        { insert: '\n正改文' },
        { insert: { image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jL7sAAAAASUVORK5CYII=' }, attributes: { width: '28' } },
        { insert: '\n' },
      ];
      const readOps = async label => JSON.parse(await page.getByLabel(label).textContent());
      const checkViewer = async () => {
        const viewer = page.getByLabel('全文 Viewer').locator('.ql-editor');
        assert.deepEqual(await viewer.evaluate(el => ({
          content: Array.from(el.childNodes, node => [node.nodeName, node.textContent]),
          image: Array.from(el.querySelectorAll('img'), node => [node.getAttribute('src'), node.getAttribute('width')]),
        })), {
          content: [['STRONG', '历史标题'], ['BR', ''], ['#text', '正改文'], ['IMG', ''], ['P', '']],
          image: [[expectedOps[2].insert.image, '28']],
        });
      };
      assert.deepEqual(await readOps('已保存的操作'), expectedOps);
      await checkViewer();
      await click('重载全文');
      assert.deepEqual(await readOps('已重载的操作'), expectedOps);
      await first.getByText('正改文').waitFor();
      await click('聚焦并读取编辑器');
      assert.deepEqual(await readOps('编辑器全文'), expectedOps);
      await checkViewer();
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
      await click('保存全文');
      assert.equal(await readOps('已保存的操作'), null);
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
      await click('载入两条同文记录');
      await click('保存全文');
      const initial = await readOps('已保存的操作');
      for (const event of ['paste', 'drop']) {
        await first.focus();
        await page.keyboard.insertText('旧编辑');
        await page.keyboard.press('Control+z');
        await click('保存全文');
        assert.deepEqual(await readOps('已保存的操作'), initial);
        const old = await first.elementHandle();
        // Hold the native read until after the current record has changed.
        await page.evaluate(() => {
          const nativeRead = FileReader.prototype.readAsDataURL;
          window.pendingReads = [];
          FileReader.prototype.readAsDataURL = function hold(file) {
            window.pendingReads.push(() => new Promise(resolve => {
              this.addEventListener('loadend', resolve, { once: true });
              nativeRead.call(this, file);
            }));
          };
          window.finishRead = async () => {
            FileReader.prototype.readAsDataURL = nativeRead;
            await Promise.all(window.pendingReads.map(run => run()));
            return window.pendingReads.length;
          };
        });
        await transfer(first, event);
        await click('切换记录');
        assert.equal(await old.evaluate(el => el.isConnected), false);
        assert.equal(await page.evaluate(() => window.finishRead()), 1);
        await first.focus();
        await page.keyboard.press('Control+Shift+z');
        await click('保存全文');
        assert.deepEqual(await readOps('已保存的操作'), initial);
        await first.focus();
        await page.keyboard.insertText('新编辑');
        await click('保存全文');
        assert.notDeepEqual(await readOps('已保存的操作'), initial);
        await first.focus();
        await page.keyboard.press('Control+z');
        await click('保存全文');
        assert.deepEqual(await readOps('已保存的操作'), initial);
        await click('切换记录');
        await click('保存全文');
        assert.deepEqual(await readOps('已保存的操作'), initial);
        await old.dispose();
      }
      assert.deepEqual(errors, []);
      process.stdout.write(`PASS: ${await page.getByText(/React 运行版本/).textContent()} 编辑、保存重载、Viewer、粘拖、禁用与双工具栏\n`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
