/* eslint-disable no-await-in-loop -- each interaction depends on the current slide and focus */
// Start the React 19 preview first. For the Edge driver NODE_PATH see preview-b5.cjs.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(new URL('/#/p3', process.argv[2] || 'http://localhost:4191').href, { timeout: 120000 });
    await page.getByText(/React 运行版本：19\./).waitFor();
    const editors = page.locator('section .ql-editor');
    const dialog = page.getByRole('dialog');
    const button = name => dialog.getByRole('button', { name, exact: true });
    const slide = index => dialog.locator(`.yarl__slide_current[aria-label="${index} of 4"] img`);
    for (const scenario of [0, 1, 2]) {
      if (scenario === 2) {
        assert.equal(await editors.nth(2).locator('img').count(), 0);
        await page.getByRole('button', { name: '加载图片' }).click();
      }
      const images = editors.nth(scenario).locator('img');
      const trigger = images.nth(2);
      assert.equal(await trigger.getAttribute('src'), await images.nth(1).getAttribute('src'));
      await trigger.click();
      await slide(3).waitFor();
      assert.equal(await page.locator('[role="dialog"]').count(), 1);
      assert.equal(await slide(3).getAttribute('src'), await trigger.evaluate(el => el.src));
      if (scenario === 0) {
        const width = (await slide(3).boundingBox()).width;
        await button('Zoom in').click();
        await page.waitForFunction(w => document.querySelector('.yarl__slide_current img').getBoundingClientRect().width > w * 1.1, width);
        await button('Zoom out').click();
        await button('Next').click();
        await slide(4).waitFor();
        assert(await button('Next').isDisabled());
        for (const n of [3, 2, 1]) {
          await button('Previous').click();
          await slide(n).waitFor();
        }
        assert(await button('Previous').isDisabled());
        await page.keyboard.press('Escape');
      } else {
        await button('Close').click();
      }
      await dialog.waitFor({ state: 'detached' });
      assert(await trigger.evaluate(el => document.activeElement === el), `scenario ${scenario}: focus`);
    }
    assert.deepEqual(errors, []);
    process.stdout.write('PASS: standalone, nested and late-filled Viewer; one layer, finite navigation and trigger focus\n');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
