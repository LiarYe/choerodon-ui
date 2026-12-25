import React from 'react';
import moment from 'moment';
import { fireEvent, render, within } from '../../../tests/helpers/test-utils';
import MonthPicker from '..';
import { advance, getPicker, getPopup, setPickerSize } from '../../date-picker/__tests__/utils';

describe('month picker popup visibility monitoring', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it.each([
    ['detached, zero size', false, 0, true],
    ['detached, visible size', false, 120, true],
    ['attached, zero size', true, 0, true],
    ['attached, visible size', true, 120, false],
  ])('%s', (name, attached, width, closes) => {
    const container = document.createElement('div');
    if (attached) document.body.appendChild(container);
    const onPopupHiddenChange = jest.fn();
    const { unmount } = render(<MonthPicker min={moment('2021-01-01')} onPopupHiddenChange={onPopupHiddenChange} />, { container });
    try {
      const editor = within(container).getByRole('textbox');
      setPickerSize(editor, width);
      expect(editor.isConnected).toBe(attached);

      fireEvent.click(getPicker(editor));
      advance(1000);
      expect(onPopupHiddenChange).not.toHaveBeenCalled();

      fireEvent.focus(editor);
      advance(149);
      expect(onPopupHiddenChange).not.toHaveBeenCalled();
      advance(1);
      expect(getPopup()).toBeVisible();
      expect(onPopupHiddenChange.mock.calls).toEqual([[false]]);

      advance(499);
      expect(onPopupHiddenChange.mock.calls).toEqual([[false]]);
      advance(1);
      expect(onPopupHiddenChange.mock.calls).toEqual(closes ? [[false], [true]] : [[false]]);
      advance(1000);
      if (closes) {
        const popup = getPopup();
        if (popup) expect(popup).not.toBeVisible();
      } else {
        expect(getPopup()).toBeVisible();
      }
    } finally {
      unmount();
      container.remove();
      jest.clearAllTimers();
    }
  });
});
