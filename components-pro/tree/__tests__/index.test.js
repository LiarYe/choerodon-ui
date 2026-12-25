import React from 'react';
import { fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import TreeTest from './TreeTest';

describe('Tree-pro', () => {
  it('renders the selection count and root checkbox', () => {
    render(<TreeTest />);
    expect(screen.getByDisplayValue('0')).toBeInTheDocument();
    expect(document.querySelector('.c7n-tree-checkbox')).toBeInTheDocument();
  });

  it('updates the visible count when the root node is selected', () => {
    render(<TreeTest />);
    fireEvent.click(screen.getByText('组织架构'));
    expect(screen.getByDisplayValue('1')).toBeInTheDocument();
  });

  it('reveals all three descendants when the root is expanded', async () => {
    render(<TreeTest />);
    const root = screen.getByText('组织架构').closest('.c7n-tree-treenode');
    expect(root).toHaveClass('c7n-tree-treenode-switcher-close');
    fireEvent.click(root.querySelector('.c7n-tree-switcher'));
    expect(await screen.findByText('员工管理(react)')).toBeVisible();
    expect(screen.getByText('组织管理')).toBeVisible();
    expect(screen.getByText('公司管理(react)')).toBeVisible();
  });
});
