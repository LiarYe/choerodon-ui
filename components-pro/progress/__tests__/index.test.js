import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import ProgressTest from './ProgressTest';

describe('Progress-pro', () => {
  it('renders line progress from the DataSet value', () => {
    const { container } = render(<ProgressTest />);
    expect(container.querySelector('.c7n-progress-line')).toBeInTheDocument();
    expect(container.querySelector('.c7n-progress-status-success')).toBeInTheDocument();
  });

  it('switches to circular progress when type changes', () => {
    const { container, rerender } = render(<ProgressTest />);
    expect(container.querySelector('svg.c7n-progress-circle')).not.toBeInTheDocument();
    rerender(<ProgressTest type="circle" />);
    expect(container.querySelector('svg.c7n-progress-circle')).toBeInTheDocument();
  });
});
