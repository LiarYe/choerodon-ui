import React, { createRef } from 'react';
import { act, render } from '../../../tests/helpers/test-utils';
import Carousel from '..';

describe('Carousel', () => {
  it('exposes a live innerSlider through the Carousel ref', () => {
    jest.useFakeTimers();
    try {
      const ref = createRef();
      const { container } = render(
        <Carousel ref={ref} infinite={false} useCSS={false}>
          <div>First</div>
          <div>Second</div>
        </Carousel>,
      );
      expect(container.querySelector('.slick-current')).toHaveTextContent('First');
      act(() => {
        ref.current.innerSlider.slickNext();
        jest.advanceTimersByTime(20);
      });
      expect(container.querySelector('.slick-current')).toHaveTextContent('Second');
    } finally {
      jest.useRealTimers();
    }
  });
});
