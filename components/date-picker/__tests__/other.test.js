import React from 'react';
import moment from 'moment';
import { render, screen, within } from '../../../tests/helpers/test-utils';
import DatePicker from '..';

const { MonthPicker, WeekPicker } = DatePicker;
const birthday = moment('2000-01-01', 'YYYY-MM-DD').locale('zh-cn');

describe('MonthPicker and WeekPicker', () => {
  it('updates the selected month in the open calendar', () => {
    const { rerender } = render(<MonthPicker open={false} />);
    rerender(<MonthPicker open value={birthday} />);
    expect(screen.getByRole('textbox')).toHaveValue('2000-01');
    const panel = document.querySelector('.c7n-calendar-month-panel');
    expect(within(panel).getByText('2000')).toBeVisible();
    const selected = panel.querySelector('.c7n-calendar-month-panel-selected-cell');
    expect(selected).toHaveTextContent('一月');
  });

  it('updates the highlighted week in the open calendar', () => {
    const { rerender } = render(<WeekPicker open={false} />);
    rerender(<WeekPicker open value={birthday} />);
    const selected = screen.getByTitle('2000年1月1日');
    expect(selected).toHaveClass('c7n-calendar-selected-date');
    expect(selected.querySelector('.c7n-calendar-selected-day')).toBeInTheDocument();
  });
});
