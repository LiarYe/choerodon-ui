import React from 'react';
import { render, screen, userEvent, waitFor } from '../../../tests/helpers/test-utils';
import DataSet from '../../data-set';
import Pagination from '..';

describe('Pagination-pro', () => {
  it('shows the page size from its DataSet', () => {
    const dataSet = new DataSet({ pageSize: 20 });
    render(<Pagination dataSet={dataSet} showPager />);
    expect(screen.getByRole('textbox')).toHaveValue('20');
  });

  it('displays a numeric input when quick jump is enabled', () => {
    const { container, rerender } = render(<Pagination total={100} showPager />);
    expect(container.querySelector('.c7n-pro-pagination-quick-jumper-input')).not.toBeInTheDocument();
    rerender(<Pagination total={100} showPager showQuickJumper />);
    expect(container.querySelector('.c7n-pro-pagination-quick-jumper-input input')).toHaveValue('1');
  });

  it('disables its page size input and page buttons together', () => {
    render(<Pagination total={100} pageSize={20} showPager disabled />);
    expect(screen.getByRole('textbox')).toBeDisabled();
    expect(screen.getByRole('button', { name: '2' })).toBeDisabled();
  });

  it('changes the active page when a numbered button is clicked', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<Pagination total={100} pageSize={20} showPager onChange={onChange} />);
    const page = screen.getByRole('button', { name: '3' });
    await user.click(page);
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(3, 20));
    expect(page).toHaveClass('c7n-pro-btn-primary');
  });
});
