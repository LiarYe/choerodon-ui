import React from 'react';
import { fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import NumberField from '..';
import DataSet from '../../data-set';
import focusTest from '../../../tests/helpers/focusTest';
import mountTest from '../../../tests/helpers/mountTest';

mountTest(NumberField);
focusTest(NumberField);

const editor = () => screen.getByRole('textbox');
const stepButton = (container, direction) => container.querySelector('.c7n-pro-input-number-' + direction);
function step(container, direction) {
  const button = stepButton(container, direction);
  fireEvent.mouseDown(button);
  fireEvent.mouseUp(button);
}

describe('Pro NumberField', () => {
  it('renders an editor and toggles its step controls when step changes', () => {
    const { container, rerender } = render(<NumberField />);
    expect(editor()).toHaveValue('');
    expect(stepButton(container, 'plus')).not.toBeInTheDocument();
    rerender(<NumberField step={0.1} min={0.1} />);
    expect(stepButton(container, 'plus')).toBeVisible();
    rerender(<NumberField step={0.01} min={-1} />);
    rerender(<NumberField step={1.1} min={null} />);
    expect(stepButton(container, 'minus')).toBeVisible();
    rerender(<NumberField step={null} min={null} />);
    expect(stepButton(container, 'plus')).not.toBeInTheDocument();
    rerender(<NumberField step={20} min={20} />);
    step(container, 'plus');
    expect(editor()).toHaveValue('20');
  });

  it('reflects controlled numbers, numeric strings and an empty value', () => {
    const { rerender } = render(<NumberField value={18} />);
    expect(editor()).toHaveValue('18');
    ['198', '-1', '1', '12', null].forEach(value => {
      rerender(<NumberField value={value} />);
      expect(editor()).toHaveValue(value ?? '');
    });
  });

  it('renders multiple values with a bounded editing input', () => {
    const { container } = render(<NumberField multiple defaultValue={[5, 8]} step={1} min={5} max={10} />);
    expect(screen.getByText('5')).toBeVisible();
    expect(screen.getByText('8')).toBeVisible();
    expect(container.querySelector('input.c7n-pro-input-number-multiple-input')).toBeInTheDocument();
  });

  it('renders both endpoints of a named range', () => {
    const { container } = render(<NumberField range={['start', 'end']} defaultValue={{ start: 0, end: 4 }} />);
    expect(container.querySelector('.c7n-pro-input-number-range-start')).toHaveValue('0');
    expect(container.querySelector('.c7n-pro-input-number-range-end')).toHaveValue('4');
  });

  it('updates the native readonly state', () => {
    const { rerender } = render(<NumberField />);
    expect(editor()).not.toHaveAttribute('readonly');
    rerender(<NumberField readOnly />);
    expect(editor()).toHaveAttribute('readonly');
  });

  it.each([
    ['plus', { min: 0, max: 10, defaultValue: 5, step: 1 }, '6'],
    ['minus', { min: -10, max: 0, defaultValue: -5, step: 1 }, '-6'],
    ['plus', { step: 3, nonStrictStep: true, defaultValue: 5 }, '8'],
    ['plus', { step: 3, defaultValue: 5 }, '6'],
    ['minus', { min: -0.3, step: 1.1 }, '-0.3'],
  ])('applies its step and limits to the %s control', (direction, props, expected) => {
    const { container } = render(<NumberField {...props} />);
    step(container, direction);
    expect(editor()).toHaveValue(expected);
  });

  it.each([
    [{ step: 1, defaultValue: 5000, formatter: value => value }, '5000'],
    [{ step: 1, defaultValue: 5000 }, '5,000'],
    [{ step: 0.1, defaultValue: 5000.3, formatterOptions: { options: { useGrouping: false } } }, '5000.3'],
  ])('applies the numeric display formatter', (props, expected) => {
    render(<NumberField {...props} />);
    expect(editor()).toHaveValue(expected);
  });

  it('filters letters from typed numbers', () => {
    render(<NumberField step={1.1} min={0.3} max={9} />);
    fireEvent.focus(editor());
    fireEvent.change(editor(), { target: { value: 'a8' } });
    fireEvent.blur(editor());
    expect(editor()).toHaveValue('8');
  });

  it('steps with the arrow keys and retains its value after Enter', () => {
    render(<NumberField step={1} defaultValue={3} />);
    fireEvent.keyDown(editor(), { key: 'ArrowUp', keyCode: 38 });
    fireEvent.keyUp(editor(), { key: 'ArrowUp', keyCode: 38 });
    expect(editor()).toHaveValue('4');
    fireEvent.keyDown(editor(), { key: 'ArrowDown', keyCode: 40 });
    fireEvent.keyUp(editor(), { key: 'ArrowDown', keyCode: 40 });
    expect(editor()).toHaveValue('3');
    fireEvent.keyDown(editor(), { key: 'Enter', keyCode: 13 });
    expect(editor()).toHaveValue('3');
  });

  it('formats the value of the bound DataSet field', () => {
    const dataSet = new DataSet({ autoCreate: true, fields: [{ name: 'age', type: 'number', defaultValue: 10000000, required: true }] });
    render(<NumberField dataSet={dataSet} name="age" />);
    expect(editor()).toHaveAttribute('name', 'age');
    expect(editor()).toHaveValue('10,000,000');
  });
});
