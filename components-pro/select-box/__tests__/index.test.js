import React from 'react';
import { render, screen, userEvent } from '../../../tests/helpers/test-utils';
import SelectBox from '..';
import DataSet from '../../data-set';

function createDataSet() {
  const options = new DataSet({
    data: [
      { text: 'Jack', value: 'jack' }, { text: 'Huazhen', value: 'huazhen' },
      { text: 'Lucy', value: 'lucy' }, { text: 'Niu', value: 'jiaqin' }, { text: 'Shao', value: 'shao' },
    ],
    selection: 'single',
  });
  return new DataSet({
    data: [{ name: 'huazhen' }],
    fields: [{ name: 'name', textField: 'text', valueField: 'value', options }],
  });
}

describe('Pro SelectBox', () => {
  it('renders options and checks only the bound selection', () => {
    render(<SelectBox dataSet={createDataSet()} name="name" />);
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(screen.getAllByRole('radio', { checked: true })).toEqual([screen.getByRole('radio', { name: 'Huazhen' })]);
  });

  it('writes a user selection to the DataSet', async () => {
    const user = userEvent.setup();
    const dataSet = createDataSet();
    render(<SelectBox dataSet={dataSet} name="name" />);
    await user.click(screen.getByRole('radio', { name: 'Lucy' }));
    expect(dataSet.current.get('name')).toBe('lucy');
    expect(screen.getByRole('radio', { name: 'Huazhen' })).not.toBeChecked();
  });

  it('disables each bound option', () => {
    render(<SelectBox disabled dataSet={createDataSet()} name="name" />);
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    screen.getAllByRole('radio').forEach(option => expect(option).toBeDisabled());
  });
});
