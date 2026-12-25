import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import Icon from '..';

describe('Icon', () => {
  it('should render to a <i class="xxx"></i>', () => {
    const wrapper = render(<Icon type="appstore" className="my-icon-classname" />);
    expect(wrapper.container.firstChild.tagName).toBe('I');
    expect(wrapper.container.firstChild).toHaveClass('icon-appstore', 'my-icon-classname');
    expect(wrapper.container.firstChild).toMatchSnapshot();
  });
});
