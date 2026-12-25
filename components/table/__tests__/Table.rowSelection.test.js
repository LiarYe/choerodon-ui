import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '../../../tests/helpers/test-utils';
import Table from '..';

describe('Table.rowSelection', () => {
  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
    },
  ];

  const data = [
    { key: 0, name: 'Jack' },
    { key: 1, name: 'Lucy' },
    { key: 2, name: 'Tom' },
    { key: 3, name: 'Jerry' },
  ];

  function createTable(props = {}) {
    return <Table columns={columns} dataSource={data} rowSelection={{}} {...props} />;
  }

  function renderedNames(wrapper) {
    return Array.from(wrapper.container.querySelectorAll('tbody tr[data-row-key]'), row => row.cells[row.cells.length - 1].textContent);
  }

  const boxes = () => screen.getAllByRole('checkbox');
  const selected = () => boxes().slice(1).map(box => box.checked);
  const openSelections = async view => {
    fireEvent.mouseEnter(view.container.querySelector('.c7n-table-selection-down'));
    await waitFor(() => expect(document.querySelector('.c7n-table-selection-menu')).toBeVisible());
    return within(document.querySelector('.c7n-table-selection-menu'));
  };

  it('select by checkbox', () => {
    const onChange = jest.fn();
    render(createTable({ rowSelection: { onChange } }));
    fireEvent.click(boxes()[0]);
    expect(selected()).toEqual([true, true, true, true]);
    fireEvent.click(boxes()[1]);
    expect(selected()).toEqual([false, true, true, true]);
    fireEvent.click(boxes()[1]);
    expect(selected()).toEqual([true, true, true, true]);
    expect(onChange.mock.calls.map(([keys]) => keys)).toEqual([[0, 1, 2, 3], [1, 2, 3], [1, 2, 3, 0]]);
  });

  it('select by radio', () => {
    const onChange = jest.fn();
    render(createTable({ rowSelection: { type: 'radio', onChange } }));
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(4);
    fireEvent.click(radios[0]);
    expect(radios[0]).toBeChecked();
    fireEvent.click(radios[3]);
    expect(radios[0]).not.toBeChecked();
    expect(radios[3]).toBeChecked();
    expect(onChange.mock.calls.map(([keys]) => keys)).toEqual([[0], [3]]);
  });

  it('pass getCheckboxProps to checkbox', () => {
    const rowSelection = {
      getCheckboxProps: record => ({
        disabled: record.name === 'Lucy',
        name: record.name,
      }),
    };

    render(createTable({ rowSelection }));

    const checkboxes = boxes();

    expect(checkboxes.at(1).disabled).toBe(false);
    expect(checkboxes.at(1).name).toEqual(data[0].name);
    expect(checkboxes.at(2).disabled).toBe(true);
    expect(checkboxes.at(2).name).toEqual(data[1].name);
  });

  it('works with pagination', () => {
    const { container } = render(createTable({ pagination: { pageSize: 2 } }));
    fireEvent.click(boxes()[0]);
    expect(boxes()[0]).toBeChecked();
    fireEvent.click(container.querySelector('.c7n-pagination-next'));
    expect(boxes()[0]).not.toBeChecked();
    fireEvent.click(container.querySelector('.c7n-pagination-prev'));
    expect(boxes()[0]).toBeChecked();
  });

  it('handles defaultChecked', () => {
    const rowSelection = {
      getCheckboxProps: record => ({
        defaultChecked: record.key === 0,
      }),
    };

    render(createTable({ rowSelection }));

    const checkboxs = boxes();
    expect(checkboxs.at(1).checked).toBe(true);
    expect(checkboxs.at(2).checked).toBe(false);

    fireEvent.click(checkboxs.at(2));
    expect(checkboxs.at(1).checked).toBe(true);
    expect(checkboxs.at(2).checked).toBe(true);
  });

  it('can be controlled', () => {
    const { rerender } = render(createTable({ rowSelection: { selectedRowKeys: [0] } }));
    expect(selected()).toEqual([true, false, false, false]);
    rerender(createTable({ rowSelection: { selectedRowKeys: [1] } }));
    expect(selected()).toEqual([false, true, false, false]);
  });

  it('fires change & select events', () => {
    const handleChange = jest.fn();
    const handleSelect = jest.fn();
    const rowSelection = {
      onChange: handleChange,
      onSelect: handleSelect,
    };
    render(createTable({ rowSelection }));

    fireEvent.click(boxes().at(-1));

    expect(handleChange).toHaveBeenCalledWith([3], [{ key: 3, name: 'Jerry' }]);
    expect(handleSelect.mock.calls.length).toBe(1);
    expect(handleSelect.mock.calls[0][0]).toEqual({ key: 3, name: 'Jerry' });
    expect(handleSelect.mock.calls[0][1]).toEqual(true);
    expect(handleSelect.mock.calls[0][2]).toEqual([{ key: 3, name: 'Jerry' }]);
    const event = handleSelect.mock.calls[0][3];
    expect(event.type).toBe('click');
    expect(event.target === boxes().at(-1)).toBe(true);
  });

  it('fires selectAll event', () => {
    const handleSelectAll = jest.fn();
    const rowSelection = {
      onSelectAll: handleSelectAll,
    };
    render(createTable({ rowSelection }));

    fireEvent.click(boxes()[0]);
    expect(handleSelectAll).toHaveBeenCalledWith(true, data, data);

    fireEvent.click(boxes()[0]);
    expect(handleSelectAll).toHaveBeenCalledWith(false, [], data);
  });

  it('render with default selection correctly', async () => {
    const rowSelection = {
      selections: true,
    };
    const wrapper = render(createTable({ rowSelection }));
    const popup = await openSelections(wrapper);
    expect(popup.getAllByRole('menuitem')).toHaveLength(2);
  });

  it('click select all selection', async () => {
    const handleSelectAll = jest.fn();
    const rowSelection = {
      onSelectAll: handleSelectAll,
      selections: true,
    };
    const wrapper = render(createTable({ rowSelection }));

    const popup = await openSelections(wrapper);
    fireEvent.click(popup.getAllByRole('menuitem')[0].firstElementChild);

    expect(handleSelectAll).toHaveBeenCalledWith(true, data, data);
  });

  it('fires selectInvert event', async () => {
    const handleSelectInvert = jest.fn();
    const rowSelection = {
      onSelectInvert: handleSelectInvert,
      selections: true,
    };
    const wrapper = render(createTable({ rowSelection }));
    fireEvent.click(boxes()[1]);
    const popup = await openSelections(wrapper);
    fireEvent.click(popup.getAllByRole('menuitem')[1].firstElementChild);

    expect(handleSelectInvert).toHaveBeenCalledWith([1, 2, 3]);
  });

  it('fires selection event', async () => {
    const handleSelectOdd = jest.fn();
    const handleSelectEven = jest.fn();
    const rowSelection = {
      selections: [
        {
          key: 'odd',
          text: '奇数项',
          onSelect: handleSelectOdd,
        },
        {
          key: 'even',
          text: '偶数项',
          onSelect: handleSelectEven,
        },
      ],
    };
    const wrapper = render(createTable({ rowSelection }));

    const popup = await openSelections(wrapper);
    expect(popup.getAllByRole('menuitem').length).toBe(4);

    fireEvent.click(popup.getAllByRole('menuitem')[2].firstElementChild);
    expect(handleSelectOdd).toHaveBeenCalledWith([0, 1, 2, 3]);

    fireEvent.click(popup.getAllByRole('menuitem')[3].firstElementChild);
    expect(handleSelectEven).toHaveBeenCalledWith([0, 1, 2, 3]);
  });

  it('could hide default selection options', async () => {
    const rowSelection = {
      hideDefaultSelections: true,
      selections: [
        {
          key: 'odd',
          text: '奇数项',
        },
        {
          key: 'even',
          text: '偶数项',
        },
      ],
    };
    const wrapper = render(createTable({ rowSelection }));
    const popup = await openSelections(wrapper);
    expect(popup.getAllByRole('menuitem').length).toBe(2);
  });

  it('handle custom selection onSelect correctly when hide default selection options', async () => {
    const handleSelectOdd = jest.fn();
    const handleSelectEven = jest.fn();
    const rowSelection = {
      hideDefaultSelections: true,
      selections: [
        {
          key: 'odd',
          text: '奇数项',
          onSelect: handleSelectOdd,
        },
        {
          key: 'even',
          text: '偶数项',
          onSelect: handleSelectEven,
        },
      ],
    };
    const wrapper = render(createTable({ rowSelection }));

    const popup = await openSelections(wrapper);
    expect(popup.getAllByRole('menuitem').length).toBe(2);

    fireEvent.click(popup.getAllByRole('menuitem')[0].firstElementChild);
    expect(handleSelectOdd).toHaveBeenCalledWith([0, 1, 2, 3]);

    fireEvent.click(popup.getAllByRole('menuitem')[1].firstElementChild);
    expect(handleSelectEven).toHaveBeenCalledWith([0, 1, 2, 3]);
  });

  it('handles disabled checkbox correctly when dataSource changes', () => {
    const rowSelection = {
      getCheckboxProps: record => ({ disabled: record.disabled }),
    };
    const wrapper = render(createTable({ rowSelection }));
    const newData = [
      { key: 0, name: 'Jack', disabled: true },
      { key: 1, name: 'Lucy', disabled: true },
    ];
    wrapper.rerender(createTable({ rowSelection, dataSource: newData }));
    boxes().forEach(checkbox => {
      expect(checkbox.disabled).toBe(true);
    });
  });

  it('should not switch pagination when select record', () => {
    const newData = [];
    for (let i = 0; i < 20; i += 1) {
      newData.push({
        key: i.toString(),
        name: i.toString(),
      });
    }
    const wrapper = render(
      createTable({
        rowSelection: {},
        dataSource: newData,
      }),
    );
    fireEvent.click(wrapper.container.querySelector('.c7n-pagination-next')); // switch to second page
    fireEvent.click(boxes()[0]);
    expect(renderedNames(wrapper)).toEqual([
      '10',
      '11',
      '12',
      '13',
      '14',
      '15',
      '16',
      '17',
      '18',
      '19',
    ]);
  });

  it('highlight selected row', () => {
    const wrapper = render(createTable());
    fireEvent.click(boxes()[1]);
    expect(wrapper.getByRole('row', { name: 'Jack' })).toHaveClass('c7n-table-row-selected');
  });

  it('fix selection column on the left', () => {
    const wrapper = render(
      createTable({
        rowSelection: { fixed: true },
      }),
    );

    const sticky = wrapper.container.querySelector('th.c7n-table-selection-column.c7n-table-sticky-column');
    const fixed = wrapper.container.querySelector('.c7n-table-fixed-left th.c7n-table-selection-column');
    expect(sticky || fixed).toBeInTheDocument();
  });
});
