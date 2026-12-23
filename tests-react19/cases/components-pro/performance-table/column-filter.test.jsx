import React from 'react';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import DataSet from 'choerodon-ui/pro/lib/data-set';
import PerformanceTable, { Cell, Column, ColumnGroup, HeaderCell } from 'choerodon-ui/pro/lib/performance-table';
import Table from 'choerodon-ui/pro/lib/table';
import ColumnFilter from 'choerodon-ui/pro/lib/table/query-bar/ColumnFilter';
import { render } from '../../../shared/render';

const data = [{ id: 'a', name: 'Alpha', city: 'Paris', country: 'France' }];
const toolbar = { settings: ['columnFilter'] };

async function checkColumnFilter(element) {
  const { container, rerender } = render(element);
  const table = within(container);
  expect(table.getByText('Alpha')).toBeTruthy();
  const icon = container.querySelector('.icon-view_column');
  expect(icon).not.toBeNull();
  const trigger = icon.closest('button') || icon;
  const open = () => {
    fireEvent.mouseEnter(trigger);
    fireEvent.click(icon);
    return screen.findByRole('menuitem', { name: 'Name' });
  };
  const name = () => screen.getByRole('menuitem', { name: 'Name' });
  const checked = () => within(name()).getByRole('checkbox').checked;
  await open();
  expect(checked()).toBe(true);

  fireEvent.click(name());
  await waitFor(() => {
    expect(table.queryByText('Alpha')).toBeNull();
    expect(checked()).toBe(false);
  });
  expect(table.getByText('Paris')).toBeTruthy();

  fireEvent.mouseLeave(trigger);
  fireEvent.mouseDown(document.body);
  await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'Name' })).toBeNull());
  await open();
  expect(checked()).toBe(false);

  fireEvent.click(name());
  await waitFor(() => {
    expect(table.getByText('Alpha')).toBeTruthy();
    expect(checked()).toBe(true);
  });

  return { rerender, table };
}

async function checkReplacement({ rerender, table }, replacement) {
  rerender(replacement);
  await waitFor(() => {
    const country = screen.getByRole('menuitem', { name: 'Country' });
    expect(screen.queryByRole('menuitem', { name: 'City' })).toBeNull();
    expect(within(country).getByRole('checkbox').checked).toBe(true);
    expect(table.getByText('France')).toBeTruthy();
  });
}

it('toggles a PerformanceTable column from the columns prop', async () => {
  const columns = [
    { dataIndex: 'name', title: 'Name' },
    { dataIndex: 'city', title: 'City' },
  ];
  const table = nextColumns => <PerformanceTable rowKey="id" data={data} columns={nextColumns} height={180} toolbar={toolbar} />;
  const mounted = await checkColumnFilter(table(columns));
  await checkReplacement(mounted, table([
    { dataIndex: 'name', title: 'Name' },
    { dataIndex: 'country', title: 'Country' },
  ]));
});

it('toggles a PerformanceTable leaf inside a JSX column group', async () => {
  const table = (key, title) => (
    <PerformanceTable rowKey="id" data={data} height={180} toolbar={toolbar}>
      <ColumnGroup header={<span>Details</span>}>
        <Column><HeaderCell>Name</HeaderCell><Cell dataKey="name" /></Column>
        <Column><HeaderCell>{title}</HeaderCell><Cell dataKey={key} /></Column>
      </ColumnGroup>
    </PerformanceTable>
  );
  const mounted = await checkColumnFilter(table('city', 'City'));
  await checkReplacement(mounted, table('country', 'Country'));
});

it('toggles a Table column from its query bar chooser', async () => {
  const dataSet = new DataSet({
    data,
    selection: false,
    fields: [{ name: 'name' }, { name: 'city' }, { name: 'country' }],
  });
  const queryBar = () => <ColumnFilter prefixCls="c7n-pro-table" />;
  const table = (name, header) => (
    <Table dataSet={dataSet} queryBar={queryBar} pagination={false}>
      <Table.Column name="name" header="Name" />
      <Table.Column name={name} header={header} />
    </Table>
  );
  const mounted = await checkColumnFilter(table('city', 'City'));
  await checkReplacement(mounted, table('country', 'Country'));
});
