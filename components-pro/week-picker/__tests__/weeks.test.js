import React from 'react';
import moment from 'moment';
import { render } from '../../../tests/helpers/test-utils';
import focusTest from '../../../tests/helpers/focusTest';
import WeekPicker from '..';
import { expectDisabledPicker, getEditor, getPopup, openPicker, pressKey } from '../../date-picker/__tests__/utils';

describe('Pro WeekPicker', () => {
  focusTest(WeekPicker);

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('updates the formatted control when value changes', () => {
    const { rerender } = render(<WeekPicker value={moment('2020-02-19')} />);
    expect(getEditor()).toHaveValue('2020-8th');
    rerender(<WeekPicker value={moment('2020-02-26')} />);
    expect(getEditor()).toHaveValue('2020-9th');
  });

  it('does not open when disabled', () => {
    const { rerender } = render(<WeekPicker />);
    rerender(<WeekPicker disabled />);
    expectDisabledPicker();
  });

  it('moves the active week one month right and back without changing the input', () => {
    render(<WeekPicker defaultValue={moment('2020-02-19')} />);
    openPicker();
    const activeWeek = () => getPopup().querySelector('.c7n-pro-calendar-week-cell.c7n-pro-calendar-selected');
    expect(activeWeek()).toHaveTextContent('W8');
    pressKey('ArrowRight');
    expect(activeWeek()).toHaveTextContent('W12');
    pressKey('ArrowLeft');
    expect(activeWeek()).toHaveTextContent('W8');
    expect(getEditor()).toHaveValue('2020-8th');
  });
});
