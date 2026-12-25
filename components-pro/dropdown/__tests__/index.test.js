import React from 'react';
import { render, screen, userEvent } from '../../../tests/helpers/test-utils';
import Dropdown from '..';
import Menu from '../../menu';
import Icon from '../../icon';
import Button from '../../button';

const { SubMenu } = Menu;

function renderDropdown(onClick = jest.fn()) {
  const overlay = (
    <Menu onClick={onClick} triggerSubMenuAction="click">
      <Menu.Item key="1">First action</Menu.Item>
      <Menu.Item key="2">Second action</Menu.Item>
      <SubMenu key="sub" title="More actions">
        <Menu.Item key="3">Third action</Menu.Item>
        <Menu.Item key="4">Fourth action</Menu.Item>
      </SubMenu>
    </Menu>
  );
  render(<Dropdown trigger={['click']} overlay={overlay}><Button>Actions <Icon type="arrow_drop_down" /></Button></Dropdown>);
  return screen.getByRole('button', { name: 'Actions' });
}

describe('Dropdown-pro', () => {
  it('renders the requested arrow icon on its trigger', () => {
    expect(renderDropdown().querySelector('.icon-arrow_drop_down')).toBeInTheDocument();
  });

  it('exposes both top-level actions and both submenu actions', async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    const button = renderDropdown(onClick);
    expect(screen.queryByText('First action')).not.toBeInTheDocument();
    await user.click(button);
    expect(await screen.findByText('First action')).toBeVisible();
    expect(screen.getByText('Second action')).toBeVisible();
    expect(screen.queryByText('Third action')).not.toBeInTheDocument();
    await user.click(screen.getByText('More actions'));
    expect(await screen.findByText('Third action')).toBeVisible();
    await user.click(screen.getByText('Fourth action'));
    expect(onClick).toHaveBeenCalledWith(expect.objectContaining({ key: '4' }));
  });
});
