import React, { createRef } from 'react';
import { act, render } from './test-utils';

// eslint-disable-next-line jest/no-export -- Shared helper, outside Jest's suite pattern.
export default function focusTest(Component) {
  describe('focus and blur', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('focus() and onFocus', () => {
      const handleFocus = jest.fn();
      const ref = createRef();
      const { container } = render(<Component ref={ref} onFocus={handleFocus} />);
      act(() => {
        ref.current.focus();
        jest.runOnlyPendingTimers();
      });
      expect(container).toContainElement(document.activeElement);
      expect(handleFocus).toHaveBeenCalled();
    });

    it('blur() and onBlur', () => {
      const handleBlur = jest.fn();
      const ref = createRef();
      const { container } = render(<Component ref={ref} onBlur={handleBlur} />);
      act(() => {
        ref.current.focus();
        jest.runOnlyPendingTimers();
      });
      expect(container).toContainElement(document.activeElement);
      act(() => {
        ref.current.blur();
        jest.runOnlyPendingTimers();
      });
      expect(container).not.toContainElement(document.activeElement);
      expect(handleBlur).toHaveBeenCalled();
    });

    it('autoFocus', () => {
      const handleFocus = jest.fn();
      const { container } = render(<Component autoFocus onFocus={handleFocus} />);
      act(() => jest.runOnlyPendingTimers());
      expect(container).toContainElement(document.activeElement);
      expect(handleFocus).toHaveBeenCalled();
    });
  });
}
