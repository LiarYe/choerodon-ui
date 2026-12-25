import React from 'react';
import moment from 'moment';
import { fireEvent, render, within } from '../../../tests/helpers/test-utils';
import focusTest from '../../../tests/helpers/focusTest';
import MonthPicker from '..';
import { advance, expectCursorSequence, expectDisabledPicker, getEditor, getPopup, openPicker } from '../../date-picker/__tests__/utils';

describe('Pro MonthPicker', () => {
  focusTest(MonthPicker);

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('updates the formatted control when value changes', () => {
    const { rerender } = render(<MonthPicker value={moment('2020-02-19')} />);
    expect(getEditor()).toHaveValue('2020-02');
    rerender(<MonthPicker value={moment('2021-01-01')} />);
    expect(getEditor()).toHaveValue('2021-01');
  });

  it('does not open when disabled', () => {
    const { rerender } = render(<MonthPicker />);
    rerender(<MonthPicker disabled />);
    expectDisabledPicker();
  });

  it('keeps a visible picker open and ignores months outside its bounds', () => {
    const onChange = jest.fn();
    render(<MonthPicker defaultValue="2021-05" min={moment('2021-02-01')} max={moment('2021-09-01')} onChange={onChange} />);
    openPicker();
    advance(1000);
    expect(getPopup()).toBeVisible();
    const january = within(getPopup()).getByRole('cell', { name: 'Jan' });
    expect(january).toHaveClass('c7n-pro-calendar-disabled');
    fireEvent.click(january);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(within(getPopup()).getByRole('cell', { name: 'Mar' }));
    expect(getEditor()).toHaveValue('2021-03');
    expect(onChange.mock.calls[0][0].format('YYYY-MM')).toBe('2021-03');
  });

  it('highlights the month reached by each navigation key', () => {
    render(<MonthPicker defaultValue="2020-05" />);
    openPicker();
    expectCursorSequence([
      ['ArrowRight', 'Jun'], ['ArrowLeft', 'May'], ['ArrowDown', 'Aug'], ['ArrowUp', 'May'],
      ['End', 'Dec'], ['Home', 'Jan'], ['PageUp', 'Jan'], ['PageDown', 'Jan'],
    ]);
    expect(getEditor()).toHaveValue('2020-05');
  });
});
