import React from 'react';
import { fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import Select from '..';
import focusTest from '../../../tests/helpers/focusTest';

describe('Select', () => {
  focusTest(Select);

  it.each([
    ['multiple', undefined, 'Not Found'],
    ['multiple', null, null],
    ['combobox', undefined, null],
    ['combobox', 'Custom empty message', 'Custom empty message'],
  ])('renders the configured empty state in %s mode with notFoundContent=%p', async (mode, notFoundContent, message) => {
    const props = notFoundContent === undefined ? {} : { notFoundContent };
    render(<Select mode={mode} {...props} />);
    const select = screen.getByRole('combobox');
    fireEvent.click(select);
    if (message) {
      expect(await screen.findByText(message)).toBeVisible();
    } else {
      expect(screen.queryByText('Not Found')).not.toBeInTheDocument();
      expect(document.querySelector('.c7n-select-dropdown-menu-item')).not.toBeInTheDocument();
    }
  });
});
