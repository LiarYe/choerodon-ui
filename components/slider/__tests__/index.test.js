import React from 'react';
import { render, screen, userEvent, waitFor } from '../../../tests/helpers/test-utils';
import Slider from '..';

describe('Slider', () => {
  it('shows the value while the handle is hovered', async () => {
    const user = userEvent.setup();
    render(<Slider defaultValue={30} />);
    const handle = screen.getByRole('slider');
    expect(handle).toHaveAttribute('aria-valuenow', '30');
    expect(screen.queryByText('30')).not.toBeInTheDocument();
    await user.hover(handle);
    const tooltip = (await screen.findByText('30')).closest('.c7n-tooltip');
    expect(tooltip).toHaveClass('c7n-tooltip-placement-top');
    expect(tooltip).not.toHaveClass('c7n-tooltip-hidden');
    await user.unhover(handle);
    await waitFor(() => expect(tooltip).toHaveClass('c7n-tooltip-hidden'));
  });
});
