import React from 'react';
import moment from 'moment';
import { render } from '../../../tests/helpers/test-utils';
import focusTest from '../../../tests/helpers/focusTest';
import triggerPopTest from '../../../tests/helpers/triggerPopTest';
import YearPicker from '..';
import { expectCursorSequence, getEditor, openPicker, pressKey } from '../../date-picker/__tests__/utils';

describe('Pro YearPicker', () => {
  focusTest(YearPicker);
  triggerPopTest(YearPicker);

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('updates the formatted control when value changes', () => {
    const { rerender } = render(<YearPicker value={moment('2020-02-20')} />);
    expect(getEditor()).toHaveValue('2020');
    rerender(<YearPicker value={moment('2021-02-20')} />);
    expect(getEditor()).toHaveValue('2021');
  });

  it('navigates years within and across decades and commits on Enter', () => {
    render(<YearPicker defaultValue="2022" />);
    openPicker();
    expectCursorSequence([
      ['ArrowRight', '2023'], ['ArrowLeft', '2022'], ['ArrowDown', '2025'], ['ArrowUp', '2022'],
      ['End', '2029'], ['Home', '2020'], ['PageUp', '2010'], ['PageDown', '2020'],
    ]);
    expect(getEditor()).toHaveValue('2022');
    pressKey('Enter');
    expect(getEditor()).toHaveValue('2020');
  });
});
