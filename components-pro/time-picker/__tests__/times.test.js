import React from 'react';
import moment from 'moment';
import { render } from '../../../tests/helpers/test-utils';
import focusTest from '../../../tests/helpers/focusTest';
import TimePicker from '..';
import { expectDisabledPicker, getEditor, getSelectedCells, openPicker, pressKey } from '../../date-picker/__tests__/utils';

describe('Pro TimePicker', () => {
  focusTest(TimePicker);

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('updates the formatted control when value changes', () => {
    const { rerender } = render(<TimePicker value={moment('2020-02-20 20:20:19')} />);
    expect(getEditor()).toHaveValue('20:20:19');
    rerender(<TimePicker value={moment('2020-02-21 20:22:18')} />);
    expect(getEditor()).toHaveValue('20:22:18');
  });

  it('moves between time columns and commits the highlighted time on Enter', () => {
    render(<TimePicker defaultValue="20:20:19" />);
    openPicker();
    const selected = () => getSelectedCells().map(cell => Number(cell.textContent));
    expect(selected()).toEqual([20, 20, 19]);
    pressKey('ArrowRight');
    pressKey('ArrowDown');
    expect(selected()).toEqual([20, 21, 19]);
    pressKey('ArrowLeft');
    pressKey('ArrowUp');
    expect(selected()).toEqual([19, 21, 19]);
    pressKey('End');
    expect(selected()).toEqual([23, 21, 19]);
    pressKey('Home');
    expect(selected()).toEqual([0, 21, 19]);
    pressKey('PageDown');
    expect(selected()).toEqual([23, 21, 19]);
    pressKey('PageUp');
    expect(selected()).toEqual([0, 21, 19]);
    expect(getEditor()).toHaveValue('20:20:19');
    pressKey('Enter');
    expect(getEditor()).toHaveValue('00:21:19');
  });

  it('does not open when disabled', () => {
    const { rerender } = render(<TimePicker />);
    rerender(<TimePicker disabled />);
    expectDisabledPicker();
  });
});
