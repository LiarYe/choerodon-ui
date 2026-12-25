import React, { createRef } from 'react';
import { act, render } from '../../../tests/helpers/test-utils';
import Table from '../Table';
import DataSet from '../../data-set';

describe('TableStore group reaction lifecycle', () => {
  it('tracks grouped data on mount, replacement and updates, and stops after unmount', () => {
    const createDataSet = value => new DataSet({
      paging: false,
      fields: [{ name: 'category', type: 'string' }],
      data: [{ category: value }],
    });
    const first = createDataSet('first');
    const next = createDataSet('next');
    const groups = [{ name: 'category', type: 'row' }];
    const ref = createRef();
    const view = (dataSet, currentGroups) => <Table ref={ref} dataSet={dataSet} groups={currentGroups} columns={[]} queryBar="none" pagination={false} />;
    const { rerender, unmount } = render(view(first, groups));
    const store = ref.current.tableStore;
    const initGroups = jest.spyOn(store, 'initGroups');
    try {
      expect(store.groupedData.map(group => group.value)).toEqual(['first']);
      act(() => first.loadData([{ category: 'loaded' }]));
      expect(initGroups).toHaveBeenCalledTimes(1);
      expect(store.groupedData.map(group => group.value)).toEqual(['loaded']);
      rerender(view(next, groups));
      expect(store.groupedData.map(group => group.value)).toEqual(['next']);
      initGroups.mockClear();
      act(() => first.loadData([{ category: 'detached' }]));
      expect(initGroups).not.toHaveBeenCalled();
      act(() => next.loadData([{ category: 'active' }]));
      expect(initGroups).toHaveBeenCalledTimes(1);
      expect(store.groupedData.map(group => group.value)).toEqual(['active']);
      rerender(view(next, []));
      initGroups.mockClear();
      act(() => next.loadData([{ category: 'ungrouped' }]));
      expect(initGroups).not.toHaveBeenCalled();
      expect(store.groupedData).toHaveLength(0);
      rerender(view(next, groups));
      expect(store.groupedData.map(group => group.value)).toEqual(['ungrouped']);
      unmount();
      initGroups.mockClear();
      act(() => next.loadData([{ category: 'after unmount' }]));
      expect(initGroups).not.toHaveBeenCalled();
    } finally {
      unmount();
      initGroups.mockRestore();
    }
  });
});
