import React from 'react';
import { render, screen, within } from '../../../tests/helpers/test-utils';
import Modal from '..';

describe('Modal', () => {
  it('renders its content and default footer in the specified portal', async () => {
    const portal = document.body.appendChild(document.createElement('div'));
    const getContainer = () => portal;
    const { rerender, unmount } = render(<Modal visible={false} title="Settings" getContainer={getContainer}>Modal content</Modal>);
    try {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      rerender(<Modal visible title="Settings" getContainer={getContainer}>Modal content</Modal>);
      const dialog = await within(portal).findByRole('dialog');
      expect(within(dialog).getByText('Modal content')).toBeVisible();
      expect(within(dialog).getByRole('button', { name: /^(ok|确定)$/i })).toBeVisible();
      expect(within(dialog).getByRole('button', { name: /cancel|取消/i })).toBeVisible();
    } finally {
      unmount();
      portal.remove();
    }
  });

  it('omits the footer when it is set to null', () => {
    render(<Modal visible title="Settings" footer={null}>Modal content</Modal>);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Modal content')).toBeVisible();
    expect(dialog.querySelector('.c7n-modal-footer')).not.toBeInTheDocument();
  });
});
