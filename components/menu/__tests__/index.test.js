import React from 'react';
import { act, fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import Menu from '..';
import Icon from '../../icon';

const { SubMenu } = Menu;
const modes = ['horizontal', 'inline', 'vertical'];
const advance = () => act(() => jest.advanceTimersByTime(1000));

function menu(props) {
  return (
    <Menu {...props}>
      <SubMenu key="1" title="submenu1">
        <Menu.Item key="submenu1">Option 1</Menu.Item>
        <Menu.Item key="submenu2">Option 2</Menu.Item>
      </SubMenu>
      <Menu.Item key="2">menu2</Menu.Item>
    </Menu>
  );
}

describe('Menu', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it.each(modes)('opens default submenu keys in %s mode', mode => {
    render(menu({ mode, defaultOpenKeys: ['1'] }));
    advance();
    expect(screen.getByRole('menuitem', { name: 'Option 1' })).toBeVisible();
  });

  it.each(modes)('follows controlled openKeys in %s mode', mode => {
    const view = openKeys => menu({ mode, openKeys, openTransitionName: '', openAnimation: '' });
    const { rerender } = render(view(['1']));
    advance();
    expect(screen.getByRole('menuitem', { name: 'Option 1' })).toBeVisible();
    rerender(view([]));
    advance();
    expect(screen.getByText('Option 1').closest('.c7n-menu-sub')).toHaveClass('c7n-menu-hidden');
    rerender(view(['1']));
    advance();
    expect(screen.getByRole('menuitem', { name: 'Option 1' })).toBeVisible();
  });

  it('renders a horizontal submenu without an explicit key', () => {
    render(
      <Menu mode="horizontal">
        <SubMenu title="submenu"><Menu.Item key="1">menu1</Menu.Item></SubMenu>
      </Menu>,
    );
    expect(screen.getByText('submenu')).toBeVisible();
  });

  it('keeps the submenu open across inline and vertical mode changes', () => {
    const view = mode => menu({ mode, openKeys: ['1'] });
    const { rerender } = render(view('inline'));
    ['inline', 'vertical', 'inline'].forEach(mode => {
      rerender(view(mode));
      advance();
      expect(screen.getByRole('menuitem', { name: 'Option 1' })).toBeVisible();
    });
  });

  it('opens a collapsed inline submenu on hover even with an unknown default key', () => {
    const view = inlineCollapsed => (
      <Menu defaultOpenKeys={['unknown']} mode="inline" inlineCollapsed={inlineCollapsed}>
        <Menu.Item key="menu1"><Icon type="inbox" /><span>Inbox</span></Menu.Item>
        <SubMenu key="1" title="submenu1"><Menu.Item key="submenu1">Child option</Menu.Item></SubMenu>
      </Menu>
    );
    const { container, rerender } = render(view(false));
    expect(screen.queryByRole('menuitem', { name: 'Child option' })).not.toBeInTheDocument();
    rerender(view(true));
    advance();
    const title = container.querySelector('.c7n-menu-submenu:not(.c7n-menu-submenu-overflowed) .c7n-menu-submenu-title');
    fireEvent.transitionEnd(container.querySelector('.c7n-menu-root'), { propertyName: 'width' });
    fireEvent.mouseEnter(title);
    advance();
    expect(title.parentElement).toHaveClass('c7n-menu-submenu-vertical', 'c7n-menu-submenu-open');
    expect(screen.getByRole('menuitem', { name: 'Child option' })).toBeVisible();
  });

  it.each(modes)('opens and closes a submenu using the trigger for %s mode', mode => {
    render(menu({ mode, openTransitionName: '', openAnimation: '' }));
    const title = screen.getByText('submenu1').closest('.c7n-menu-submenu-title');
    const child = () => screen.queryByRole('menuitem', { name: 'Option 1' });
    expect(child()).not.toBeInTheDocument();
    (mode === 'inline' ? fireEvent.click : fireEvent.mouseEnter)(title);
    advance();
    expect(child()).toBeVisible();
    (mode === 'inline' ? fireEvent.click : fireEvent.mouseLeave)(title);
    advance();
    advance();
    const retained = screen.queryByText('Option 1');
    if (retained) expect(retained.closest('.c7n-menu-sub')).toHaveClass('c7n-menu-hidden');
    expect(title).toHaveAttribute('aria-expanded', 'false');
  });
});
