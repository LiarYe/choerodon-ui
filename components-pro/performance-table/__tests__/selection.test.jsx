import React, { act } from 'react';
import PerformanceTable from 'choerodon-ui/pro/lib/performance-table';
import { DragDropContext } from 'choerodon-ui/lib/drag-drop-context';
import { LiftedRowContext } from 'choerodon-ui/pro/lib/performance-table/TableContext';
import { render } from '../../../tests/helpers/test-utils';

const data = [{ id: 'a', name: 'Alpha' }, { id: 'b', name: 'Beta' }];
const columns = [{ key: 'name', dataIndex: 'name', title: 'Name', width: 160 }];

it.each([[true, true, true], [true, false, false], [false, true, false], [false, false, true]])(
  'keeps lift spacing and clone styles in virtualized=%s, bordered=%s, hover=%s tables',
  (virtualized, bordered, hover) => {
    const ref = React.createRef();
    const renderBody = jest.spyOn(PerformanceTable.prototype, 'renderTableBody');
    const lifted = { id: 'a', index: 0, height: 30 };
    let measure;
    try {
      render(<DragDropContext onDragEnd={() => {}}>
        <PerformanceTable ref={ref} rowDraggable customDragDropContenxt virtualized={virtualized}
          bordered={bordered} hover={hover} wordWrap style={{ lineHeight: '28px' }} rowKey="id" data={data} columns={columns}
          width={500} height={180} queryBar={false} />
      </DragDropContext>);
      const { value: droppable } = renderBody.mock.results[renderBody.mock.results.length - 1];
      measure = jest.spyOn(ref.current, 'getLiftedRow').mockReturnValue(lifted);
      const provided = { droppableProps: {}, draggableProps: { style: { height: 30 } } };
      const body = droppable.props.children(provided, { draggingFromThisWith: 'a' });
      const provider = body.props.children[0];
      expect(provider.type).toBe(LiftedRowContext.Provider);
      expect(provider.props.value).toBe(virtualized ? undefined : lifted);
      expect(measure).toHaveBeenCalledTimes(virtualized ? 0 : 1);
      const clone = droppable.props.renderClone(provided, { isDragging: true }, { draggableId: 'a', source: { index: 0 } });
      expect(clone.props.style.lineHeight).toBe('28px');
      const { container } = render(clone);
      const preview = container.firstElementChild;
      expect(preview.classList.contains('c7n-performance-table-bordered')).toBe(bordered);
      expect(preview.classList.contains('c7n-performance-table-hover')).toBe(hover);
      expect(preview.classList.contains('c7n-performance-table-word-wrap')).toBe(true);
      expect(preview.querySelector('.c7n-performance-table-body-row-wrapper > .c7n-performance-table-row-dragging .c7n-performance-table-cell')).not.toBeNull();
    } finally {
      measure?.mockRestore();
      renderBody.mockRestore();
    }
  },
);

it.each([true, false])('measures draggable rows at viewport width without shrinking columns (virtualized=%s)', virtualized => {
  const ref = React.createRef();
  const { container } = render(<PerformanceTable ref={ref} rowDraggable virtualized={virtualized} showHeader={false}
    rowKey="id" data={data} columns={[{ ...columns[0], width: 800 }]} width={300} height={180} queryBar={false} />);
  const row = container.querySelector('[data-rfd-draggable-id="a"]');
  expect(row.style.minWidth).toBe('300px');
  expect(row.querySelector('.c7n-performance-table-cell-group-scroll').style.width).toBe('800px');
  expect(ref.current.state.contentWidth).toBe(800);
});

it('updates the same header and rows after select-all, deselect-all and controlled changes', () => {
  const onChange = jest.fn();
  const table = keys => <PerformanceTable rowKey="id" data={data} columns={columns} height={180}
    rowSelection={{ fixed: false, selectedRowKeys: keys, onChange }} />;
  const { container, rerender } = render(table([]));
  const inputs = () => [...container.querySelectorAll('input[type="checkbox"]')];
  const mounted = inputs();
  const check = (checked, partial) => {
    expect(inputs().map(input => input.checked)).toEqual(checked);
    inputs().forEach((input, i) => expect(input).toBe(mounted[i]));
    expect(!!mounted[0].closest('.c7n-checkbox-indeterminate')).toBe(partial);
  };
  check([false, false, false], false);
  act(() => { mounted[0].click(); });
  expect(onChange).toHaveBeenNthCalledWith(1, ['a', 'b'], data);
  rerender(table(onChange.mock.calls[0][0]));
  check([true, true, true], false);
  act(() => { mounted[0].click(); });
  expect(onChange).toHaveBeenNthCalledWith(2, [], []);
  rerender(table(onChange.mock.calls[1][0]));
  check([false, false, false], false);
  rerender(table(['b']));
  check([false, false, true], true);
  rerender(table(['a', 'b']));
  check([true, true, true], false);
  rerender(table([]));
  check([false, false, false], false);
  expect(onChange).toHaveBeenCalledTimes(2);
});
