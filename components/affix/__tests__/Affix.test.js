import React, { createRef } from 'react';
import { fireEvent, render, screen, waitFor } from '../../../tests/helpers/test-utils';
import Affix from '..';

describe('Affix', () => {
  it('fixes content after its scrolling container passes the placeholder and releases it on return', async () => {
    const scrollRef = createRef();
    const onChange = jest.fn();
    const { container, unmount } = render(
      <div ref={scrollRef} style={{ height: 100, overflowY: 'scroll' }}>
        <Affix data-testid="placeholder" target={() => scrollRef.current} offsetTop={4} onChange={onChange}>
          <button type="button">Fixed at the top of container</button>
        </Affix>
      </div>,
    );
    const scrollTarget = scrollRef.current;
    const placeholder = screen.getByTestId('placeholder');
    const fixed = placeholder.firstElementChild;
    const makeRect = top => ({ top, bottom: top + 28, height: 28, left: 0, right: 195, width: 195 });
    jest.spyOn(scrollTarget, 'getBoundingClientRect').mockReturnValue(makeRect(20));
    const measure = jest.spyOn(placeholder, 'getBoundingClientRect').mockImplementation(() => makeRect(70 - scrollTarget.scrollTop));
    try {
      await waitFor(() => expect(measure).toHaveBeenCalled());
      expect(container.querySelector('.c7n-affix')).not.toBeInTheDocument();
      scrollTarget.scrollTop = 100;
      fireEvent.scroll(scrollTarget);
      await waitFor(() => expect(fixed).toHaveClass('c7n-affix'));
      expect(fixed).toHaveStyle({ position: 'fixed', top: '24px', width: '195px' });
      expect(onChange).toHaveBeenLastCalledWith(true);
      scrollTarget.scrollTop = 0;
      fireEvent.scroll(scrollTarget);
      await waitFor(() => expect(fixed).not.toHaveClass('c7n-affix'));
      expect(onChange.mock.calls).toEqual([[true], [false]]);
    } finally {
      unmount();
      jest.restoreAllMocks();
    }
  });
});
