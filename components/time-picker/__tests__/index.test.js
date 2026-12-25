import React from 'react';
import { render, screen, userEvent } from '../../../tests/helpers/test-utils';
import TimePicker from '..';
import focusTest from '../../../tests/helpers/focusTest';

describe('TimePicker', () => {
  focusTest(TimePicker);

  it('renders a usable addon in the open panel', async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    const addon = () => <button type="button" onClick={onClick}>Ok</button>;
    render(<TimePicker addon={addon} />);
    expect(screen.queryByRole('button', { name: 'Ok' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('textbox'));
    const button = await screen.findByRole('button', { name: 'Ok' });
    expect(button.closest('.c7n-time-picker-panel-addon')).toMatchSnapshot();
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
