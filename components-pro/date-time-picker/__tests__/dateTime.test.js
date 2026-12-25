import React from 'react';
import moment from 'moment';
import { render } from '../../../tests/helpers/test-utils';
import focusTest from '../../../tests/helpers/focusTest';
import DataSet from '../../data-set';
import DateTimePicker from '..';
import { expectCursorSequence, expectDisabledPicker, getEditor, openPicker } from '../../date-picker/__tests__/utils';

describe('Pro DateTimePicker', () => {
  focusTest(DateTimePicker);

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('updates the formatted control when value changes', () => {
    const { rerender } = render(<DateTimePicker value={moment('2020-02-19')} />);
    expect(getEditor()).toHaveValue('2020-02-19 00:00:00');
    rerender(<DateTimePicker value={moment('2021-01-01 19:19:19')} />);
    expect(getEditor()).toHaveValue('2021-01-01 19:19:19');
  });

  it('does not open when disabled', () => {
    const { rerender } = render(<DateTimePicker />);
    rerender(<DateTimePicker disabled />);
    expectDisabledPicker();
  });

  it('moves the highlighted day right without committing its date or time', () => {
    render(<DateTimePicker defaultValue="2020-01-22 19:19:19" />);
    openPicker();
    expectCursorSequence([['ArrowRight', '23']]);
    expect(getEditor()).toHaveValue('2020-01-22 19:19:19');
  });

  it('formats the bound DataSet datetime', () => {
    const dataSet = new DataSet({
      data: [{ creationTime: '2020-01-22 19:19:19' }],
      fields: [{ name: 'creationTime', type: 'dateTime' }],
    });
    render(<DateTimePicker dataSet={dataSet} name="creationTime" />);
    expect(getEditor()).toHaveValue('2020-01-22 19:19:19');
  });
});
