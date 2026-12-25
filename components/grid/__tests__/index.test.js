import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import { Col, Row } from '..';

describe('Grid', () => {
  it('should render Col', () => {
    const wrapper = render(<Col span="2" />);
    expect(wrapper.container.firstChild).toHaveClass('c7n-col-2');
    expect(wrapper.container.firstChild).toMatchSnapshot();
  });
  it('should render Row', () => {
    const wrapper = render(<Row />);
    expect(wrapper.container.firstChild).toHaveClass('c7n-row');
    expect(wrapper.container.firstChild).toMatchSnapshot();
  });
});
