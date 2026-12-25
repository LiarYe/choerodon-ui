import React, { createRef, useContext } from 'react';
import { act, render, renderHook } from '../../../tests/helpers/test-utils';
import { observable, runInAction } from 'mobx';
import Cell from '../Cell';
import TableContext from '../TableContext';
import PerformanceTable from '../Table';
import ConfigContext from '../../../components/config-provider/ConfigContext';
import { TableHeightType } from '../../table/enum';

describe('PerformanceTable render commits', () => {
  it('registers fixed merged cells only on commit without repeating onCell or row indices', () => {
    const store = observable({ rowZIndex: [] });
    const context = { tableStore: store };
    const onCell = jest.fn(() => ({ rowSpan: 0 }));
    const props = { fixed: true, rowData: { name: 'first' }, rowIndex: 2, onCell };
    const cell = new Cell(props, context);
    cell.render();
    cell.render();
    expect(store.rowZIndex.slice()).toEqual([]);
    onCell.mockClear();
    const view = patch => <TableContext.Provider value={context}><Cell {...props} {...patch} /></TableContext.Provider>;
    const { container, rerender, unmount } = render(view());
    try {
      expect(onCell).toHaveBeenCalledTimes(1);
      expect(store.rowZIndex.slice()).toEqual([2]);
      expect(container).toBeEmptyDOMElement();
      rerender(view({ rowIndex: 3 }));
      expect(store.rowZIndex.slice()).toEqual([2, 3]);
      rerender(view());
      expect(store.rowZIndex.slice()).toEqual([2, 3]);
      rerender(view({ rowIndex: 4, fixed: false }));
      expect(store.rowZIndex.slice()).toEqual([2, 3]);
    } finally {
      unmount();
    }
  });

  it('does not synchronize props or height in an uncommitted render', () => {
    const { result } = renderHook(() => useContext(ConfigContext));
    const instance = new PerformanceTable({ ...PerformanceTable.defaultProps, data: [], queryBar: false, height: 300 }, result.current);
    const context = instance.tableStore.context;
    runInAction(() => { instance.tableStore.totalHeight = 123; });
    instance.context = { ...context };
    instance.render();
    expect(instance.tableStore.context).toBe(context);
    expect(instance.tableStore.totalHeight).toBe(123);
  });

  it.each([false, true])('T03 keeps customizable uncommitted height renders pure with autoHeight %s', autoHeight => {
    const { result: { current: context } } = renderHook(() => useContext(ConfigContext));
    const load = jest.fn(() => new Promise(() => {}));
    const value = { ...context, getConfig: key => key === 'tableCustomizedLoad' ? load : context.getConfig(key) };
    const instance = new PerformanceTable({ ...PerformanceTable.defaultProps, data: [], queryBar: false, height: 300, minHeight: 0, customizedCode: 'pure', customizable: true, autoHeight }, value);
    const state = instance.state;
    const setState = jest.spyOn(instance, 'setState');
    const forceUpdate = jest.spyOn(instance, 'forceUpdate');
    runInAction(() => {
      instance.tableStore.totalHeight = 123;
      instance.tableStore.customized = { columns: {}, heightType: TableHeightType.fixed, height: 460 };
    });
    try {
      instance.render();
      instance.render();
      expect(instance.getTableHeight()).toBe(autoHeight ? instance.getTableHeaderHeight() + 10 : 460);
      expect(setState).not.toHaveBeenCalled();
      expect(forceUpdate).not.toHaveBeenCalled();
      expect(instance.state).toBe(state);
      expect(instance.tableStore.totalHeight).toBe(123);
      expect(instance.tableStore.context).toBe(value);
      expect(load).toHaveBeenCalledTimes(1);
    } finally {
      setState.mockRestore();
      forceUpdate.mockRestore();
      instance.tableStore.dispose();
    }
  });

  it('T03 commits customized, temporary, flex and auto heights without render transition warnings', async () => {
    const { result: { current: context } } = renderHook(() => useContext(ConfigContext));
    const load = jest.fn(() => Promise.resolve({ columns: {}, heightType: TableHeightType.fixed, height: 460 }));
    const value = { ...context, getConfig: key => key === 'tableCustomizedLoad' ? load : context.getConfig(key) };
    const errors = jest.spyOn(console, 'error');
    const ref = createRef();
    const data = [];
    const table = <PerformanceTable ref={ref} data={data} queryBar={false} height={300} minHeight={0} customizedCode="height" customizable />;
    const view = patch => <ConfigContext.Provider value={value}>{React.cloneElement(table, patch)}</ConfigContext.Provider>;
    let unmount;
    try {
      const rendered = render(view());
      const { rerender } = rendered;
      ({ unmount } = rendered);
      const instance = ref.current;
      const check = height => {
        expect(instance.tableRef.current.style.height).toBe(`${height}px`);
        expect(instance.tableStore.totalHeight).toBe(height);
      };
      check(300);
      await act(async () => { await Promise.resolve(); await Promise.resolve(); });
      check(460);
      rerender(view({ height: 520 }));
      check(460);
      act(() => {
        runInAction(() => {
          instance.tableStore.customized = { columns: {} };
          instance.tableStore.tempCustomized = { columns: {}, heightType: TableHeightType.fixed, height: 380 };
        });
        instance.forceUpdate();
      });
      check(380);
      act(() => {
        runInAction(() => {
          instance.tableStore.tempCustomized = { columns: {} };
          instance.tableStore.customized = { columns: {}, heightType: TableHeightType.flex, heightDiff: -250 };
        });
        instance.forceUpdate();
      });
      check(document.documentElement.clientHeight + 250);
      rerender(view({ autoHeight: true, height: 520 }));
      check(instance.getTableHeaderHeight() + 10);
      rerender(view({ customizable: false, height: 520 }));
      check(520);
      const committed = instance.tableStore.totalHeight;
      unmount();
      unmount = undefined;
      expect(instance.tableStore.totalHeight).toBe(committed);
      expect(errors.mock.calls.filter(args => args.some(value => /Cannot update during|state transition|unmounted component/.test(String(value))))).toEqual([]);
    } finally {
      if (unmount) unmount();
      errors.mockRestore();
    }
  });

  it('commits rendered height on mount, prop, state and context-only updates', () => {
    const { result: { current: context } } = renderHook(() => useContext(ConfigContext));
    const ref = createRef();
    const data = [];
    const table = <PerformanceTable ref={ref} data={data} queryBar={false} height={300} minHeight={0} />;
    const view = (patch, value = context) => <ConfigContext.Provider value={value}>{React.cloneElement(table, patch)}</ConfigContext.Provider>;
    const { rerender, unmount } = render(view());
    const instance = ref.current;
    const checkHeight = () => expect(instance.tableStore.totalHeight).toBe(parseFloat(instance.tableRef.current.style.height));
    try {
      checkHeight();
      rerender(view({ height: 420 }));
      checkHeight();
      expect(instance.tableStore.totalHeight).toBe(420);
      const nextContext = { ...context, getConfig: key => key === 'performanceTableAutoHeight' ? true : context.getConfig(key) };
      rerender(view({ height: 420 }, nextContext));
      expect(instance.tableStore.context).toBe(nextContext);
      checkHeight();
      expect(instance.tableStore.totalHeight).not.toBe(420);
      act(() => instance.setState({ contentHeight: 150 }));
      checkHeight();
      rerender(view({ height: 420 }));
      checkHeight();
      expect(instance.tableStore.totalHeight).toBe(420);
    } finally {
      unmount();
    }
  });
});
