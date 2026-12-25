import React from 'react';
import { act, fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import Cascader from '..';
import DataSet from '../../data-set';

describe('Cascader host DOM', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  function createOptions() {
    return new DataSet({
      data: [{ id: 7, parentId: 2, text: '员工管理(react)' }, { id: 2, text: '组织架构' }],
      parentField: 'parentId',
      idField: 'id',
      fields: [{ name: 'id', type: 'string' }, { name: 'parentId', type: 'string' }],
    });
  }

  it('keeps an unrelated field empty without changing the configured path', () => {
    const options = createOptions();
    const dataSet = new DataSet({
      autoCreate: true,
      fields: [{ name: 'id', type: 'string', textField: 'text', valueField: 'id', defaultValue: ['2', '7'], options }],
    });
    const before = dataSet.current.toData();
    const { container } = render(<Cascader dataSet={dataSet} name="user" />);
    act(() => jest.runOnlyPendingTimers());
    expect(screen.getByRole('textbox')).toHaveValue('');
    expect(screen.getByRole('textbox')).toHaveAttribute('readonly');
    expect(container.querySelector('input[type="hidden"]')).toHaveAttribute('name', 'user');
    expect(dataSet.current.get('user')).toBeUndefined();
    expect(dataSet.current.get('id')).toEqual(['2', '7']);
    expect(dataSet.current.toData()).toEqual(before);
    expect(options.records.map(record => record.get('id'))).toEqual(['7', '2']);
  });

  it('preserves option records after clicking an unbound input', () => {
    const dataSet = createOptions();
    const before = dataSet.records.map(record => record.toData());
    const { container } = render(<Cascader dataSet={dataSet} name="user" />);
    fireEvent.click(screen.getByRole('textbox'));
    act(() => jest.runOnlyPendingTimers());
    expect(screen.getByRole('textbox')).toHaveValue('');
    expect(container.querySelectorAll('input')).toHaveLength(2);
    expect(screen.queryByText('组织架构')).not.toBeInTheDocument();
    expect(dataSet.records.map(record => record.toData())).toEqual(before);
  });
});
