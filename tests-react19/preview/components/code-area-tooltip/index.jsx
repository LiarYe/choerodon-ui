import React, { useState } from 'react';
import CodeArea from '../../../../components-pro/code-area';
import { hide, show } from '../../../../components-pro/tooltip/singleton';

export const title = 'CodeArea：帮助提示与快速显隐';

export default function CodeAreaTooltipDemo() {
  const [value, setValue] = useState('');
  return (
    <section>
      <h2>{title}</h2>
      <p>悬停帮助图标查看提示，编辑后移出焦点查看提交值。</p>
      <CodeArea label="代码" labelLayout="float" showHelp="label" help="按 Tab 缩进" onChange={setValue} />
      <pre>已提交：{value}</pre>
      <button type="button" onClick={e => { show(e.currentTarget, { title: '此提示不应出现' }); hide(); }}>显示后立即隐藏</button>
      <button type="button" onMouseLeave={() => hide()} onClick={e => { show(e.currentTarget, { title: '第一条' }); show(e.currentTarget, { title: '最后一条' }); }}>连续显示两条提示</button>
    </section>
  );
}
