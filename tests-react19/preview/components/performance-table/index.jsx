import React, { useState } from 'react';
import PerformanceTable from '../../../../components-pro/performance-table';
import '../../../../components-pro/performance-table/style';
import '../../../../components/checkbox/style';

export const title = 'PerformanceTable 受控选择';
const data = [{ id: 'a', name: '第一行' }, { id: 'b', name: '第二行' }];
const columns = [{ key: 'name', dataIndex: 'name', title: '名称', width: 160 }];

export default function SelectionDemo() {
  const [selectedRowKeys, setKeys] = useState([]);
  return <section>
    <button type="button" onClick={() => setKeys(['b'])}>只选第二行</button>
    <button type="button" onClick={() => setKeys(['a', 'b'])}>外部全选</button>
    <button type="button" onClick={() => setKeys([])}>外部清空</button>
    <PerformanceTable rowKey="id" data={data} columns={columns} height={180}
      rowSelection={{ fixed: false, selectedRowKeys, onChange: setKeys }} />
    <output>选中键：{selectedRowKeys.join('、') || '无'}</output>
  </section>;
}
