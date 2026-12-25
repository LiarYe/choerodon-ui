import React from 'react';
import { render, screen } from '../../../tests/helpers/test-utils';
import defaults from '../../configure/default';
import Result from '..';

const prefix = `${defaults.prefixCls}-result`;

test.each([
  ['omitted status', {}, 'info', 'info'],
  ['undefined status', { status: undefined }, 'info', 'info'],
  ['explicit status', { status: 'success' }, 'success', 'check_circle'],
])('uses matching class and icon for %s', (_, props, status, icon) => {
  const { container } = render(<Result {...props} />);

  expect(container.firstElementChild).toHaveClass(`${prefix}-${status}`);
  expect(container.querySelector(`.${prefix}-icon i`)).toHaveClass(`${defaults.iconfontPrefix}-${icon}`);
});

test('an explicit icon replaces the built-in icon', () => {
  const { container } = render(<Result icon={<span>Custom</span>} />);

  expect(screen.getByText('Custom')).toBeInTheDocument();
  expect(container.querySelector(`.${prefix}-icon i`)).not.toBeInTheDocument();
});
