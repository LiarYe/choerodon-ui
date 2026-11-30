import React from 'react';
import EditorDemo from './p4-p5';
import { previewImages } from './p3';

const documentOps = [
  { insert: '图文记录', attributes: { bold: true } },
  { insert: '\n修改这段文字，再保存并核对下方的只读预览。\n' },
  ...previewImages,
];

export default function RichTextDemo() {
  return (
    <EditorDemo initialContent={documentOps} title="P3–P5 富文本综合示例">
      <p>在主编辑器点击第三张图（与第二张同址），试用缩放、首尾导航和 Esc 回焦。修改正文后点「保存全文」，在下方 Viewer 再打开同一张图；点「重载全文」核对格式、图片顺序和正文。</p>
    </EditorDemo>
  );
}
