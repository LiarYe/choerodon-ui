import React, { createRef } from 'react';
import { act, render } from '../../../tests/helpers/test-utils';
import { runInAction } from 'mobx';
import Table from '../Table';
import Column from '../Column';
import DataSet from '../../data-set';

describe('TableStore grouping inputs', () => {
  it.each(['header', 'multi', 'hidden', 'mixed'])('S01 keeps %s Group, generated columns and DOM in sync across consecutive edits', mode => {
    const ds = new DataSet({ paging: false, data: [{ category: 'A', detail: 'leaf', region: 'east', kind: 'item', amount: 17 }] });
    const groups = [{ name: 'category', type: 'header', hidden: mode === 'hidden' }];
    if (mode === 'multi') groups.push({ name: 'detail', type: 'header' });
    if (mode === 'mixed') groups.push({ name: 'region', type: 'row' }, { name: 'kind', type: 'column' });
    const columns = [{ name: 'amount', header: 'Amount', width: 123, renderer: ({ value }) => `value:${value}` }];
    const ref = createRef();
    const { container, unmount } = render(<Table ref={ref} dataSet={ds} groups={groups} columns={columns} queryBar="none" pagination={false} />);
    const store = ref.current.tableStore;
    const dispose = store.groupReaction;
    try {
      ['A', 'B', 'C'].forEach(value => {
        act(() => ds.current.set('category', value));
        expect(store.groupedDataWithHeader.map(group => group.value)).toEqual([value]);
        expect(store.originalColumns.map(column => column.key)).toEqual([mode === 'hidden' ? `${value}-amount` : value]);
        expect(store.originalColumns[0].__group.value).toBe(value);
        if (mode !== 'hidden') expect((container.querySelector('thead')?.textContent || '')).toContain(value);
        if (mode === 'multi') expect((container.querySelector('thead')?.textContent || '')).toContain('leaf');
        expect((container.querySelector('tbody')?.textContent || '')).toContain('value:17');
        const leaf = mode === 'hidden' ? store.originalColumns[0] : mode === 'multi' ? store.originalColumns[0].children[0].children[0] : store.originalColumns[0].children[0];
        expect(leaf.width).toBe(123);
        expect(leaf.renderer).toBe(columns[0].renderer);
        expect(store.groupReaction).toBe(dispose);
      });
      if (mode === 'mixed') {
        act(() => ds.current.set('region', 'west'));
        act(() => ds.current.set('kind', 'changed'));
        expect(store.groupedData[0].value).toBe('west');
        expect(store.groupedData[0].subGroups[0].value).toBe('changed');
        expect((container.querySelector('tbody')?.textContent || '')).toContain('west');
        expect((container.querySelector('tbody')?.textContent || '')).toContain('changed');
        expect((container.querySelector('tbody')?.textContent || '')).toContain('value:17');
      }
    } finally { unmount(); }
  });

  it('S01 refreshes header membership, filtering and DataSet replacement with stable group and column props', () => {
    const ds = new DataSet({ paging: false });
    const groups = [{ name: 'category', type: 'header' }];
    const columns = [{ name: 'amount' }];
    const ref = createRef();
    const view = dataSet => <Table ref={ref} dataSet={dataSet} groups={groups} columns={columns} filter={record => record.get('visible') !== false} queryBar="none" pagination={false} />;
    const { container, rerender, unmount } = render(view(ds));
    const store = ref.current.tableStore;
    const check = values => {
      expect(store.groupedDataWithHeader.map(group => group.value)).toEqual(values);
      expect(store.originalColumns.map(column => column.key)).toEqual(values);
      values.forEach(value => expect((container.querySelector('thead')?.textContent || '')).toContain(value));
    };
    try {
      check([]);
      act(() => ds.loadData([{ category: 'A', amount: 11 }]));
      check(['A']);
      act(() => ds.create({ category: 'B', amount: 22 }));
      check(['A', 'B']);
      act(() => ds.get(0).set('visible', false));
      check(['B']);
      expect((container.querySelector('thead')?.textContent || '')).not.toContain('A');
      act(() => ds.remove(ds.find(record => record.get('category') === 'B')));
      check([]);
      const next = new DataSet({ paging: false, data: [{ category: 'next', amount: 33 }] });
      rerender(view(next));
      check(['next']);
      act(() => ds.loadData([{ category: 'detached', amount: 44 }]));
      check(['next']);
      act(() => next.current.set('category', 'active'));
      check(['active']);
      expect((container.querySelector('thead')?.textContent || '')).not.toContain('next');
      expect((container.querySelector('tbody')?.textContent || '')).toContain('33');
      expect(store.props.groups).toBe(groups);
      expect(store.props.columns).toBe(columns);
    } finally { unmount(); }
  });

  it.each(['header', 'row', 'none'])('S01 avoids column rebuilds for unrelated edits in %s tables', type => {
    const ds = new DataSet({ paging: false, data: [{ category: 'A', amount: 17 }] });
    const groups = type === 'none' ? [] : [{ name: 'category', type }];
    const ref = createRef();
    const { container, unmount } = render(<Table ref={ref} dataSet={ds} groups={groups} columns={[{ name: 'amount' }]} queryBar="none" pagination={false} />);
    const store = ref.current.tableStore;
    const initColumns = jest.spyOn(store, 'initColumns');
    const columns = store.originalColumns;
    try {
      act(() => ds.current.set('amount', 29));
      expect((container.querySelector('tbody')?.textContent || '')).toContain('29');
      if (type !== 'header') {
        act(() => ds.current.set('category', 'B'));
        if (type === 'row') expect(store.groupedData[0].value).toBe('B');
      }
      expect(initColumns).not.toHaveBeenCalled();
      expect(store.originalColumns).toBe(columns);
    } finally {
      initColumns.mockRestore();
      unmount();
    }
  });

  it.each(['row', 'header', 'column'])('F02 tracks consecutive %s edits without reinstalling the reaction', type => {
    const ds = new DataSet({ paging: false, fields: [{ name: 'category' }, { name: 'other' }], data: [{ category: 'A', other: 'one' }] });
    const ref = createRef();
    const { unmount } = render(<Table ref={ref} dataSet={ds} groups={[{ name: 'category', type }]} columns={[]} queryBar="none" pagination={false} />);
    const store = ref.current.tableStore;
    const grouped = () => type === 'header' ? store.groupedDataWithHeader : store.groupedData;
    const dispose = store.groupReaction;
    try {
      act(() => ds.current.set('category', 'B'));
      expect(grouped().map(group => group.value)).toEqual(['B']);
      act(() => ds.current.set('category', 'C'));
      expect(grouped().map(group => group.value)).toEqual(['C']);
      expect(store.groupReaction).toBe(dispose);
      const previous = store.groupedData;
      act(() => ds.current.set('other', 'two'));
      expect(store.groupedData).toBe(previous);
      act(() => runInAction(() => { grouped()[0].isExpanded = false; }));
      act(() => ds.create({ category: 'C' }));
      expect(grouped()[0].isExpanded).toBe(false);
      act(() => ds.remove(ds.get(1)));
      expect(grouped()[0].value).toBe('C');
      ds.current.reset();
      expect(grouped().map(group => group.value)).toEqual(['A']);
    } finally { unmount(); }
  });
  it('F02 tracks multiple levels, parentField and filtered membership', () => {
    const ds = new DataSet({ paging: false, data: [
      { category: 'A', parent: null, detail: 'one', visible: true },
      { category: 'B', parent: 'A', detail: 'two', visible: true },
    ] });
    const ref = createRef();
    const { unmount } = render(<Table ref={ref} dataSet={ds} groups={[{ name: 'category', type: 'row', parentField: 'parent' }, { name: 'detail', type: 'column' }]} filter={record => record.get('visible')} columns={[]} queryBar="none" pagination={false} />);
    const store = ref.current.tableStore;
    try {
      act(() => ds.get(0).set('detail', 'changed'));
      act(() => ds.get(0).set('detail', 'again'));
      expect(store.groupedData[0].subGroups[0].value).toBe('again');
      act(() => ds.get(1).set('parent', null));
      expect(store.groupedData.map(group => group.value)).toEqual(['A', 'B']);
      act(() => ds.get(1).set('parent', 'A'));
      expect(store.groupedData.map(group => group.value)).toEqual(['A']);
      act(() => ds.get(1).set('visible', false));
      expect(store.currentData).toHaveLength(1);
      expect(store.groupedDataWithHeader.map(group => group.value)).toEqual(['A']);
      act(() => ds.loadData([{ category: 'loaded', detail: 'leaf', visible: true }]));
      expect(store.groupedData[0].value).toBe('loaded');
    } finally { unmount(); }
  });

  it('H01 supports column replacement through props for all lock partitions', () => {
    const ref = createRef();
    const dataSet = new DataSet();
    const view = columns => <Table ref={ref} dataSet={dataSet} columns={columns} queryBar="none" pagination={false} />;
    const { rerender, unmount } = render(view([]));
    const store = ref.current.tableStore;
    try {
      rerender(view([
        { name: 'left', lock: 'left', renderer: Column },
        { name: 'middle', renderer: Column },
        { name: 'right', lock: 'right', renderer: Column },
      ]));
      [store.leftOriginalColumns, store.originalColumns, store.rightOriginalColumns].forEach(columns => {
        expect(columns[0].renderer).toBe(Column);
        expect(columns[0].renderer.__PRO_TABLE_COLUMN).toBe(true);
      });
    } finally { unmount(); }
  });
});
