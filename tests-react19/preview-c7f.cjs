// From root: node tests-react19/preview.cjs --c7f
// In another terminal, set NODE_PATH to the playwright-core installation (see preview-b5.cjs), then:
// node tests-react19/preview-c7f.cjs http://localhost:4191
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

async function crop(page) {
  await page.getByText('ImageCrop', { exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.c7n-image-crop-media')?.naturalWidth === 320);
  await page.getByRole('button', { name: /导\s*出/ }).click();
  await page.waitForFunction(() => document.querySelector('#result').textContent);
  const { bytes, width, height, area, url } = JSON.parse(await page.locator('#result').innerText());
  assert(bytes > 0);
  assert.deepEqual([width, height, area.width, area.height], [160, 160, 160, 160]);
  const pixels = await page.evaluate(async src => {
    const img = new Image(); img.src = src; await img.decode();
    const canvas = document.createElement('canvas'); canvas.width = img.width; canvas.height = img.height;
    const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0);
    return [40, 120].map(x => [...ctx.getImageData(x, 80, 1, 1).data]);
  }, url);
  assert.deepEqual(pixels, [[255, 0, 0, 255], [0, 0, 255, 255]]);
  await page.waitForFunction(() => !document.querySelector('.c7n-image-crop-media'), null, { timeout: 2000 });
  console.log(`crop: ${bytes} bytes, ${width}x${height}`);
}

async function lateCallback(page) {
  const media = page.locator('.c7n-image-crop-media');
  // Let the cached fixture load and React paint before checking for an unwanted open.
  const settle = () => page.evaluate(async () => {
    await document.querySelector('#fixture').decode();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await page.getByRole('button', { name: '晚传 onOk' }).click();
  await settle();
  assert.equal(await media.count(), 0, 'no callback, no crop');
  await page.getByRole('button', { name: '更新回调 0' }).click();
  await page.waitForFunction(() => document.querySelector('.c7n-image-crop-media')?.naturalWidth === 320);
  // Rerender the parent without dismissing the modal.
  await page.getByText('更新回调 1', { exact: true }).press('Enter');
  await page.getByRole('button', { name: /导\s*出/ }).click();
  await page.waitForFunction(() => document.querySelector('#result').textContent);
  const { revision, bytes } = JSON.parse(await page.locator('#result').innerText());
  assert.equal(revision, 2, 'export uses the replacement callback');
  assert(bytes > 0);
  await media.waitFor({ state: 'detached' });
  await page.getByRole('button', { name: '更新回调 2' }).click();
  await settle();
  assert.equal(await media.count(), 0, 'new callback identity must not reopen a closed crop');
}

async function avatar(page) {
  const src = await page.locator('#fixture').getAttribute('src');
  const buffer = Buffer.from(src.split(',')[1], 'base64');
  await page.getByText('AvatarUpload').click();
  await page.locator('input[type=file]').setInputFiles({ name: 'fixture.png', mimeType: 'image/png', buffer });
  await page.waitForFunction(() => document.querySelector('.avatar-modal img')?.naturalWidth === 320);
  assert.deepEqual(await page.locator('.c7n-avatar-crop-edit-preview-item i').evaluateAll(nodes => nodes.map(n => [n.offsetWidth, n.offsetHeight])), [[80,80],[48,48],[34,34]]);
  // The uploaded area is the region the avatar previews show: every preview paints the source
  // image scaled down and shifted so that the selected square fills the preview box.
  const selection = await page.evaluate(() => {
    const preview = document.querySelector('.c7n-avatar-crop-edit-preview-item i');
    const style = getComputedStyle(preview);
    const [bgWidth, bgHeight] = style.backgroundSize.split(' ').map(parseFloat);
    const [posX, posY] = style.backgroundPosition.split(' ').map(parseFloat);
    const media = document.querySelector('.reactEasyCrop_Image');
    const cropArea = document.querySelector('.reactEasyCrop_CropArea');
    const mediaRect = media.getBoundingClientRect();
    const cropRect = cropArea.getBoundingClientRect();
    // source pixels per drawn pixel
    const scaleX = bgWidth / media.naturalWidth;
    const scaleY = bgHeight / media.naturalHeight;
    return {
      // origin of the selected square inside the source image, in source pixels
      startX: Math.round(-posX / scaleX),
      startY: Math.round(-posY / scaleY),
      // side of the selected square, in source pixels
      endX: Math.round(preview.offsetWidth / scaleX),
      endY: Math.round(preview.offsetHeight / scaleY),
      // the same origin read from the crop box drawn on top of the image
      cropBoxX: Math.round((cropRect.left - mediaRect.left) * (media.naturalWidth / mediaRect.width)),
      cropBoxY: Math.round((cropRect.top - mediaRect.top) * (media.naturalHeight / mediaRect.height)),
    };
  });
  assert.equal(selection.startX, selection.cropBoxX);
  assert.equal(selection.startY, selection.cropBoxY);
  await page.getByRole('button', { name: '提交头像' }).click();
  const data = JSON.parse(await page.locator('#result').innerText());
  assert.deepEqual(data, {
    file: 'fixture.png',
    bytes: buffer.length,
    rotate: 0,
    startX: selection.startX,
    startY: selection.startY,
    endX: selection.endX,
    endY: selection.endY,
  });
}

async function hold(page, touch) {
  const cdp = await page.context().newCDPSession(page);
  const events = async () => JSON.parse(await page.locator('#events').innerText());
  const until = n => page.waitForFunction(length => JSON.parse(document.querySelector('#events').textContent).length >= length, n);
  // Observe longer than the repeat interval after release/unmount.
  const quiet = () => new Promise(resolve => setTimeout(resolve, 700));
  async function press() {
    const box = await page.getByLabel('Increase Value').boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    if (touch) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    else { await page.mouse.move(x, y); await page.mouse.down(); }
  }
  const release = () => touch ? cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) : page.mouse.up();
  const toggle = () => page.locator('#toggle').press('Enter'); // preserve the active pointer
  await press(); await until((await events()).length + 2); await release(); await quiet();
  assert.deepEqual(await events(), [1, 2, 3], 'hold/release');
  await press(); await until(5); await toggle();
  assert.equal(await page.getByLabel('Increase Value').count(), 0);
  await quiet(); await release();
  assert.deepEqual(await events(), [1,2,3,4,5], 'unmount during hold');
  await toggle(); await press(); await until((await events()).length + 2); await release(); await quiet();
  assert.deepEqual(await events(), [1,2,3,4,5,1,2,3], 'remount');
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  console.log(`Edge ${browser.version()}`);
  try {
    for (const [name, test] of [['crop', crop], ['late callback', lateCallback], ['avatar', avatar], ['mouse', p => hold(p, false)], ['touch', p => hold(p, true)]]) {
      const page = await browser.newPage({ hasTouch: name === 'touch', viewport: { width: 1280, height: 900 } });
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      try {
        await page.goto(process.argv[2] || 'http://localhost:4191', { timeout: 180000 });
        await page.getByRole('heading', { name: /React 19\..*StrictMode/ }).waitFor();
        page.setDefaultTimeout(5000);
        await test(page); assert.deepEqual(errors, []); console.log(`PASS ${name}`);
      } catch (err) { console.error(name, err.message, errors); process.exitCode = 1; }
      finally { await page.close(); }
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
