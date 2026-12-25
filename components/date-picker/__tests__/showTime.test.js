import React from 'react';
import { fireEvent, render } from '../../../tests/helpers/test-utils';
import DatePicker from '..';

const { RangePicker } = DatePicker;

describe('DatePicker with showTime', () => {
  it('should trigger onChange when select value', () => {
    const onChangeFn = jest.fn();
    const onOpenChangeFn = jest.fn();
    render(
      <DatePicker showTime open onChange={onChangeFn} onOpenChange={onOpenChangeFn} />,
    );

    fireEvent.click(document.querySelectorAll('.c7n-calendar-date')[0]);
    expect(onChangeFn).toHaveBeenCalled();
    expect(onOpenChangeFn).not.toHaveBeenCalled();
  });

  it('should trigger onOk when press ok button', () => {
    const onOkFn = jest.fn();
    const onOpenChangeFn = jest.fn();
    const onChangeFn = jest.fn();

    render(
      <DatePicker
        showTime
        open
        onChange={onChangeFn}
        onOk={onOkFn}
        onOpenChange={onOpenChangeFn}
      />,
    );

    fireEvent.click(document.querySelector('.c7n-calendar-ok-btn'));
    expect(onOkFn).toHaveBeenCalled();
    expect(onOpenChangeFn).toHaveBeenCalledWith(false);
    expect(onChangeFn).not.toHaveBeenCalled();
  });

  it('should trigger onChange when click Now link', () => {
    const onOpenChangeFn = jest.fn();
    const onChangeFn = jest.fn();

    render(
      <DatePicker showTime open onChange={onChangeFn} onOpenChange={onOpenChangeFn} />,
    );

    fireEvent.click(document.querySelector('.c7n-calendar-today-btn'));
    expect(onOpenChangeFn).toHaveBeenCalledWith(false);
    expect(onChangeFn).toHaveBeenCalled();
  });

  it('should have correct className when use12Hours is true', () => {
    render(<DatePicker showTime={{ use12Hours: true }} open />);
    expect(document.querySelectorAll('.c7n-calendar-time-picker-column-4').length).toBe(0);
    fireEvent.click(document.querySelectorAll('.c7n-calendar-time-picker-btn')[0]);
    expect(document.querySelectorAll('.c7n-calendar-time-picker-column-4').length).toBe(1);
  });
});

describe('RangePicker with showTime', () => {
  it('should trigger onChange when select value', () => {
    const onChangeFn = jest.fn();
    const onOpenChangeFn = jest.fn();
    render(
      <RangePicker showTime open onChange={onChangeFn} onOpenChange={onOpenChangeFn} />,
    );

    expect(
      document.querySelector('.c7n-calendar-time-picker-btn').classList.contains('c7n-calendar-time-picker-btn-disabled'),
    ).toBe(true);
    expect(
      document.querySelector('.c7n-calendar-ok-btn').classList.contains('c7n-calendar-ok-btn-disabled'),
    ).toBe(true);
    fireEvent.click(document.querySelectorAll('.c7n-calendar-date')[10]);
    fireEvent.click(document.querySelectorAll('.c7n-calendar-date')[11]);
    expect(
      document.querySelector('.c7n-calendar-time-picker-btn').classList.contains('c7n-calendar-time-picker-btn-disabled'),
    ).toBe(false);
    expect(
      document.querySelector('.c7n-calendar-ok-btn').classList.contains('c7n-calendar-ok-btn-disabled'),
    ).toBe(false);
    expect(onChangeFn).toHaveBeenCalled();
    expect(onOpenChangeFn).not.toHaveBeenCalled();
  });

  it('should trigger onOk when press ok button', () => {
    const onOkFn = jest.fn();
    const onChangeFn = jest.fn();
    const onOpenChangeFn = jest.fn();
    render(
      <RangePicker
        showTime
        open
        onOk={onOkFn}
        onChange={onChangeFn}
        onOpenChange={onOpenChangeFn}
      />,
    );

    fireEvent.click(document.querySelectorAll('.c7n-calendar-date')[10]);
    fireEvent.click(document.querySelectorAll('.c7n-calendar-date')[11]);
    onChangeFn.mockClear();
    fireEvent.click(document.querySelector('.c7n-calendar-ok-btn'));
    expect(onOkFn).toHaveBeenCalled();
    expect(onOpenChangeFn).toHaveBeenCalledWith(false);
    expect(onChangeFn).not.toHaveBeenCalled();
  });
});
