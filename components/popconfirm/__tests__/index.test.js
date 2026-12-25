import React from 'react';
import { fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import Popconfirm from '..';

describe('Popconfirm', () => {
  it('reports visibility changes when the trigger toggles', async () => {
    const onVisibleChange = jest.fn();
    render(
      <Popconfirm title="Are you sure you want to delete this task?" okText="Yes" cancelText="No" onVisibleChange={onVisibleChange}>
        <button type="button">Delete</button>
      </Popconfirm>,
    );
    const trigger = screen.getByRole('button', { name: 'Delete' });
    expect(screen.queryByText(/sure you want to delete/)).not.toBeInTheDocument();
    fireEvent.click(trigger);
    expect(await screen.findByText(/sure you want to delete/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Yes' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'No' })).toBeVisible();
    expect(onVisibleChange).toHaveBeenLastCalledWith(true);
    fireEvent.click(trigger);
    expect(onVisibleChange.mock.calls).toEqual([[true], [false]]);
  });

  it('places its overlay above the trigger and handles cancel and confirm', async () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    render(
      <Popconfirm title="Share the code?" okText="Yes" cancelText="No" onCancel={onCancel} onConfirm={onConfirm}>
        <button type="button">Share</button>
      </Popconfirm>,
    );
    const trigger = screen.getByRole('button', { name: 'Share' });
    fireEvent.click(trigger);
    const title = await screen.findByText('Share the code?');
    expect(title.closest('.c7n-popover')).toHaveClass('c7n-popover-placement-top');
    fireEvent.click(screen.getByRole('button', { name: 'No' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole('button', { name: 'Yes' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
