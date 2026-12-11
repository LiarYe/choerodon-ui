/* eslint-disable no-console -- This CLI reports successful verification results to stdout. */
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const { generateIndex } = require('./parse-docs');
const { resolveLink } = require('../src/adapters/api-links');

async function main() {
  const base = `${(process.env.SITE_BASE || '/choerodon-ui/').replace(/\/$/, '')}/`;
  const { documents, links, demos } = await generateIndex(base);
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
  const tableSize = demos['components/table/demo/size.md'];
  assert.match(tableSize.style, /#components-table-demo-size h4\s*\{\s*margin-bottom: 16px;/);
  assert.ok(Object.values(tableSize.content).every((html) => !html.includes('<style>')));
  assert.match(demos['components/grid/demo/gutter.md'].style, /\.gutter-box/);

  const missing = links.filter(({ status }) => status !== 'ok');
  assert.deepEqual(missing, [], 'Every internal document and demo link must resolve');
  for (const [locale, suffix] of [['zh-CN', '-cn'], ['en-US', '']]) {
    assert.ok(demos['components/slider/demo/input-number.md'].content[locale]
      .includes(`href="${base}components/input-number${suffix}/"`));
  }
  if (process.argv.includes('--production')) {
    const output = path.resolve(__dirname, '../../_site-new');
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(output, 'doc-links.json'), 'utf8')), links);
    for (const route of ['/', '/index-cn', '/index-en', ...pages.keys()]) {
      const file = path.join(output, route, 'index.html');
      assert.ok(fs.existsSync(file), file);
      assert.ok(fs.readFileSync(file, 'utf8').includes(`src="${base}`), file);
    }
  }
  console.log(`${documents.length} documents, ${links.length} links, ${missing.length} unresolved links`);
  console.log(`Pro Table → ${base}components-pro/data-set-cn/#Field-Props OK`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
