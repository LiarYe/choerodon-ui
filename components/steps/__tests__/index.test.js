import React from 'react';
import { render } from '@testing-library/react';
import Steps from '..';

it('defaults to the public icon prefix and starts at the first step', () => {
  const steps = [
    <Steps.Step key="first" icon="person" title="First" />,
    <Steps.Step key="second" title="Second" />,
  ];
  const { container, rerender } = render(<Steps>{steps}</Steps>);
  expect(container.querySelector('.icon.icon-person')).not.toBeNull();
  expect(container.querySelector('.c7n-steps-item-process').textContent).toContain('First');

  rerender(<Steps iconPrefix="custom" current={1}>{steps}</Steps>);
  expect(container.querySelector('.custom.custom-person')).not.toBeNull();
  expect(container.querySelector('.c7n-steps-item-process').textContent).toContain('Second');
});

it('honors changed static defaults without overriding explicit props', () => {
  const { current, iconPrefix } = Steps.defaultProps;
  try {
    Steps.defaultProps.current = 1;
    Steps.defaultProps.iconPrefix = 'configured';
    const steps = [<Steps.Step key="first" title="First" icon="person" />, <Steps.Step key="second" title="Second" />];
    const { container, rerender } = render(<Steps>{steps}</Steps>);
    expect(container.querySelector('.configured.configured-person')).not.toBeNull();
    expect(container.querySelector('.c7n-steps-item-process').textContent).toContain('Second');

    rerender(<Steps current={0} iconPrefix="explicit">{steps}</Steps>);
    expect(container.querySelector('.explicit.explicit-person')).not.toBeNull();
    expect(container.querySelector('.c7n-steps-item-process').textContent).toContain('First');
  } finally {
    Object.assign(Steps.defaultProps, { current, iconPrefix });
  }
});
