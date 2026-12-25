import React from 'react';
import { render, screen } from '../../../tests/helpers/test-utils';
import focusTest from '../../../tests/helpers/focusTest';
import Radio from '..';

focusTest(Radio);

it('renders the radio with the supplied label', () => {
  render(<Radio>Test</Radio>);
  expect(screen.getByRole('radio', { name: 'Test' })).not.toBeChecked();
});
