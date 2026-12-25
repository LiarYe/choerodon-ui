import React from 'react';
import { render, screen } from '../../../tests/helpers/test-utils';
import focusTest from '../../../tests/helpers/focusTest';
import CheckBox from '..';
import DataSet from '../../data-set';

focusTest(CheckBox);

it('checks the option selected by its DataSet field', () => {
  const dataSet = new DataSet({
    fields: [{ name: 'bind', multiple: true }],
    data: [{ bind: 'A' }],
  });
  render(<CheckBox dataSet={dataSet} name="bind" value="A">A</CheckBox>);
  expect(screen.getByRole('checkbox', { name: 'A' })).toBeChecked();
});
