import React from 'react';
import { fireEvent, render, screen, waitFor } from '../../../tests/helpers/test-utils';
import Dropdown from '..';
import Menu from '../../menu';

const overlay = <Menu><Menu.Item key="action">First action</Menu.Item></Menu>;

function menuButton() {
  return screen.getByRole('button', { name: '' });
}

describe('DropdownButton', () => {
  it('supports a controlled menu and reports hover dismissal', async () => {
    const onVisibleChange = jest.fn();
    const offset = jest.fn(() => [10, 20]);
    const props = { overlay, trigger: ['hover'], disabled: false, onVisibleChange, align: { get offset() { return offset(); } } };
    const { rerender } = render(<Dropdown.Button {...props} visible>Actions</Dropdown.Button>);
    expect(await screen.findByRole('menuitem', { name: 'First action' })).toBeVisible();
    await waitFor(() => expect(offset).toHaveBeenCalled());
    fireEvent.mouseLeave(menuButton());
    await waitFor(() => expect(onVisibleChange).toHaveBeenLastCalledWith(false));
    expect(screen.getByRole('menuitem', { name: 'First action' })).toBeVisible();
    rerender(<Dropdown.Button {...props} visible={false}>Actions</Dropdown.Button>);
    const popup = screen.getByRole('menuitem', { name: 'First action' }).closest('.c7n-dropdown');
    await waitFor(() => expect(popup).toHaveClass('c7n-dropdown-hidden'));
  });

  it('manages visibility internally when visible is omitted', async () => {
    const onVisibleChange = jest.fn();
    render(<Dropdown.Button overlay={overlay} trigger={['click']} onVisibleChange={onVisibleChange}>Actions</Dropdown.Button>);
    expect(screen.queryByRole('menuitem', { name: 'First action' })).not.toBeInTheDocument();
    fireEvent.click(menuButton());
    expect(await screen.findByRole('menuitem', { name: 'First action' })).toBeVisible();
    expect(onVisibleChange).toHaveBeenLastCalledWith(true);
  });
});
