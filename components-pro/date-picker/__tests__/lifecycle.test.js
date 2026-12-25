import React, { createRef } from 'react';
import { act, render } from '../../../tests/helpers/test-utils';
import DatePicker from '../DatePicker';
import Form from '../../form';

it('unregisters from its Form and cancels scheduled work when removed', () => {
  jest.useFakeTimers();
  const formRef = createRef();
  const pickerRef = createRef();
  const { rerender, unmount } = render(
    <Form ref={formRef}><DatePicker ref={pickerRef} name="date" wait={100} waitType="debounce" /></Form>,
  );
  const picker = pickerRef.current;
  // These disposers own debounce and MobX work that may outlive the DOM.
  const cancelChange = jest.spyOn(picker.handleChangeWait, 'cancel');
  const cancelWarning = jest.spyOn(picker.showLengthExceedWarningDeb, 'cancel');
  const dispose = jest.spyOn(picker, 'disposer');
  const cursorTimeout = jest.fn();
  picker.timeID = window.setTimeout(cursorTimeout, 200);
  try {
    expect(formRef.current.getFields()).toContain(picker);
    rerender(<Form ref={formRef} />);
    expect(pickerRef.current).toBeNull();
    expect(formRef.current.getFields()).not.toContain(picker);
    expect(cancelChange).toHaveBeenCalledTimes(1);
    expect(cancelWarning).toHaveBeenCalledTimes(1);
    expect(dispose).toHaveBeenCalledTimes(1);
    act(() => jest.advanceTimersByTime(200));
    expect(cursorTimeout).not.toHaveBeenCalled();
  } finally {
    unmount();
    jest.restoreAllMocks();
    jest.useRealTimers();
  }
});
