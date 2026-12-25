import React from 'react';
import { fireEvent, render, screen, within } from '../../../tests/helpers/test-utils';
import Select from '..';
import DataSet from '../../data-set';

const { Option } = Select;
function setup() {
  const dataSet = new DataSet({
    data: [{ user: 'wu' }],
    fields: [{ name: 'user', type: 'string', textField: 'text', label: '用户' }],
  });
  const { container } = render(
    <Select dataSet={dataSet} name="user">
      <Option value="jack">Jack</Option>
      <Option value="lucy">Lucy</Option>
      <Option value="wu">Wu</Option>
    </Select>,
  );
  return { container, dataSet, input: screen.getByRole('textbox') };
}

describe('Select', () => {
  it('renders the selected label and the underlying DataSet value', () => {
    const { container } = setup();
    expect(screen.getByDisplayValue('Wu')).toBeVisible();
    expect(container.querySelector('input[type="hidden"][name="user"]')).toHaveValue('wu');
  });

  it('shows the three choices and updates the DataSet after selection', async () => {
    const { dataSet, input } = setup();
    fireEvent.click(input);
    const menu = await screen.findByRole('menu');
    expect(within(menu).getAllByRole('menuitem').map(item => item.textContent)).toEqual(['Jack', 'Lucy', 'Wu']);
    fireEvent.click(within(menu).getByText('Lucy'));
    expect(dataSet.current.get('user')).toBe('lucy');
    expect(input).toHaveValue('Lucy');
  });
});
