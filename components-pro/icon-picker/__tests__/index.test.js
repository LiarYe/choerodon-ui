import React from 'react';
import { act, fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import IconPicker from '..';
import IconItem from '../IconItem';
import IconPickerTest from './IconPicker';
import mountTest from '../../../tests/helpers/mountTest';
import focusTest from '../../../tests/helpers/focusTest';
import triggerPopTest from '../../../tests/helpers/triggerPopTest';

mountTest(IconPicker);
mountTest(IconPickerTest);
focusTest(IconPicker);
triggerPopTest(IconPicker);

const icons = ['add', 'cancel', 'check', 'close', 'edit', 'help', 'home'];
const input = () => screen.getByRole('textbox');
const highlighted = () => document.querySelector('.c7n-pro-icon-picker-item-selected');

const press = async (key, keyCode, delay = 0) => {
  await act(async () => {
    fireEvent.keyDown(input(), { key, keyCode });
    jest.advanceTimersByTime(delay);
  });
};

describe('Pro IconPicker', () => {
  it('starts empty and renders a controlled value after an update', () => {
    const { rerender } = render(<IconPicker icons={icons} />);
    expect(input()).toHaveValue('');
    rerender(<IconPicker icons={icons} value="add" />);
    expect(input()).toHaveValue('add');
  });

  it('selects an icon by clicking it and uses the configured font', () => {
    const onChange = jest.fn();
    const { container } = render(<IconPicker icons={['clubs']} customFontName="c7ntest1" onChange={onChange} />);
    fireEvent.click(input());
    const option = screen.getByText('clubs');
    expect(option.closest('li').querySelector('i')).toHaveClass('c7ntest1');
    fireEvent.click(option);
    expect(onChange).toHaveBeenCalledWith('clubs', undefined, undefined);
    expect(input()).toHaveValue('clubs');
    expect(container.querySelector('i.c7ntest1.icon-clubs')).toBeInTheDocument();
  });

  it.each([
    ['ArrowRight', 39, 'add', 'cancel'],
    ['ArrowLeft', 37, 'cancel', 'add'],
    ['ArrowDown', 40, 'add', 'help'],
    ['ArrowUp', 38, 'help', 'add'],
    ['End', 35, 'add', 'home'],
    ['Home', 36, 'home', 'add'],
  ])('opens with Space, navigates with %s, and commits with Enter', async (key, code, initial, label) => {
    jest.useFakeTimers();
    try {
      const onChange = jest.fn();
      render(<IconPicker icons={icons} defaultValue={initial} onChange={onChange} />);
      act(() => input().focus());
      await press(' ', 32, 150);
      expect(highlighted()).toHaveTextContent(initial);
      await press(key, code);
      await press('Enter', 13);
      expect(onChange).toHaveBeenCalledWith(label, initial, undefined);
      expect(input()).toHaveValue(label);
    } finally {
      jest.useRealTimers();
    }
  });

  it.each([['Tab', 9], ['Escape', 27]])('closes with %s without changing the value', async (key, code) => {
    jest.useFakeTimers();
    try {
      const onPopupHiddenChange = jest.fn();
      render(<IconPicker icons={icons} onPopupHiddenChange={onPopupHiddenChange} />);
      await press(' ', 32, 150);
      expect(onPopupHiddenChange).toHaveBeenLastCalledWith(false);
      await press(key, code, 200);
      expect(onPopupHiddenChange).toHaveBeenLastCalledWith(true);
      expect(input()).toHaveValue('');
    } finally {
      jest.useRealTimers();
    }
  });

  it('navigates pages with PageDown and PageUp', async () => {
    jest.useFakeTimers();
    try {
      render(<IconPicker icons={icons} pageSize={5} />);
      await press(' ', 32, 150);
      await press('PageDown', 34);
      expect(highlighted()).toHaveTextContent('help');
      await press('PageUp', 33);
      await press('Enter', 13);
      expect(input()).toHaveValue('add');
    } finally {
      jest.useRealTimers();
    }
  });

  it('loads a DataSet value and stays closed in read-only mode', () => {
    const { rerender } = render(<IconPickerTest />);
    expect(input()).toHaveValue('cancel');
    const onPopupHiddenChange = jest.fn();
    rerender(<IconPicker icons={icons} readOnly onPopupHiddenChange={onPopupHiddenChange} />);
    expect(input()).toHaveAttribute('readonly');
    fireEvent.click(input());
    fireEvent.keyDown(input(), { key: ' ', keyCode: 32 });
    expect(onPopupHiddenChange).not.toHaveBeenCalled();
  });

  it('renders and selects an active IconItem', () => {
    const onSelect = jest.fn();
    render(<IconItem prefixCls="icons" type="add" active onSelect={onSelect} />);
    expect(screen.getByText('add').closest('li')).toHaveClass('icons-item-selected');
    fireEvent.click(screen.getByText('add'));
    expect(onSelect).toHaveBeenCalledWith('add');
  });
});
