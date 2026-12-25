import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import Currency from '..';
import DataSet from '../../data-set';

describe('Currency', () => {
  it('should show US$ in a input value', () => {
    const handleDataSetChange = jest.fn();
    const ds = new DataSet({
      autoCreate: true,
      fields: [
        {
          name: 'money',
          type: 'number',
          defaultValue: 100000000000000,
          required: true,
          currency: 'USD',
        },
      ],
      events: {
        update: handleDataSetChange,
      },
    });
    const { getByRole } = render(<Currency dataSet={ds} name="money" />);
    expect(getByRole('textbox').value).toEqual(expect.stringContaining('$100,000,000,000,000.00'));
  });
  it('should show ￥ in a input value', () => {
    const handleDataSetChange = jest.fn();
    const ds = new DataSet({
      autoCreate: true,
      fields: [
        {
          name: 'money',
          type: 'number',
          defaultValue: 200,
          required: true,
          currency: 'CNY',
        },
      ],
      events: {
        update: handleDataSetChange,
      },
    });
    const { getByRole } = render(<Currency dataSet={ds} name="money" />);
    expect(getByRole('textbox').value).toEqual(expect.stringContaining('¥'));
    expect(getByRole('textbox').value).toEqual(expect.stringContaining('200'));
  });
});
