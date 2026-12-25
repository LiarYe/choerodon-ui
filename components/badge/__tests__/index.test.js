import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import Badge from '../index';

describe('Badge', () => {
  test('renders a dot instead of an overflow count', () => {
    const { container } = render(<Badge count={10} dot />);

    expect(container.querySelector('.c7n-badge-dot')).toBeInTheDocument();
    expect(container.querySelector('.c7n-badge-multiple-words')).not.toBeInTheDocument();
    expect(container).not.toHaveTextContent('10');
  });

  test('does not show a dot when the count is zero', () => {
    const { container } = render(<Badge count={0} dot />);

    expect(container.querySelector('.c7n-badge-dot')).not.toBeInTheDocument();
    expect(container).not.toHaveTextContent('0');
  });
});
