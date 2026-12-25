import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import Table from '..';

describe('Table sorting immutability', () => {
  it.each(['children', 'nodes'])('sorts every %s level without mutating input', childrenColumnName => {
    const grandchildren = Object.freeze([{ key: 'g2', value: 2 }, { key: 'g1', value: 1 }]);
    const children = Object.freeze([
      Object.freeze({ key: 'c2', value: 2, [childrenColumnName]: grandchildren }),
      { key: 'c1', value: 1 },
    ]);
    const dataSource = Object.freeze([
      Object.freeze({ key: 'r2', value: 2, [childrenColumnName]: children }),
      { key: 'r1', value: 1 },
    ]);
    const column = { title: 'Value', dataIndex: 'value', sorter: (a, b) => a.value - b.value };
    const view = sortOrder => (
      <Table dataSource={dataSource} childrenColumnName={childrenColumnName}
        columns={[{ ...column, sortOrder }]} pagination={false} defaultExpandAllRows />
    );
    const { container, rerender } = render(view(null));
    ['ascend', 'descend', null].forEach(sortOrder => {
      rerender(view(sortOrder));
      const rowKeys = Array.from(container.querySelectorAll('tr[data-row-key]'), row => row.dataset.rowKey);
      expect(rowKeys).toEqual(sortOrder === 'ascend'
        ? ['r1', 'r2', 'c1', 'c2', 'g1', 'g2']
        : ['r2', 'c2', 'g2', 'g1', 'c1', 'r1']);
      expect(dataSource.map(item => item.value)).toEqual([2, 1]);
      expect(children.map(item => item.value)).toEqual([2, 1]);
      expect(grandchildren.map(item => item.value)).toEqual([2, 1]);
      expect(dataSource[0][childrenColumnName]).toBe(children);
      expect(children[0][childrenColumnName]).toBe(grandchildren);
    });
  });
});
