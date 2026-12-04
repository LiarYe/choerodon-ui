// node tests-react19/preview.cjs --c7f-calendar; see preview-b5.cjs for NODE_PATH.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    await page.goto(process.argv[2] || 'http://localhost:4191', { timeout: 180000 });
    await page.getByRole('heading', { name: /^React 19\./ }).waitFor();
    const day = (month, n) => page.locator(`td[title="${month} ${n}, 2024"]`);
    async function closed(id, value) {
      await page.waitForFunction(({ id, value }) => document.activeElement.id === id && !document.querySelector('td[title]') && document.querySelector(`#${id}-value`).textContent === value, { id, value });
    }
    await page.locator('#date').click();
    await day('January', 12).click();
    await closed('date', '2024-01-12');
    await page.locator('#date').press('ArrowDown');
    await page.waitForFunction(() => document.activeElement.closest('.rc-calendar'));
    await page.keyboard.press('Escape');
    await closed('date', '2024-01-12');
    await page.locator('#range').click();
    await day('January', 14).click();
    assert.equal(await page.locator('#range-value').textContent(), '');
    await day('February', 16).click();
    await closed('range', '2024-01-14/2024-02-16');
    const validate = page.getByRole('button', { name: 'Validate' });
    for (const expected of [['name'], { name: 'Ada' }]) {
      if (!Array.isArray(expected)) await page.locator('#name').fill('Ada');
      await validate.click();
      await page.waitForFunction(text => document.querySelector('#validation').textContent === text, JSON.stringify([true, true, true, expected]));
    }
    const headers = page.getByRole('columnheader');
    const cells = page.getByRole('gridcell');
    const widths = async i => Promise.all([headers.nth(i), cells.nth(i)].map(async loc => (await loc.boundingBox()).width));
    const wide = await widths(1);
    await page.getByText('Narrow', { exact: true }).click();
    await page.waitForFunction(w => Math.abs(document.querySelectorAll('[role=columnheader]')[1].getBoundingClientRect().width - w + 140) <= 1, wide[0]);
    const narrow = await widths(1);
    assert(narrow.every((w, i) => Math.abs(w - wide[i] + 140) <= 1));
    async function startDrag() {
      const grip = page.locator('[class$="column-resize-spanner"]').first();
      const box = await grip.boundingBox();
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 48, y, { steps: 8 });
    }
    await startDrag();
    await page.locator('[class*="-column-resizing"]').waitFor();
    await page.locator('#toggle').press('Enter');
    await headers.first().waitFor({ state: 'detached' });
    await page.mouse.up();
    assert.equal(await page.locator('#commits').textContent(), '0');
    await page.locator('#toggle').click();
    const before = await widths(0);
    await startDrag(); await page.mouse.up();
    const after = await widths(0);
    assert(after.every((w, i) => Math.abs(w - before[i] - 48) <= 1));
    assert.equal(await page.locator('#commits').textContent(), '1');
    assert.deepEqual(errors, []);
    console.log(`PASS calendar: date/range/focus, Form static/ref/validation passed; flex ${wide} -> ${narrow}; remounted header/body ${before} -> ${after}, commits 0 -> 1`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
