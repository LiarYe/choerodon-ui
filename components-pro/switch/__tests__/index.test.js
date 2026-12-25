import React from 'react';
import { fireEvent, render } from '../../../tests/helpers/test-utils';
import focusTest from '../../../tests/helpers/focusTest';
import SwitchTest from './SwitchTest';
import Switch from '..';

focusTest(Switch);

it('renders the five DataSet switches', () => {
  const { container } = render(<SwitchTest />);
  expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(5);
});

it('uses left and right arrow keys to toggle the switch', () => {
  const { container } = render(<Switch defaultChecked />);
  const input = container.querySelector('input[type="checkbox"]');
  expect(input).toBeChecked();
  fireEvent.keyDown(input, { key: 'ArrowLeft', keyCode: 37 });
  expect(input).not.toBeChecked();
  fireEvent.keyDown(input, { key: 'ArrowRight', keyCode: 39 });
  expect(input).toBeChecked();
});
