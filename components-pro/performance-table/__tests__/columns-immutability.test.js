import React, { createRef } from 'react';
import { render, screen } from '../../../tests/helpers/test-utils';
import PerformanceTable from '../Table';

describe('PerformanceTable column updates', () => {
  it.each([0, 1])('retains columns and inserts one selection column at %s without changing props', columnIndex => {
    const columns = Object.freeze([
      { key: 'name', dataKey: 'name', title: 'Name', width: 100 },
      { key: 'age', dataKey: 'age', title: 'Age', width: 100 },
    ]);
    const ref = createRef();
    const data = [];
    const view = (currentColumns, rowSelection) => <PerformanceTable ref={ref} columns={currentColumns} data={data} rowSelection={rowSelection} queryBar={false} width={500} height={300} virtualized={false} />;
    const { rerender, unmount } = render(view([], { columnIndex }));
    try {
      rerender(view(columns, { columnIndex }));
      const expected = ['name', 'age'];
      expected.splice(columnIndex, 0, 'rowSelection');
      expect(ref.current.tableStore.originalColumns.map(column => column.key)).toEqual(['rowSelection', 'name', 'age']);
      expect(ref.current.state.shouldFixedColumn).toBe(true);
      expect(screen.getByText('Name')).toBeVisible();
      expect(screen.getByText('Age')).toBeVisible();
      rerender(view(columns, { columnIndex, fixed: false }));
      expect(ref.current.tableStore.originalColumns.map(column => column.key)).toEqual(expected);
      expect(columns.map(column => column.key)).toEqual(['name', 'age']);
      expect(ref.current.props.columns).toBe(columns);
    } finally {
      unmount();
    }
  });
});
