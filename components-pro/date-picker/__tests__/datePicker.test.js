import React from 'react';
import moment from 'moment';
import { fireEvent, render, screen, within } from '../../../tests/helpers/test-utils';
import focusTest from '../../../tests/helpers/focusTest';
import triggerPopTest from '../../../tests/helpers/triggerPopTest';
import DataSet from '../../data-set';
import DatePicker from '..';
import { expectCursorSequence, getEditor, getPicker, getPopup, openPicker, pressKey } from './utils';

describe('Pro DatePicker', () => {
  focusTest(DatePicker);
  triggerPopTest(DatePicker);

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('formats its date and switches to the multiple-value presentation', () => {
    const { rerender } = render(<DatePicker defaultValue="2020-02-10 18:18:18" />);
    expect(getEditor()).toHaveValue('2020-02-10');
    rerender(<DatePicker multiple defaultValue="2020-02-10 18:18:18" />);
    expect(getPicker(getEditor())).toHaveClass('c7n-pro-calendar-picker-multiple');
  });

  it('renders named endpoints from a DataSet object range', () => {
    const dataSet = new DataSet({
      autoCreate: true,
      fields: [{
        name: 'date', type: 'date', range: ['start', 'end'],
        defaultValue: { start: '1984-11-22', end: '2020-02-09' },
      }],
    });
    const { container } = render(<DatePicker name="date" dataSet={dataSet} />);
    expect(container.querySelector('input[name="date"]')).toBeInTheDocument();
    expect(container.querySelector('.c7n-pro-calendar-picker-range-start')).toHaveValue('1984-11-22');
    expect(container.querySelector('.c7n-pro-calendar-picker-range-end')).toHaveValue('2020-02-09');
  });

  it('changes the displayed calendar without committing until a date is selected', () => {
    const onChange = jest.fn();
    render(<DatePicker defaultValue="2020-02-10" onChange={onChange} />);
    openPicker();
    fireEvent.click(getPopup().querySelector('.c7n-pro-calendar-next-year'));
    expect(getPopup().querySelector('.c7n-pro-calendar-header')).toHaveTextContent('2021');
    fireEvent.click(getPopup().querySelector('.c7n-pro-calendar-next-month'));
    expect(onChange).not.toHaveBeenCalled();
    const day = within(getPopup()).getAllByRole('cell', { name: '15' })
      .find(cell => !cell.matches('.c7n-pro-calendar-old, .c7n-pro-calendar-new'));
    fireEvent.click(day);
    expect(getEditor()).toHaveValue('2021-03-15');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('moves the highlighted date by keyboard and commits it with Enter', () => {
    render(<DatePicker defaultValue="2020-02-10" />);
    openPicker();
    expectCursorSequence([
      ['ArrowRight', '11'], ['ArrowLeft', '10'], ['ArrowDown', '17'], ['ArrowUp', '10'],
      ['End', '29'], ['Home', '1'], ['PageUp', '1'], ['PageDown', '1'],
    ]);
    expect(getEditor()).toHaveValue('2020-02-10');
    pressKey('Enter');
    expect(getEditor()).toHaveValue('2020-02-01');
  });

  it('opens on Space and dismisses on Escape without committing', () => {
    const onChange = jest.fn();
    const onPopupHiddenChange = jest.fn();
    render(<DatePicker defaultValue="2020-02-10" onChange={onChange} onPopupHiddenChange={onPopupHiddenChange} />);
    pressKey(' ');
    expect(getPopup()).toBeVisible();
    pressKey('Tab');
    expect(getEditor()).toHaveValue('2020-02-10');
    pressKey('Escape');
    expect(onPopupHiddenChange.mock.calls).toEqual([[false], [true]]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    ['month', 'Mar', 'May'],
    ['year', '2021', '2019'],
    ['dateTime', '15', '1'],
  ])('marks calendar cells outside the %s bounds', (mode, valid, invalid) => {
    render(<DatePicker mode={mode} defaultValue={moment('2021-03-15')} min={moment('2021-03-10')} max={moment('2021-04-10')} />);
    openPicker();
    const panel = within(getPopup());
    expect(panel.getAllByRole('cell', { name: valid })[0]).not.toHaveClass('c7n-pro-calendar-disabled');
    expect(panel.getAllByRole('cell', { name: invalid })[0]).toHaveClass('c7n-pro-calendar-disabled');
  });

  it('opens in day mode for a decade value and lets users navigate to bounded decades', () => {
    render(<DatePicker mode="decade" defaultValue={moment('2020-02-10')} min={moment('2019-02-10')} max={moment('2021-02-10')} />);
    pressKey(' ');
    expect(getPopup()).toHaveClass('c7n-pro-calendar-picker-popup-date');
    fireEvent.click(within(getPopup()).getByText(/2020/));
    fireEvent.click(within(getPopup()).getByText(/2020\s*-\s*2029/));
    const panel = within(getPopup());
    expect(panel.getByRole('cell', { name: '2020-2029' })).not.toHaveClass('c7n-pro-calendar-disabled');
    expect(panel.getByRole('cell', { name: '2030-2039' })).toHaveClass('c7n-pro-calendar-disabled');
  });

  it('adds a month to a bounded multiple picker with Enter', () => {
    jest.setSystemTime(moment('2020-02-15 12:00').toDate());
    const onChange = jest.fn();
    render(<DatePicker mode="month" multiple defaultValue={['2020-02']} min={moment('2019-02-10')} max={moment('2021-02-10')} onChange={onChange} />);
    openPicker();
    pressKey('ArrowRight');
    pressKey('Enter');
    expect(onChange.mock.calls[0][0].map(value => value.format('YYYY-MM'))).toEqual(['2020-02', '2020-03']);
    expect(screen.getByText('2020-03')).toBeVisible();
  });

  it('renders a read-only editor and a custom popup footer', () => {
    const { rerender } = render(<DatePicker readOnly />);
    expect(getEditor()).toHaveAttribute('readonly');
    rerender(<DatePicker renderExtraFooter={() => 'Extra footer'} />);
    openPicker();
    expect(within(getPopup()).getByText('Extra footer')).toBeVisible();
  });
});
