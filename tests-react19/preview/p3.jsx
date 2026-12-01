import React, { useEffect, useState } from 'react';
import RichText from 'choerodon-ui/pro/lib/rich-text';
import repeated from './p3-detail.svg';

function marker(label, color) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100"><rect width="160" height="100" fill="${color}"/><text x="80" y="58" text-anchor="middle" fill="white" font-size="24">${label}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
const first = marker('First', '#286554');
const last = marker('Last', '#7c3a52');

export const previewImages = [first, repeated, repeated, last].map(image => ({ insert: { image }, attributes: { width: '120' } }));

export default function P3Demo() {
  const [loading, setLoading] = useState(false);
  const [value, setValue] = useState();
  useEffect(() => {
    if (!loading) return undefined;
    const timer = setTimeout(() => setValue(previewImages), 300);
    return () => clearTimeout(timer);
  }, [loading]);
  return (
    <section>
      <h2>P3 富文本图片预览</h2>
      <p>点击第三张（与第二张同址），前后各切一张；到达首尾后不能循环。试用缩放，按 Esc 或关闭按钮，检查焦点是否回到点击的图片。</p>
      <h3>独立 Viewer</h3>
      <RichText.RichTextViewer deltaOps={previewImages} />
      <h3>RichText 嵌套预览（只应打开一层）</h3>
      <RichText mode="preview" value={previewImages} />
      <h3>挂载后异步填值</h3>
      <button type="button" disabled={loading} onClick={() => setLoading(true)}>加载图片</button>
      <RichText.RichTextViewer deltaOps={value} />
      <h3>可编辑 Editor</h3>
      <RichText toolbar="none" defaultValue={previewImages} />
    </section>
  );
}
