import React from 'react';
import { fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import focusTest from '../../../tests/helpers/focusTest';
import EmailField from '..';
import DataSet from '../../data-set';

focusTest(EmailField);

function makeDataSet() {
  return new DataSet({
    autoCreate: true,
    fields: [{ name: 'email', type: 'email', defaultValue: '123@abc.com', required: true }],
  });
}

it('shows the default value of its DataSet field', () => {
  render(<EmailField dataSet={makeDataSet()} name="email" />);
  expect(screen.getByRole('textbox')).toHaveValue('123@abc.com');
});

it('shows edited email text', () => {
  render(<EmailField dataSet={makeDataSet()} name="email" />);
  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: '1234@abc.com' } });
  expect(input).toHaveValue('1234@abc.com');
});
