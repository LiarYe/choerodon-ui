import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import Search from '../Search';
import Button from '../../button';
import focusTest from '../../../tests/helpers/focusTest';

describe('Input.Search', () => {
  focusTest(Search);

  it('should support custom button', () => {
    const { container, getByRole } = render(<Search enterButton={<button type="button">ok</button>} />);
    expect(getByRole('button', { name: 'ok' })).toBeVisible();
    expect(container.firstChild).toMatchSnapshot();
  });

  it('should support custom Button', () => {
    const { container, getByRole } = render(<Search enterButton={<Button>ok</Button>} />);
    expect(getByRole('button', { name: 'ok' })).toBeVisible();
    expect(container.firstChild).toMatchSnapshot();
  });
});
