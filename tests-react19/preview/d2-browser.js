import React from 'react';
import { hydrateRoot } from 'react-dom/client';
import RichText from 'choerodon-ui/pro/lib/rich-text';
import tree from './d2-tree.cjs';

const status = document.querySelector('#result');
function check(ok, message) {
  if (!ok) throw new Error(message);
}
const fail = window.d2Fail;

function until(predicate, message) {
  const end = performance.now() + 10000;
  async function poll() {
    if (!predicate()) {
      check(performance.now() < end, message);
      await new Promise(resolve => { setTimeout(resolve, 25); });
      await poll();
    }
  }
  return poll();
}

async function run() {
  const selectors = ['#delta .ql-editor', '#delta strong', '#delta img', '#html .ql-editor', '#html em', '#html img'];
  const nodes = selectors.map(selector => document.querySelector(selector));
  check(nodes.every(Boolean), 'SSR 正文节点缺失');
  check(nodes[1].textContent === 'Delta SSR 正文' && nodes[0].textContent.includes('第二行') && nodes[4].textContent === 'HTML 只读正文', 'SSR 正文不匹配');
  function verify() {
    check(nodes.every((node, i) => node === document.querySelector(selectors[i])), 'SSR 节点被替换');
    check(!document.querySelector('#html script, #html [onclick]') && !nodes[3].textContent.includes('d2Filtered'), 'HTML 未过滤');
    check(!document.querySelector('.ql-toolbar, [contenteditable=true]'), '出现可编辑区域');
    const wrapperId = require.resolveWeak('react-quill-new');
    check(wrapperId != null, '未解析到产物的编辑器包装器');
    check(!require.cache[wrapperId], '编辑器包装器已执行');
    check([nodes[0], nodes[3]].every(n => getComputedStyle(n).whiteSpace === 'pre-wrap'), '未应用 Quill CSS');
  }
  verify();
  let committed = false;
  function App() {
    React.useEffect(() => { committed = true; }, []);
    return tree(React, RichText);
  }
  hydrateRoot(document.querySelector('#root'), React.createElement(App), {
    onRecoverableError: fail, onCaughtError: fail, onUncaughtError: fail,
  });
  await until(() => committed, 'hydrateRoot 未提交');
  verify();
  async function verifyPreview(image) {
    image.click();
    await until(() => document.querySelector('.yarl__root .yarl__button[aria-label="Close"]'), '未打开图片预览');
    document.querySelector('.yarl__button[aria-label="Close"]').click();
    await until(() => !document.querySelector('.yarl__root') && document.activeElement === image, '预览未关闭或焦点未恢复');
    verify();
  }
  await verifyPreview(nodes[2]);
  await verifyPreview(nodes[5]);
  if (status.dataset.result !== 'fail') {
    status.dataset.result = 'pass';
    status.textContent = 'PASS: SSR 正文已接管，两个图片预览均已打开并关闭';
  }
}
run().catch(fail);
