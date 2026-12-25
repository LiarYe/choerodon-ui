import React from 'react';
import { render, screen, userEvent } from '../../../tests/helpers/test-utils';
import Checkbox from '..';

describe('Checkbox.Group', () => {
  it('reports which options are checked after each selection', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<Checkbox.Group options={['Apple', 'Pear', 'Orange']} onChange={onChange} />);
    for (const [name, checked] of [
      ['Apple', ['Apple']], ['Pear', ['Apple', 'Pear']],
      ['Orange', ['Apple', 'Pear', 'Orange']], ['Pear', ['Apple', 'Orange']],
    ]) {
      // Each click operates on the selection left by the previous click.
      // eslint-disable-next-line no-await-in-loop
      await user.click(screen.getByRole('checkbox', { name }));
      expect(onChange).toHaveBeenLastCalledWith(checked);
    }
    expect(screen.getByRole('checkbox', { name: 'Pear' })).not.toBeChecked();
    expect(onChange).toHaveBeenCalledTimes(4);
  });

  it('does not select any option in a disabled group', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<Checkbox.Group disabled options={['Apple', 'Pear']} onChange={onChange} />);
    for (const option of screen.getAllByRole('checkbox')) {
      expect(option).toBeDisabled();
      // The same user controls each click in order.
      // eslint-disable-next-line no-await-in-loop
      await user.click(option);
      expect(option).not.toBeChecked();
    }
    expect(onChange).not.toHaveBeenCalled();
  });

  it('allows an enabled option while ignoring a disabled option', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<Checkbox.Group options={['Apple', { label: 'Orange', value: 'Orange', disabled: true }]} onChange={onChange} />);
    await user.click(screen.getByRole('checkbox', { name: 'Apple' }));
    await user.click(screen.getByRole('checkbox', { name: 'Orange' }));
    expect(onChange.mock.calls).toEqual([[['Apple']]]);
    expect(screen.getByRole('checkbox', { name: 'Orange' })).toBeDisabled();
  });
});
