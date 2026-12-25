import React from 'react';
import { render, screen, userEvent } from '../../../tests/helpers/test-utils';
import Popover from '..';

describe('Popover', () => {
  it('should show overlay when trigger is clicked', async () => {
    const user = userEvent.setup();
    render(
      <Popover content="console.log('hello world')" title="code" trigger="click">
        <button type="button">show me your code</button>
      </Popover>,
    );

    expect(screen.queryByText('code', { exact: true })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'show me your code' }));
    expect(await screen.findByText("console.log('hello world')")).toBeVisible();
    const popup = screen.getByText('code', { exact: true }).closest('.c7n-popover');
    expect(popup).toHaveClass('c7n-popover-placement-top');
    expect(popup.innerHTML).toMatchSnapshot();
  });
});
