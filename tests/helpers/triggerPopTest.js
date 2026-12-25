import React from 'react';
import { act, fireEvent, render } from './test-utils';

// eslint-disable-next-line jest/no-export -- Shared helper, outside Jest's suite pattern.
export default function triggerPopTest(Component) {
  describe('Trigger Pop Test', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('the configured click action opens the popup', () => {
      const handlePopupChange = jest.fn();
      const { container } = render(<Component onPopupHiddenChange={handlePopupChange} />);
      expect(handlePopupChange).not.toHaveBeenCalled();
      fireEvent.click(container.querySelector('input'));
      act(() => jest.runOnlyPendingTimers());
      expect(handlePopupChange).toHaveBeenCalledWith(false);
    });

    it('the Popup change can not trigger when the property readonly is true', () => {
      const handlePopupChange = jest.fn();
      const { container } = render(<Component readOnly onPopupHiddenChange={handlePopupChange} />);

      fireEvent.click(container.querySelector('input'));
      act(() => jest.runOnlyPendingTimers());
      expect(handlePopupChange).not.toHaveBeenCalled();
    });
  });
}
