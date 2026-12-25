import React, { createRef, useContext } from 'react';
import { act, render, renderHook, screen } from '../../../tests/helpers/test-utils';
import PerformanceTable from '../Table';
import ConfigContext from '../../../components/config-provider/ConfigContext';

describe('PerformanceTable selection and customization', () => {
  it('retains the selection column after asynchronous customization loads', async () => {
    let resolveLoad;
    const load = jest.fn(() => new Promise(resolve => { resolveLoad = resolve; }));
    const { result: { current: context } } = renderHook(() => useContext(ConfigContext));
    const value = { ...context, getConfig: key => key === 'tableCustomizedLoad' ? load : context.getConfig(key) };
    const columns = Object.freeze([{ key: 'name', dataIndex: 'name', title: 'Name', width: 100 }]);
    const ref = createRef();
    const { unmount } = render(
      <ConfigContext.Provider value={value}>
        <PerformanceTable ref={ref} columns={columns} data={[{ key: '1', name: 'First' }]} rowSelection={{}} customizedCode="selection" customizable queryBar={false} width={500} height={300} virtualized={false} />
      </ConfigContext.Provider>,
    );
    try {
      const instance = ref.current;
      expect(instance.tableStore.originalColumns.map(column => column.key)).toEqual(['rowSelection', 'name']);
      expect(instance.tableStore.originalColumns.find(column => column.key === 'name').width).toBe(100);
      expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(0);
      expect(screen.getByText('First')).toBeVisible();
      await act(async () => {
        resolveLoad({ columns: { name: { width: 140 } } });
        await Promise.resolve();
      });
      expect(instance.tableStore.originalColumns.map(column => column.key)).toEqual(['rowSelection', 'name']);
      expect(instance.tableStore.originalColumns.find(column => column.key === 'name').width).toBe(140);
      expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(0);
      expect(screen.getByText('First')).toBeVisible();
      expect(columns.map(column => column.key)).toEqual(['name']);
    } finally {
      unmount();
    }
  });

  it('removes selection columns and checkboxes with stable caller columns', () => {
    const columns = Object.freeze([{ key: 'name', dataIndex: 'name', title: 'Name', width: 100 }]);
    const ref = createRef();
    const data = [{ key: '1', name: 'First' }];
    const view = rowSelection => <PerformanceTable ref={ref} columns={columns} data={data} rowSelection={rowSelection} queryBar={false} width={500} height={300} virtualized={false} />;
    const { rerender, unmount } = render(view({}));
    try {
      expect(ref.current.tableStore.originalColumns.map(column => column.key)).toEqual(['rowSelection', 'name']);
      expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(0);
      expect(screen.getByText('First')).toBeVisible();
      rerender(view(undefined));
      expect(ref.current.tableStore.originalColumns.map(column => column.key)).toEqual(['name']);
      expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
      expect(screen.getByText('First')).toBeVisible();
      expect(columns.map(column => column.key)).toEqual(['name']);
    } finally {
      unmount();
    }
  });
});
