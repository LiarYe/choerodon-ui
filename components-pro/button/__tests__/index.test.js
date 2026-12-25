import React from 'react';
import { render, screen } from '../../../tests/helpers/test-utils';
import ConfigProvider from '../../../components/config-provider';
import Button from '..';
import Icon from '../../icon';

describe('Pro Button', () => {
  it('renders a native button and exposes the type marker', () => {
    render(<Button>Button-Pro</Button>);
    expect(screen.getByRole('button', { name: 'Button-Pro' })).toHaveAttribute('type', 'button');
    expect(Button.__PRO_BUTTON).toBe(true);
  });

  it('spaces two Chinese characters on a raised button and leaves icon labels intact', () => {
    const { rerender } = render(<Button funcType="raised">按钮</Button>);
    const button = () => screen.getByRole('button');
    expect(button()).toHaveTextContent('按钮');
    expect(button()).not.toHaveClass('c7n-pro-btn-two-chinese-chars');
    const withSpacing = children => <ConfigProvider autoInsertSpaceInButton>{children}</ConfigProvider>;
    rerender(withSpacing(<Button funcType="raised">按钮</Button>));
    expect(button()).toHaveTextContent('按 钮');
    rerender(withSpacing(<Button funcType="raised" icon="search">按钮</Button>));
    expect(button()).toHaveTextContent('按钮');
    expect(button()).not.toHaveClass('c7n-pro-btn-two-chinese-chars');
    expect(button().querySelector('.icon-search')).toBeInTheDocument();
    rerender(withSpacing(<Button funcType="raised"><Icon type="search" />按钮</Button>));
    expect(button()).toHaveTextContent('按钮');
    expect(button()).not.toHaveClass('c7n-pro-btn-two-chinese-chars');
    expect(button().querySelector('.icon-search')).toBeInTheDocument();
  });

  it('reflects default, primary and custom colors and the flat variant in its classes', () => {
    const { rerender } = render(<Button>Action</Button>);
    const button = () => screen.getByRole('button', { name: 'Action' });
    expect(button()).toHaveClass('c7n-pro-btn-default');
    rerender(<Button color="default">Action</Button>);
    expect(button()).toHaveClass('c7n-pro-btn-default');
    rerender(<Button color="primary" funcType="flat">Action</Button>);
    expect(button()).toHaveClass('c7n-pro-btn-primary', 'c7n-pro-btn-flat');
    rerender(<Button color="red">Action</Button>);
    expect(button()).toHaveClass('c7n-pro-btn-red');
  });

  it('uses a link when given an href', () => {
    render(<Button target="_blank" href="https://choerodon.github.io/choerodon-ui/">Project</Button>);
    const link = screen.getByRole('link', { name: 'Project' });
    expect(link).toHaveAttribute('href', 'https://choerodon.github.io/choerodon-ui/');
    expect(link).toHaveAttribute('target', '_blank');
  });
});
