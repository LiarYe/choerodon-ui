import React, { createRef, useContext } from 'react';
import { act, render, renderHook, screen } from '../../../tests/helpers/test-utils';
import { autorun } from 'mobx';
import { DragDropContext, Droppable } from 'choerodon-ui/lib/drag-drop-context';
import PerformanceTable from '../Table';
import { LiftedRowContext } from '../TableContext';
import ConfigContext from '../../../components/config-provider/ConfigContext';

jest.mock('choerodon-ui/lib/drag-drop-context', () => {
  const react = jest.requireActual('react');
  const actual = jest.requireActual('choerodon-ui/lib/drag-drop-context');
  return { ...actual, Droppable: jest.fn(props => react.createElement(actual.Droppable, props)) };
});

const currentDroppable = () => Droppable.mock.calls.at(-1)[0];

describe('PerformanceTable migration mounting', () => {
  beforeEach(() => Droppable.mockClear());
  it('resolves a cross-table clone by draggableId after its source index changes', () => {
    const records = [{ id: 7 }, { id: 0 }];
    const ref = createRef();
    const { unmount } = render(
      <DragDropContext onDragEnd={() => {}}>
        <PerformanceTable ref={ref} rowDraggable customDragDropContenxt rowKey="id" data={records} columns={[{ key: 'id', dataKey: 'id', width: 100 }]} width={500} height={300} queryBar={false} />
      </DragDropContext>,
    );
    try {
      const renderClone = currentDroppable().renderClone;
      const renderRow = jest.spyOn(ref.current, 'renderDraggingRow').mockReturnValue(null);
      const provided = { draggableProps: {} };
      const snapshot = {};
      renderClone(provided, snapshot, { draggableId: '0', source: { index: 0 } });
      expect(renderRow).toHaveBeenCalledWith(records[1], provided, snapshot);
      expect(renderClone(provided, snapshot, { draggableId: 'missing', source: { index: 0 } })).toBeNull();
    } finally {
      unmount();
    }
  });

  it.each([true, false])('preserves the lift layout and clone styles (virtualized: %s)', virtualized => {
    const data = [{ id: 'A' }, { id: 'B' }];
    const ref = createRef();
    const { unmount } = render(
      <DragDropContext onDragEnd={() => {}}>
        <PerformanceTable ref={ref} rowDraggable customDragDropContenxt virtualized={virtualized} wordWrap style={{ lineHeight: '28px' }} rowKey="id" data={data} columns={[{ key: 'id', dataKey: 'id', width: 100 }]} width={500} height={300} queryBar={false} />
      </DragDropContext>,
    );
    try {
      const lifted = { id: 'A', index: 0, height: 30 };
      const table = ref.current;
      const measure = jest.spyOn(table, 'getLiftedRow').mockReturnValue(lifted);
      const droppable = currentDroppable();
      const provided = { droppableProps: {}, draggableProps: { style: { height: 30 } } };
      const snapshot = { draggingFromThisWith: 'A' };
      const body = droppable.children(provided, snapshot);
      const liftProvider = body.props.children[0];
      expect(liftProvider.type).toBe(LiftedRowContext.Provider);
      expect(liftProvider.props.value).toBe(virtualized ? undefined : lifted);
      expect(measure).toHaveBeenCalledTimes(virtualized ? 0 : 1);
      const clone = droppable.renderClone(provided, snapshot, { draggableId: 'A', source: { index: 0 } });
      expect(clone.props.style.lineHeight).toBe(table.tableRef.current.style.lineHeight);
      expect(clone.props.className.split(' ')).toContain('c7n-performance-table-word-wrap');
      expect(clone.props.children.props.className).toBe('c7n-performance-table-body-row-wrapper');
    } finally {
      unmount();
    }
  });

  it('measures the keyless draggable by absolute index after the virtual window scrolls', () => {
    const data = Array.from({ length: 60 }, (_, value) => ({ value }));
    const ref = createRef();
    const { unmount } = render(<PerformanceTable ref={ref} rowDraggable virtualized rowHeight={30} data={data} columns={[{ key: 'value', dataKey: 'value', width: 100 }]} width={500} height={150} queryBar={false} />);
    try {
      const table = ref.current;
      table.scrollY = -900;
      act(() => table.forceUpdate());
      const row = table.tableRef.current.querySelector('div[data-rowindex="30"]');
      row.style.margin = '2px 0';
      row.getBoundingClientRect = () => ({ height: 30 });
      expect(table.getLiftedRow('30')).toEqual({ id: '30', index: 30, height: 34 });
      expect(table.tableRows[0]).toEqual([row, data[30]]);
    } finally {
      unmount();
    }
  });

  it('reports the accepted drop order once and does not report a cancelled drop', async () => {
    const data = ['A', 'B', 'C'].map(key => ({ key }));
    const onDragEnd = jest.fn();
    const ref = createRef();
    const { unmount } = render(<PerformanceTable ref={ref} columns={[{ key: 'key', dataKey: 'key', title: 'Key', width: 100 }]} data={data} queryBar={false} width={500} height={300} onDragEnd={onDragEnd} />);
    const table = ref.current;
    const result = { draggableId: 'A', reason: 'DROP', source: { droppableId: 'table', index: 0 }, destination: { droppableId: 'table', index: 1 } };
    const provided = { announce: jest.fn() };
    try {
      await act(async () => {
        await table.handleDragEnd(result, provided);
      });
      expect(table.state.data).toEqual([data[1], data[0], data[2]]);
      expect(onDragEnd.mock.calls).toEqual([[result, provided, table.state.data]]);
      await act(async () => {
        await table.handleDragEnd({ ...result, reason: 'CANCEL', destination: null }, provided);
      });
      expect(table.state.data).toEqual([data[1], data[0], data[2]]);
      expect(onDragEnd).toHaveBeenCalledTimes(1);
    } finally {
      unmount();
    }
  });

  it('updates observed store values with stable columns and restores context defaults after prop removal', () => {
    const { result: { current: context } } = renderHook(() => useContext(ConfigContext));
    const ref = createRef();
    const columns = [{ key: 'name', dataKey: 'name', title: 'Name', width: 100 }];
    const table = <PerformanceTable ref={ref} columns={columns} data={[{ key: '1', name: 'First' }]} queryBar={false} width={500} height={300} virtualized={false} />;
    const view = (patch, value = context) => <ConfigContext.Provider value={value}>{React.cloneElement(table, patch)}</ConfigContext.Provider>;
    const { rerender, unmount } = render(view());
    const instance = ref.current;
    const store = instance.tableStore;
    const values = [];
    const dispose = autorun(() => values.push({
      titleEditable: store.columnTitleEditable,
      draggable: store.columnDraggable,
      hideable: store.columnHideable,
      mouseBatch: store.useMouseBatchChoose,
      autoHeight: store.autoHeight,
      heightType: store.originalHeightType,
      prefix: store.prefixCls,
      proPrefix: store.proPrefixCls,
      queryBar: store.queryBar,
    }));
    try {
      const originalColumns = store.originalColumns;
      rerender(view({
        columnTitleEditable: true,
        columnDraggable: true,
        columnHideable: false,
        useMouseBatchChoose: true,
        height: 420,
        classPrefix: 'updated-table',
      }));
      expect(store.originalColumns).toBe(originalColumns);
      expect(store.props).toBe(instance.props);
      expect(values[values.length - 1]).toMatchObject({ titleEditable: true, draggable: true, hideable: false, mouseBatch: true, heightType: 'fixed', prefix: 'updated-table' });
      expect(screen.getByRole('grid')).toHaveClass('updated-table');
      rerender(view());
      expect(store.props).not.toHaveProperty('columnHideable');
      expect(store.props.height).toBe(300);
      expect(store.originalHeightType).toBe('fixed');
      const nextContext = {
        ...context,
        getProPrefixCls: suffix => `changed-${suffix}`,
        getConfig: key => key === 'performanceTableColumnHideable' ? false : context.getConfig(key),
      };
      rerender(view({}, nextContext));
      expect(store.context).toBe(nextContext);
      expect(values[values.length - 1]).toMatchObject({ hideable: false, proPrefix: 'changed-table' });
      expect(screen.getByText('Name')).toBeVisible();
      expect(instance.state.data).toEqual([{ key: '1', name: 'First' }]);
    } finally {
      dispose();
      unmount();
    }
  });
});
