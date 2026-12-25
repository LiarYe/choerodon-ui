import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import Progress from '..';

describe('Progress', () => {
  it('successPercent should decide the progress status when it exists', () => {
    const { container, rerender } = render(<Progress percent={100} successPercent={50} />);
    expect(container.firstChild).not.toHaveClass('c7n-progress-status-success');

    rerender(<Progress percent={50} successPercent={100} />);
    expect(container.firstChild).toHaveClass('c7n-progress-status-success');
  });
});
