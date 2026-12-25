import React from 'react';
import { render, screen, userEvent, waitFor, within } from '../../../tests/helpers/test-utils';
import ModalProviderTest from './modalProviderTest';

const openInner = async user => {
  await user.click(screen.getByRole('button', { name: 'Open inner modal' }));
  return screen.findByText('Modal with context<provider>');
};

describe('ModalProvider', () => {
  it('shows a mask and a modal with the surrounding context', async () => {
    const user = userEvent.setup();
    render(<ModalProviderTest />);
    expect(document.querySelector('.c7n-pro-mask-wrapper')).not.toBeVisible();
    expect(screen.queryByText('Modal with context<provider>')).not.toBeInTheDocument();
    const content = await openInner(user);
    expect(content).toBeVisible();
    expect(document.querySelector('.c7n-pro-mask-wrapper')).toBeVisible();
  });

  it('closes the nested modal through its cancel action', async () => {
    const user = userEvent.setup();
    render(<ModalProviderTest />);
    const content = await openInner(user);
    const dialog = content.closest('.c7n-pro-modal');
    await user.click(within(dialog).getByRole('button', { name: /cancel|取消/i }));
    await waitFor(() => expect(content).not.toBeVisible());
  });

  it('opens the confirmation from the nested modal through its OK action', async () => {
    const user = userEvent.setup();
    render(<ModalProviderTest />);
    const content = await openInner(user);
    const dialog = content.closest('.c7n-pro-modal');
    await user.click(within(dialog).getByRole('button', { name: /^(ok|确定)$/i }));
    expect(await screen.findByText('This is normal Modal confirm')).toBeVisible();
  });
});
