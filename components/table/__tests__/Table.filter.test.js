import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '../../../tests/helpers/test-utils';
import Table from '..';

describe('Table.filter', () => {
  const filterFn = (value, record) => record.name.indexOf(value) !== -1;
  const column = {
    title: 'Name',
    dataIndex: 'name',
    filters: [
      { text: 'Boy', value: 'boy' },
      { text: 'Girl', value: 'girl' },
      {
        text: 'Title',
        value: 'title',
        children: [{ text: 'Designer', value: 'designer' }, { text: 'Coder', value: 'coder' }],
      },
    ],
    onFilter: filterFn,
  };

  const data = [
    { key: 0, name: 'Jack' },
    { key: 1, name: 'Lucy' },
    { key: 2, name: 'Tom' },
    { key: 3, name: 'Jerry' },
  ];

  function createTable(props) {
    return (
      <Table columns={[column]} dataSource={data} pagination={false} filterBar={false} {...props} />
    );
  }

  const renderedNames = view => Array.from(view.container.querySelectorAll('tbody tr[data-row-key]'), row => row.cells[0].textContent);
  const trigger = view => view.container.querySelector('.c7n-dropdown-trigger');
  const menu = () => document.querySelector('.c7n-table-filter-dropdown');
  const popupElement = () => menu().closest('.c7n-dropdown');
  const open = async view => {
    fireEvent.click(trigger(view));
    await waitFor(() => expect(popupElement()).not.toHaveClass('c7n-dropdown-hidden'));
    return within(menu());
  };

  it('renders a filter trigger and keeps its menu hidden initially', () => {
    const view = render(createTable());
    expect(trigger(view)).toBeVisible();
    expect(view.container.querySelector('.c7n-table-wrapper')).toContainElement(popupElement());
    expect(popupElement()).toHaveClass('c7n-dropdown-hidden');
  });

  it('renders checkboxes and a submenu in the filter menu', async () => {
    const popup = await open(render(createTable()));
    expect(popup.getAllByRole('checkbox')).toHaveLength(2);
    expect(popup.getByText('Boy')).toBeVisible();
    expect(popup.getByText('Girl')).toBeVisible();
    expect(popup.getByText('Title')).toBeVisible();
  });

  it('renders radio controls for single selection', async () => {
    const popup = await open(render(createTable({ columns: [{ ...column, filterMultiple: false }] })));
    expect(popup.getAllByRole('radio')).toHaveLength(2);
  });

  it('renders custom filter content', async () => {
    const view = render(createTable({ columns: [{ ...column, filterDropdown: <div>custom filter</div> }] }));
    fireEvent.click(trigger(view));
    expect(await screen.findByText('custom filter')).toBeVisible();
  });

  it('controls popup visibility with the column prop', async () => {
    const table = visible => createTable({ columns: [{ ...column, filterDropdownVisible: visible }] });
    const { rerender } = render(table(true));
    await waitFor(() => expect(popupElement()).not.toHaveClass('c7n-dropdown-hidden'));
    rerender(table(false));
    await waitFor(() => expect(popupElement()).toHaveClass('c7n-dropdown-hidden'));
  });

  it('reports opening the popup', async () => {
    const onFilterDropdownVisibleChange = jest.fn();
    await open(render(createTable({ columns: [{ ...column, onFilterDropdownVisibleChange }] })));
    expect(onFilterDropdownVisibleChange).toHaveBeenCalledWith(true);
  });

  it.each([[], null])('clears a controlled filter when filteredValue changes to %p', filteredValue => {
    const table = values => createTable({ columns: [{ ...column, filteredValue: values }] });
    const view = render(table(['Lucy']));
    expect(renderedNames(view)).toEqual(['Lucy']);
    view.rerender(table(filteredValue));
    expect(renderedNames(view)).toEqual(['Jack', 'Lucy', 'Tom', 'Jerry']);
  });

  it('reports chosen filter values when confirmed', async () => {
    const onChange = jest.fn();
    const popup = await open(render(createTable({ onChange })));
    fireEvent.click(popup.getByText('Boy'));
    fireEvent.click(menu().querySelector('.confirm'));
    expect(onChange).toHaveBeenCalledWith({}, { name: ['boy'] }, {}, []);
  });

  it('selects a third-level filter through nested submenus', async () => {
    const filters = [
      { text: 'Upper', value: 'Upper' },
      { text: 'Lower', value: 'Lower' },
      {
        text: 'Level2',
        value: 'Level2',
        children: [
          { text: 'Large', value: 'Large' },
          { text: 'Small', value: 'Small' },
          {
            text: 'Level3',
            value: 'Level3',
            children: [
              { text: 'Black', value: 'Black' },
              { text: 'White', value: 'White' },
              { text: 'Jack', value: 'Jack' },
            ],
          },
        ],
      },
    ];
    const view = render(createTable({ columns: [{ ...column, filters }] }));
    const popup = await open(view);
    fireEvent.mouseEnter(popup.getByText('Level2').closest('.c7n-dropdown-menu-submenu-title'));
    const level3 = await popup.findByText('Level3', undefined, { timeout: 5000 });
    fireEvent.mouseEnter(level3.closest('.c7n-dropdown-menu-submenu-title'));
    fireEvent.click(await popup.findByText('Jack', undefined, { timeout: 5000 }));
    fireEvent.click(menu().querySelector('.confirm'));
    expect(renderedNames(view)).toEqual(['Jack']);
  }, 20000);

  it('applies and clears a controlled filter declared through JSX', async () => {
    const { Column } = Table;

    class App extends React.Component {
      state = {
        filters: {},
      };

      handleChange = (pagination, filters) => {
        this.setState({ filters });
      };

      render() {
        const {
          filters: { name },
        } = this.state;
        return (
          <Table dataSource={data} onChange={this.handleChange} filterBar={false}>
            <Column
              title="name"
              dataIndex="name"
              key="name"
              filters={[{ text: 'Jack', value: 'Jack' }, { text: 'Lucy', value: 'Lucy' }]}
              filteredValue={name}
              onFilter={filterFn}
            />
          </Table>
        );
      }
    }
    const view = render(<App />);
    const popup = await open(view);
    fireEvent.click(popup.getByText('Jack'));
    fireEvent.click(menu().querySelector('.confirm'));
    expect(renderedNames(view)).toEqual(['Jack']);
    await waitFor(() => expect(popupElement()).toHaveClass('c7n-dropdown-hidden'));
    await open(view);
    fireEvent.click(menu().querySelector('.clear'));
    expect(renderedNames(view)).toEqual(['Jack', 'Lucy', 'Tom', 'Jerry']);
  });

  it('works with grouping columns in controlled mode', () => {
    const columns = [
      {
        title: 'group',
        key: 'group',
        children: [
          {
            title: 'Name',
            dataIndex: 'name',
            key: 'name',
            filters: [{ text: 'Jack', value: 'Jack' }, { text: 'Lucy', value: 'Lucy' }],
            onFilter: filterFn,
            filteredValue: ['Jack'],
          },
          {
            title: 'Age',
            dataIndex: 'age',
            key: 'age',
          },
        ],
      },
    ];
    const testData = [
      { key: 0, name: 'Jack', age: 11 },
      { key: 1, name: 'Lucy', age: 20 },
      { key: 2, name: 'Tom', age: 21 },
      { key: 3, name: 'Jerry', age: 22 },
    ];
    const wrapper = render(<Table columns={columns} dataSource={testData} filterBar={false} />);

    expect(renderedNames(wrapper)).toEqual(['Jack']);
  });

  it('commits selected filters when the dropdown closes', async () => {
    const onChange = jest.fn();
    const view = render(createTable({ columns: [{ ...column, filters: [{ text: 'Jack', value: 'Jack' }] }], onChange }));
    const popup = await open(view);
    fireEvent.click(popup.getByText('Jack'));
    fireEvent.click(trigger(view));
    expect(onChange).toHaveBeenCalledWith({}, { name: ['Jack'] }, {}, []);
  });
});
