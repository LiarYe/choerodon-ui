import React, { createRef } from 'react';
import { autorun } from 'mobx';
import { fireEvent, render, waitFor } from '../../../tests/helpers/test-utils';
import Table from '../Table';
import DataSet from '../../data-set';

describe('Table cross-instance reactive props', () => {
  it.each([true, false])('mounts draggable rows with virtual=%s and updates their droppable id', virtual => {
    const dataSet = new DataSet({
      paging: false,
      fields: [{ name: 'name', type: 'string' }],
      data: [{ name: 'first' }, { name: 'second' }],
    });
    const ref = createRef();
    const view = props => (
      <Table
        ref={ref}
        id="first-table"
        dataSet={dataSet}
        columns={[{ name: 'name' }]}
        virtual={virtual}
        rowDraggable
        style={{ height: 300 }}
        queryBar="none"
        pagination={false}
        {...props}
      />
    );
    const { container, rerender, unmount } = render(view({}));
    try {
      expect(container.querySelectorAll('.c7n-pro-table-tbody-wrapper')).toHaveLength(virtual ? 1 : 0);
      expect(container.querySelector('[data-rfd-droppable-id]')).toHaveAttribute('data-rfd-droppable-id', 'first-table');
      expect(container.textContent).toContain('first');
      rerender(view({ id: 'next-table', rowHeight: 40 }));
      expect(container.querySelector('[data-rfd-droppable-id]')).toHaveAttribute('data-rfd-droppable-id', 'next-table');
      expect(ref.current.tableStore.rowHeight).toBe(40);
      rerender(view({ id: undefined }));
      expect(container.querySelector('[data-rfd-droppable-id]')).toHaveAttribute('data-rfd-droppable-id', 'table');
    } finally {
      unmount();
    }
  });

  it('keeps virtual render callbacks reactive when dataSet and rendering props change', () => {
    const first = new DataSet({ fields: [{ name: 'name' }], data: [{ name: 'first' }] });
    const next = new DataSet({ fields: [{ name: 'name' }], data: [{ name: 'next' }] });
    const ref = createRef();
    const columns = [{ name: 'name' }];
    const view = props => <Table ref={ref} dataSet={first} columns={columns} virtual style={{ height: 300 }} queryBar="none" pagination={false} {...props} />;
    const { container, rerender, unmount } = render(view({}));
    const values = [];
    const dispose = autorun(() => values.push(ref.current.tableStore.props.id));
    try {
      expect(container.querySelectorAll('.c7n-pro-table-tbody-wrapper')).toHaveLength(1);
      expect(container.textContent).toContain('first');
      rerender(view({ dataSet: next, id: 'updated', rowHeight: 45 }));
      expect(container.textContent).toContain('next');
      expect(container.textContent).not.toContain('first');
      expect(values).toEqual([undefined, 'updated']);
      expect(ref.current.tableStore.rowHeight).toBe(45);
    } finally {
      dispose();
      unmount();
    }
  });

  it('updates the mounted virtual row window from scroll events after props change', async () => {
    const createDataSet = prefix => new DataSet({
      paging: false,
      fields: [{ name: 'name', type: 'string' }],
      data: Array.from({ length: 60 }, (_, index) => ({ name: `${prefix}-${index}` })),
    });
    const first = createDataSet('first');
    const onScrollTop = jest.fn();
    const ref = createRef();
    const view = props => (
      <Table
        ref={ref}
        dataSet={first}
        columns={[{ name: 'name' }]}
        virtual
        style={{ height: 120 }}
        queryBar="none"
        pagination={false}
        {...props}
      />
    );
    const { container, rerender, unmount } = render(view({}));
    try {
      const table = ref.current;
      const tableStore = table.tableStore;
      const scrollNode = table.tableBodyWrap;
      Object.defineProperty(scrollNode, 'clientHeight', { configurable: true, value: 120 });
      expect(tableStore.overflowY).toBe(true);
      expect(container.textContent).toContain('first-0');
      expect(container.textContent).not.toContain('first-30');

      scrollNode.scrollTop = tableStore.virtualRowHeight * 30;
      fireEvent.scroll(scrollNode);
      await waitFor(() => expect(tableStore.lastScrollTop).toBe(scrollNode.scrollTop));
      expect(tableStore.virtualVisibleStartIndex).toBe(30);
      expect(container.textContent).toContain('first-30');
      expect(container.textContent).not.toContain('first-0');

      const next = createDataSet('next');
      rerender(view({ dataSet: next, rowHeight: 42, onScrollTop }));
      expect(tableStore.rowHeight).toBe(42);
      expect(container.textContent).toContain('next-');
      expect(container.textContent).not.toContain('first-');

      scrollNode.scrollTop = tableStore.virtualRowHeight * 45;
      fireEvent.scroll(scrollNode);
      await waitFor(() => expect(tableStore.lastScrollTop).toBe(scrollNode.scrollTop));
      expect(tableStore.virtualVisibleStartIndex).toBe(45);
      expect(container.textContent).toContain('next-45');
      expect(container.textContent).not.toContain('next-0');
      expect(onScrollTop).toHaveBeenCalledWith(scrollNode.scrollTop, expect.any(Function));
    } finally {
      unmount();
    }
  });
});
