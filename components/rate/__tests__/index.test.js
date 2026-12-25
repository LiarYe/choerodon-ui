import React, { createRef } from 'react';
import { act, render, screen } from '../../../tests/helpers/test-utils';
import Rate from '..';

describe('Rate focus', () => {
  it('focuses the rating group and reports focus through the public ref', () => {
    const ref = createRef();
    const onFocus = jest.fn();
    render(<Rate ref={ref} onFocus={onFocus} />);
    act(() => ref.current.focus());
    expect(screen.getByRole('radiogroup')).toHaveFocus();
    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  it('focuses the rating group automatically when requested', () => {
    const onFocus = jest.fn();
    render(<Rate autoFocus onFocus={onFocus} />);
    expect(screen.getByRole('radiogroup')).toHaveFocus();
    expect(onFocus).toHaveBeenCalledTimes(1);
  });
});
