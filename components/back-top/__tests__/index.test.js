import React from 'react';
import { fireEvent, render, waitFor } from '../../../tests/helpers/test-utils';
import mountTest from '../../../tests/helpers/mountTest';
import BackTop from '..';

describe('BackTop', () => {
  mountTest(BackTop);

  it('scrolls its target to the top and notifies the click handler', async () => {
    const target = document.createElement('div');
    const getTarget = () => target;
    const onClick = jest.fn();

    const { container } = render(<BackTop target={getTarget} visibilityHeight={100} onClick={onClick} />);
    expect(container.querySelector('.c7n-back-top')).not.toBeInTheDocument();

    target.scrollTop = 400;
    fireEvent.scroll(target);

    const backTop = container.querySelector('.c7n-back-top');
    expect(backTop).toBeInTheDocument();
    fireEvent.click(backTop);

    expect(onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(target.scrollTop).toBe(0), { timeout: 1500 });
  });
});
