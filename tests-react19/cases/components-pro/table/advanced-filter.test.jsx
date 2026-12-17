import React from 'react';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import DataSet from 'choerodon-ui/pro/lib/data-set';
import { $l } from 'choerodon-ui/pro/lib/locale-context';
import Table from 'choerodon-ui/pro/lib/table';
import { render } from '../../../shared/render';

afterEach(() => jest.restoreAllMocks());

it('shows the comparator options for the selected advanced filter field', async () => {
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    measureText: text => ({ width: text.length * 8 }),
  });
  const dataSet = new DataSet({
    data: [{ title: 'Alpha', quantity: 12 }],
    selection: false,
    queryFields: [{ name: 'title', type: 'string', label: 'Product title' }],
    fields: [
      { name: 'title', type: 'string', label: 'Product title' },
      { name: 'quantity', type: 'number', label: 'Stock quantity' },
    ],
  });
  const { container } = render(
    <Table
      dataSet={dataSet}
      pagination={false}
      queryBar="filterBar"
      searchCode="advanced-filter-test"
      queryBarProps={{
        advancedSearchFields: [
          { name: 'title', source: 'fields' },
          { name: 'quantity', source: 'fields' },
        ],
      }}
      dynamicFilterBar={{
        tableFilterAdapter: () => ({
          url: '/advanced-filter-test',
          adapter: async () => ({ data: [] }),
        }),
      }}
    >
      <Table.Column name="title" />
      <Table.Column name="quantity" />
    </Table>,
  );

  const trigger = await waitFor(() => {
    const button = container.querySelector('button:has(.icon-filter2)');
    expect(button).not.toBeNull();
    return button;
  });
  fireEvent.click(trigger);
  await screen.findByText($l('Table', 'ad_search_title'));

  const condition = document.querySelector('.c7n-pro-table-new-filter-popover-item');
  const [field, comparator] = within(condition).getAllByRole('textbox');
  const selectField = async label => {
    fireEvent.click(field);
    fireEvent.click(await screen.findByRole('menuitem', { name: label }));
    await waitFor(() => expect(field.value).toBe(label));
  };
  const checkOperators = async (optionName, includedOption, excludedOption) => {
    fireEvent.click(comparator);
    const option = await screen.findByRole('menuitem', { name: optionName });
    const menu = within(option.closest('[role="menu"]'));
    expect(menu.getByText(includedOption)).toBeTruthy();
    expect(menu.queryByText(excludedOption)).toBeNull();
    return option;
  };
  const fuzzy = $l('Operator', 'fully_fuzzy');
  const greaterThan = $l('Operator', 'greater_than');
  const equal = $l('Operator', 'equal');

  await selectField('Product title');
  fireEvent.click(await checkOperators(fuzzy, equal, greaterThan));

  await selectField('Stock quantity');
  fireEvent.click(await checkOperators(greaterThan, equal, fuzzy));
});
