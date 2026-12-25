import React from 'react';
import { fireEvent, render } from '../../../tests/helpers/test-utils';
import focusTest from '../../../tests/helpers/focusTest';
import Password from '..';
import DataSet from '../../data-set';

focusTest(Password);

const password = container => container.querySelector('input.c7n-pro-password');
const revealButton = container => container.querySelector('.c7n-pro-password-inner-button');

it('renders a password input and hides its reveal control when disabled through props', () => {
  const { container, rerender } = render(<Password />);
  expect(password(container)).toHaveAttribute('type', 'password');
  expect(revealButton(container)).toBeInTheDocument();
  rerender(<Password reveal={false} />);
  expect(revealButton(container)).not.toBeInTheDocument();
});

it('forwards the input event', () => {
  const onInput = jest.fn();
  const { container } = render(<Password value="reveal" onInput={onInput} />);
  fireEvent.input(password(container), { target: { value: 'revealValue' } });
  expect(onInput).toHaveBeenCalledTimes(1);
});

it('toggles input masking and the visibility icon', () => {
  const { container } = render(<Password value="reveal" />);
  const input = password(container);
  expect(input).toHaveAttribute('type', 'password');
  fireEvent.click(revealButton(container).querySelector('.icon-visibility_off'));
  expect(input).toHaveAttribute('type', 'text');
  fireEvent.click(revealButton(container).querySelector('.icon-visibility'));
  expect(input).toHaveAttribute('type', 'password');
  expect(revealButton(container).querySelector('.icon-visibility_off')).toBeInTheDocument();
});

it('updates the visible value when controlled props change', () => {
  const { container, rerender } = render(<Password value="password" />);
  expect(password(container)).toHaveValue('password');
  rerender(<Password value="setPass" />);
  expect(password(container)).toHaveValue('setPass');
});

it('displays the bound value from the DataSet', () => {
  const dataSet = new DataSet({
    autoCreate: true,
    fields: [{ name: 'test', type: 'string', defaultValue: 'password', required: true }],
  });
  const { container } = render(<Password dataSet={dataSet} name="test" />);
  expect(password(container)).toHaveValue('password');
});
