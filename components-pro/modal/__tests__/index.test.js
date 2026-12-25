import React from 'react';
import { render, screen, userEvent, waitFor } from '../../../tests/helpers/test-utils';
import mountTest from '../../../tests/helpers/mountTest';
import Modal from '..';

describe('Modal-pro', () => {
  mountTest(Modal);

  it('renders content and default footer controls', () => {
    render(<Modal title="Settings">Modal content</Modal>);
    expect(screen.getByText('Modal content')).toBeVisible();
    expect(screen.getByRole('button', { name: /^(ok|确定)$/i })).toBeVisible();
    expect(screen.getByRole('button', { name: /cancel|取消/i })).toBeVisible();
  });

  it.each([
    [/cancel|取消/i, 'onCancel'],
    [/^(ok|确定)$/i, 'onOk'],
  ])('calls %s through the footer button', async (name, prop) => {
    const user = userEvent.setup();
    const handler = jest.fn();
    render(<Modal {...{ [prop]: handler }} />);
    await user.click(screen.getByRole('button', { name }));
    await waitFor(() => expect(handler).toHaveBeenCalledTimes(1));
  });

  it('omits the default footer when it is set to null', () => {
    const { container } = render(<Modal footer={null}>Modal content</Modal>);
    expect(screen.getByText('Modal content')).toBeVisible();
    expect(container.querySelector('.c7n-pro-modal-footer')).not.toBeInTheDocument();
  });

  it('exposes a working close button when closable is enabled', async () => {
    const user = userEvent.setup();
    const onCancel = jest.fn();
    const { container } = render(<Modal title="Settings" closable onCancel={onCancel} />);
    await user.click(container.querySelector('button.c7n-pro-modal-header-button'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
