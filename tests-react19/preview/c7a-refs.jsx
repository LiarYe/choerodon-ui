import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import DataSet from '../../components-pro/data-set';
import Table from '../../components-pro/table';

const dataSet = new DataSet({
  paging: false,
  fields: [{ name: 'name', type: 'string' }],
  data: Array.from({ length: 200 }, (_, i) => ({ name: `记录 ${i}` })),
});
const probe = { external: null };
window.c7a = probe;
function externalRef(node) {
  if (!node) return undefined;
  probe.external = node;
  return () => { probe.external = null; };
}
const onCell = ({ record }) => record === dataSet.get(0) ? { ref: externalRef, 'data-probe': 'first' } : {};
const renderer = ({ value }) => value;
function Demo() {
  const [cache, setCache] = useState(false);
  const [mounted, setMounted] = useState(true);
  return <main><h1>C7a 虚拟单元格双 ref</h1>
    <label><input type="checkbox" checked={cache} onChange={e => setCache(e.target.checked)} />缓存渲染文本</label>
    <button type="button" onClick={() => setMounted(!mounted)}>{mounted ? '卸载' : '挂载'}</button>
    {mounted && <Table virtual rowHeight="auto" style={{ height: 240 }} dataSet={dataSet} clipboard={{ copy: cache }}>
      <Table.Column name="name" renderer={renderer} onCell={onCell} />
    </Table>}
  </main>;
}
createRoot(document.getElementById('root')).render(<Demo />);
