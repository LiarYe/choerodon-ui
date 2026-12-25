import React from 'react';
import moment from 'moment';
import { act, fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import DatePicker from '..';
import { setMockDate, resetMockDate } from '../../../tests/helpers/utils';
import { clearInput, openPanel, selectDate } from './utils';
import focusTest from '../../../tests/helpers/focusTest';

const { RangePicker } = DatePicker;

describe('RangePicker', () => {
  focusTest(RangePicker);

  beforeEach(() => {
    setMockDate();
  });

  afterEach(() => {
    resetMockDate();
  });

  it('shows the month panel for a new controlled value', () => {
    const birthday = moment('2000-01-01');
    const { rerender } = render(<RangePicker format="YYYY/MM/DD" showTime open />);
    rerender(<RangePicker format="YYYY/MM/DD" showTime open value={[birthday, birthday]} />);
    expect(screen.getAllByDisplayValue('2000/01/01').length).toBeGreaterThan(0);
    expect(document.querySelector('.c7n-calendar-range-part .c7n-calendar-year-select')).toHaveTextContent('2000');
  });

  it('switches to the month for the selected preset', () => {
    const birthday = moment('2000-01-01');
    render(<RangePicker ranges={{ Birthday: [birthday, birthday] }} format="YYYY/MM/DD" showTime open />);
    fireEvent.click(screen.getByText('Birthday'));
    expect(document.querySelector('.c7n-calendar-range-part .c7n-calendar-year-select')).toHaveTextContent('2000');
  });

  it('highlights the preset range on hover', () => {
    const range = [moment().startOf('month'), moment().endOf('month')];
    render(<RangePicker ranges={{ 'This Month': range }} open />);
    fireEvent.mouseEnter(screen.getByText('This Month'));
    expect(document.querySelectorAll('.c7n-calendar-selected-day')).toHaveLength(2);
  });

  it('reports the initial selection during range editing', () => {
    const onCalendarChange = jest.fn();
    render(<RangePicker onCalendarChange={onCalendarChange} open />);
    selectDate(moment('2017-09-18'), 0);
    expect(onCalendarChange).toHaveBeenCalled();
  });

  it('accepts a new selection after resetting the controlled value to an empty array', () => {
    const birthday = moment('2000-01-01');
    const onCalendarChange = jest.fn();
    const { rerender } = render(<RangePicker open value={[birthday, birthday]} onCalendarChange={onCalendarChange} />);
    rerender(<RangePicker open value={[]} onCalendarChange={onCalendarChange} />);
    fireEvent.click(document.querySelectorAll('.c7n-calendar-cell')[15]);
    expect(onCalendarChange).toHaveBeenCalled();
  });

  it('can select a new range after clearing the input', () => {
    const onChange = jest.fn();
    const { container } = render(<RangePicker open onChange={onChange} />);
    selectDate(moment('2017-09-18'), 0);
    selectDate(moment('2017-09-19'), 0);
    clearInput(container);
    selectDate(moment('2017-09-20'), 0);
    selectDate(moment('2017-09-21'), 0);
    expect(onChange.mock.lastCall[1]).toEqual(['2017-09-20', '2017-09-21']);
  });

  it('restores the committed range after closing a pending hover selection', () => {
    jest.useFakeTimers();
    try {
      const start = moment('2017-09-18');
      const end = moment('2017-09-20');
      const { container } = render(<RangePicker value={[start, end]} />);
      openPanel(container);
      selectDate(moment('2017-09-23'), 0);
      fireEvent.mouseEnter(screen.getByTitle('September 25, 2017'));
      fireEvent.mouseDown(document.body);
      act(() => jest.runOnlyPendingTimers());
      openPanel(container);
      expect(screen.getByTitle('September 19, 2017')).toHaveClass('c7n-calendar-in-range-cell');
    } finally {
      jest.useRealTimers();
    }
  });

  describe('preset range', () => {
    it('static range', () => {
      const range = [moment().subtract(2, 'd'), moment()];
      const format = 'YYYY-MM-DD HH:mm:ss';
      const { container } = render(<RangePicker ranges={{ 'recent two days': range }} format={format} />);
      openPanel(container);
      fireEvent.click(screen.getByText('recent two days'));
      expect(
        container.querySelectorAll('.c7n-calendar-range-picker-input')[0].value,
      ).toBe(range[0].format(format));
      expect(
        container.querySelectorAll('.c7n-calendar-range-picker-input')[1].value,
      ).toBe(range[1].format(format));
    });

    it('function range', () => {
      const range = [moment().subtract(2, 'd'), moment()];
      const format = 'YYYY-MM-DD HH:mm:ss';
      const { container } = render(
        <RangePicker ranges={{ 'recent two days': () => range }} format={format} />,
      );
      openPanel(container);
      fireEvent.click(screen.getByText('recent two days'));
      expect(
        container.querySelectorAll('.c7n-calendar-range-picker-input')[0].value,
      ).toBe(range[0].format(format));
      expect(
        container.querySelectorAll('.c7n-calendar-range-picker-input')[1].value,
      ).toBe(range[1].format(format));
    });
  });

  it('input date manually', () => {
    render(<RangePicker open />);
    const dateString = '2008-12-31';
    const input = document.querySelector('.c7n-calendar-input');
    fireEvent.change(input, { target: { value: dateString } });
    expect(input).toHaveValue(dateString);
  });

  it('triggers onOk when click on preset range', () => {
    const handleOk = jest.fn();
    const range = [moment().subtract(2, 'd'), moment()];
    const { container } = render(<RangePicker ranges={{ 'recent two days': range }} onOk={handleOk} />);
    openPanel(container);
    fireEvent.click(screen.getByText('recent two days'));
    expect(handleOk).toHaveBeenCalledWith(range);
  });

  it('invali end date not throw error', () => {
    const { container } = render(<RangePicker />);
    openPanel(container);
    selectDate(moment('2017-09-18'), 0);
    selectDate(moment('2017-10-18'), 1);
    openPanel(container);
    const input = document.querySelectorAll('.c7n-calendar-input')[1];
    fireEvent.change(input, { target: { value: '2016-01-01' } });
    expect(input).toBeInTheDocument();
  });
});
