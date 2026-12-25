import React from 'react';
import { act, fireEvent } from '../../../tests/helpers/test-utils';
import mountTest from '../../../tests/helpers/mountTest';
import focusTest from '../../../tests/helpers/focusTest';
import triggerTest from '../../../tests/helpers/triggerPopTest';
import DataSet from '../../data-set';
import ColorPicker from '..';
import { editInput, field, openColorPicker, popup, renderColorPicker } from './test-palette';

mountTest(ColorPicker);
focusTest(ColorPicker);
triggerTest(ColorPicker);

describe('Pro ColorPicker', () => {
  beforeEach(() => jest.useFakeTimers());

  afterEach(() => {
    jest.useRealTimers();
    localStorage.removeItem('color.picker.customized.used');
  });

  it('uses a text editor without a clear control by default and accepts a default color', () => {
    const { container, editor } = renderColorPicker({ defaultValue: '#f1c7f2' });
    expect(editor).toHaveAttribute('type', 'text');
    expect(editor).toHaveValue('#f1c7f2');
    expect(container.querySelector('.c7n-pro-color-picker-clear-button')).not.toBeInTheDocument();
  });

  it('renders the replacement controlled value', () => {
    const onChange = jest.fn();
    const { editor, ref, rerender } = renderColorPicker({ value: '#f1c7f2', onChange });
    expect(editor).toHaveValue('#f1c7f2');
    rerender(<ColorPicker ref={ref} value="#00ff00" onChange={onChange} />);
    expect(editor).toHaveValue('#00ff00');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('does not open or emit changes when read-only', () => {
    const onChange = jest.fn();
    const { editor, ref, rerender } = renderColorPicker({ onChange, defaultValue: '#123456' });
    expect(editor).not.toHaveAttribute('readonly');
    rerender(<ColorPicker ref={ref} readOnly onChange={onChange} />);
    expect(editor).toHaveAttribute('readonly');
    fireEvent.click(editor);
    act(() => jest.advanceTimersByTime(150));
    expect(popup()).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('opens after 150 ms and closes 50 ms after an external focus change', () => {
    const onPopupHiddenChange = jest.fn();
    const { editor, picker } = renderColorPicker({ onPopupHiddenChange });
    const outside = document.body.appendChild(document.createElement('button'));
    try {
      Object.defineProperty(picker.trigger.domNode, 'offsetWidth', { configurable: true, value: 160 });
      act(() => editor.focus());
      act(() => jest.advanceTimersByTime(149));
      expect(popup()).not.toBeInTheDocument();
      act(() => jest.advanceTimersByTime(1));
      expect(field('.c7n-pro-color-picker-popup-body-gradient')).toBeVisible();
      act(() => outside.focus());
      act(() => jest.advanceTimersByTime(49));
      expect(onPopupHiddenChange.mock.calls).toEqual([[false]]);
      act(() => jest.advanceTimersByTime(1));
      expect(onPopupHiddenChange.mock.calls).toEqual([[false], [true]]);
    } finally {
      outside.remove();
    }
  });

  it('commits hue and gradient clicks using their rendered geometry', () => {
    const onChange = jest.fn();
    const { editor } = openColorPicker({ onChange, defaultValue: '#ff0000' });
    field('.hue').parentElement.getBoundingClientRect = () => ({ left: 10, width: 200 });
    fireEvent.click(field('.hue'), { clientX: 110 });
    expect(editor).toHaveValue('#00ffff');
    expect(field('input[name="Hex"]')).toHaveValue('00ffff');
    field('.c7n-pro-color-picker-popup-body-gradient').getBoundingClientRect = () => ({ left: 10, top: 20, width: 200, height: 100 });
    fireEvent.click(field('.c7n-pro-color-picker-popup-body-gradient'), { clientX: 110, clientY: 70 });
    expect(editor).toHaveValue('#3f7f7f');
    expect(onChange.mock.calls).toEqual([
      ['#00ffff', '#ff0000', undefined], ['#3f7f7f', '#00ffff', undefined],
    ]);
  });

  it('updates the preview from a footer edit after the slider has been used', () => {
    const { editor } = openColorPicker({ defaultValue: '#ff0000' });
    fireEvent.mouseDown(field('.c7n-pro-color-picker-popup-footer-slider-pointer'), { button: 0 });
    fireEvent.mouseUp(document);
    const hex = field('input[name="Hex"]');
    act(() => hex.focus());
    editInput(hex, 'ff00ee');
    act(() => hex.blur());
    expect(editor).toHaveValue('#ff00ee');
    expect(field('.c7n-pro-color-picker-popup-footer-color')).toHaveStyle({ background: 'rgb(255, 0, 238)' });
  });

  it('renders the DataSet default color in its named editor', () => {
    const dataSet = new DataSet({
      autoCreate: true,
      fields: [{ name: 'color', type: 'color', defaultValue: '#00ff12', required: true }],
    });
    const { editor } = renderColorPicker({ dataSet, name: 'color' });
    expect(editor).toHaveAttribute('name', 'color');
    expect(editor).toHaveValue('#00ff12');
  });
});
