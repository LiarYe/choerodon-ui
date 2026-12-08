const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const { generateIndex } = require('./parse-docs');
const { resolveLink } = require('../src/adapters/api-links');

async function main() {
  const base = process.env.SITE_BASE || '/choerodon-ui/';
  const { documents, links } = await generateIndex(base);
  const pages = new Map(documents.map((doc) => [doc.route, doc]));
  assert.equal(pages.size, documents.length, 'Routes must be unique');
  for (const [locale, suffix] of [['zh-CN', '-cn'], ['en-US', '']]) {
    const table = pages.get(`/components-pro/table${suffix}/`);
    const dataSet = pages.get(`/components-pro/data-set${suffix}/`);
    assert.equal(table.locale, locale);
    assert.ok(table.html.includes(`href="${base}components-pro/data-set${suffix}/#Field-Props"`));
    assert.ok(dataSet.html.includes('id="Field-Props"'));
    assert.ok(dataSet.html.includes('id="field-props"'));
    for (const href of ['/components/configure#API', '/components-pro/data-set#Group-Values', '../data-set/index.zh-CN.md#Field-Props']) {
      const entry = resolveLink(href, table, pages, base);
      assert.ok(pages.get(entry.target).anchors.includes(entry.anchor), href);
    }
    for (const href of ['https://github.com/example', '//example.org/test', '../assets/icon.svg']) {
      assert.equal(resolveLink(href, table, pages, base), undefined);
    }
    assert.ok(pages.get(`/components/button${suffix}/`).demos.some(({ id }) => id === 'basic'));
    assert.equal(pages.get(`/docs/react/introduce${suffix}`).kind, 'article');
  }
  const missing = links.filter(({ status }) => status !== 'ok');
  // These two original design documents are absent from this checkout in both locales.
  for (const entry of missing) assert.match(entry.target, /^\/docs\/spec\/(stay|icon)(-cn)?$/, JSON.stringify(entry));
  if (process.argv.includes('--production')) {
    const output = path.resolve(__dirname, '../../_site-new');
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(output, 'doc-links.json'), 'utf8')), links);
    for (const route of ['/', '/index-cn', '/index-en', ...pages.keys()]) {
      const file = path.join(output, route, 'index.html');
      assert.ok(fs.existsSync(file), file);
      assert.ok(fs.readFileSync(file, 'utf8').includes(`src="${base}`), file);
    }
  }
  console.log(`${documents.length} documents, ${links.length} links, ${missing.length} references to absent original design documents`);
  console.log(`Pro Table → ${base}components-pro/data-set-cn/#Field-Props OK`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
