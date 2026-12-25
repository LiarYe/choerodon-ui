import React from 'react';
import { fireEvent, render, screen, within } from '../../../tests/helpers/test-utils';
import AutoComplete from '..';
import DataSet from '../../data-set';

function setup(values, suffixes) {
  const options = new DataSet({
    fields: [{ name: 'value', type: 'string' }, { name: 'meaning', type: 'string' }],
    data: values.map(value => ({ value, meaning: value })),
  });
  const dataSet = new DataSet({
    data: [{ user: '1' }],
    fields: [{ name: 'user', type: 'string', label: '用户' }],
  });
  const onInput = suffixes && (event => {
    const { value } = event.target;
    options.loadData(value.includes('@') ? [] : suffixes.map(suffix => ({
      value: value + suffix, meaning: value + suffix,
    })));
  });
  render(<AutoComplete dataSet={dataSet} options={options} name="user" onInput={onInput} />);
  return { dataSet, input: screen.getByRole('textbox') };
}

describe('AutoComplete', () => {
  it('displays the initial DataSet value', () => {
    const { input } = setup(['1', '12', '123']);
    expect(input).toHaveValue('1');
  });

  it('filters suggestions as the user types and commits the chosen value', async () => {
    const { dataSet, input } = setup(['1', '12', '123']);
    fireEvent.click(input);
    const menu = await screen.findByRole('menu');
    const suggestions = () => within(menu).getAllByRole('menuitem').map(item => item.textContent);
    expect(suggestions()).toEqual(['1', '12', '123']);
    fireEvent.change(input, { target: { value: '12' } });
    expect(suggestions()).toEqual(['12', '123']);
    fireEvent.click(within(menu).getByText('123'));
    expect(dataSet.current.get('user')).toBe('123');
  });

  it('shows dynamically supplied suggestions', async () => {
    const { input } = setup([], ['@qq.com', '@163.com', '@hand-china.com']);
    fireEvent.click(input);
    fireEvent.input(input, { target: { value: '12' } });
    const menu = await screen.findByRole('menu');
    expect(within(menu).getAllByRole('menuitem').map(item => item.textContent)).toEqual([
      '12@qq.com', '12@163.com', '12@hand-china.com',
    ]);
  });
});
