import React from 'react';
import Moment from 'moment';
import { fireEvent, render, screen, within } from '../../../tests/helpers/test-utils';
import Calendar from '..';

const february = () => Moment('2018-02-02').locale('en');
const range = end => [february(), Moment(end).locale('en')];

describe('Calendar', () => {
  it('selects the requested day and reports a Moment', () => {
    const onSelect = jest.fn();
    render(<Calendar defaultValue={february()} onSelect={onSelect} />);
    fireEvent.click(screen.getByTitle('February 3, 2018'));
    const [[value]] = onSelect.mock.calls;
    expect(Moment.isMoment(value)).toBe(true);
    expect(value.format('YYYY-MM-DD')).toBe('2018-02-03');
  });

  it('only allows selection within the date range, including both ends', () => {
    const onSelect = jest.fn();
    render(<Calendar onSelect={onSelect} validRange={range('2018-02-18')} defaultValue={february()} />);
    const classes = 'c7n-fullcalendar-disabled-cell';
    ['February 1, 2018', 'February 20, 2018'].forEach(day => {
      const cell = screen.getByTitle(day);
      expect(cell).toHaveClass(classes);
      fireEvent.click(cell);
    });
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTitle('February 2, 2018'));
    fireEvent.click(screen.getByTitle('February 18, 2018'));
    expect(onSelect.mock.calls.map(([value]) => value.format('YYYY-MM-DD'))).toEqual(['2018-02-02', '2018-02-18']);
  });

  it('combines the valid range with a custom disabledDate predicate', () => {
    render(<Calendar validRange={range('2018-02-18')} defaultValue={february()} disabledDate={date => date.date() === 8} />);
    expect(screen.getByTitle('February 8, 2018')).toHaveClass('c7n-fullcalendar-disabled-cell');
    expect(screen.getByTitle('February 9, 2018')).not.toHaveClass('c7n-fullcalendar-disabled-cell');
    expect(screen.getByTitle('February 20, 2018')).toHaveClass('c7n-fullcalendar-disabled-cell');
  });

  it('disables months outside the selected range in year mode', () => {
    const onSelect = jest.fn();
    render(<Calendar mode="year" onSelect={onSelect} validRange={range('2018-05-18')} defaultValue={february()} />);
    const disabled = 'c7n-fullcalendar-month-panel-cell-disabled';
    expect(screen.getByTitle('Jan')).toHaveClass(disabled);
    expect(screen.getByTitle('Feb')).not.toHaveClass(disabled);
    expect(screen.getByTitle('Jun')).toHaveClass(disabled);
    fireEvent.click(screen.getByTitle('Jan'));
    fireEvent.click(screen.getByTitle('Mar'));
    expect(onSelect.mock.calls.map(([value]) => value.format('YYYY-MM'))).toEqual(['2018-03']);
  });

  it('offers only valid years and filters months after picking a year', async () => {
    const validRange = [Moment('2017-02-02'), Moment('2018-05-18')];
    const { container } = render(<Calendar validRange={validRange} defaultValue={february()} />);
    const items = menu => Array.from(menu.querySelectorAll('.c7n-select-dropdown-menu-item'), item => item.textContent);
    const yearSelect = container.querySelector('.c7n-fullcalendar-year-select');
    fireEvent.click(yearSelect.querySelector('.c7n-select-selection'));
    const year = await screen.findByText('2017');
    expect(items(year.closest('ul'))).toEqual(['2017', '2018']);
    fireEvent.click(year);
    const monthSelect = container.querySelector('.c7n-fullcalendar-month-select');
    fireEvent.click(monthSelect.querySelector('.c7n-select-selection'));
    const lastMonth = await screen.findByText('Dec');
    expect(items(lastMonth.closest('ul'))).toEqual(['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
  });

  it('changes the displayed calendar when the mode prop changes', () => {
    const value = february();
    const { rerender } = render(<Calendar defaultValue={value} />);
    expect(screen.getByTitle('February 2, 2018')).toBeVisible();
    rerender(<Calendar defaultValue={value} mode="year" />);
    expect(screen.getByTitle('Jan')).toBeVisible();
    expect(screen.queryByTitle('February 2, 2018')).not.toBeInTheDocument();
  });

  it('switches modes with the month radio and reports the new mode', () => {
    const onPanelChange = jest.fn();
    const { container } = render(<Calendar mode="year" onPanelChange={onPanelChange} defaultValue={february()} />);
    const header = container.querySelector('.c7n-fullcalendar-header');
    const radios = within(header).getAllByRole('radio');
    expect(radios[1]).toBeChecked();
    fireEvent.click(radios[0]);
    expect(screen.getByTitle('February 2, 2018')).toBeVisible();
    expect(onPanelChange).toHaveBeenCalledTimes(1);
    expect(onPanelChange).toHaveBeenCalledWith(expect.anything(), 'month');
  });
});
