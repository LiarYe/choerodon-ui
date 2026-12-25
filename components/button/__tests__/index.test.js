import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import Button from '..';
import Icon from '../../icon';

describe('Button', () => {
  it('renders correctly', () => {
    const wrapper = render(<Button>Follow</Button>);
    expect(wrapper.getByRole('button', { name: 'Follow' })).toBeInTheDocument();
    expect(wrapper.container.firstChild).toMatchSnapshot();
  });

  it('renders Chinese characters correctly', () => {
    const wrapper = render(<Button>按钮</Button>);
    expect(wrapper.getByRole('button')).toHaveTextContent('按 钮');
    expect(wrapper.container.firstChild).toMatchSnapshot();
    // should not insert space when there is icon
    const wrapper1 = render(<Button icon="search">按钮</Button>);
    expect(wrapper1.getByRole('button', { name: '按钮' })).toBeVisible();
    expect(wrapper1.container.firstChild).toMatchSnapshot();
    // should not insert space when there is icon
    wrapper1.unmount();
    const wrapper2 = render(
      <Button>
        <Icon type="search" />
        按钮
      </Button>,
    );
    expect(wrapper2.getByRole('button', { name: '按钮' })).toBeVisible();
    expect(wrapper2.container.firstChild).toMatchSnapshot();
  });

  it('exposes the static property for type detecting', () => {
    expect(Button.__C7N_BUTTON).toBe(true);
  });

  it('should support link button', () => {
    const wrapper = render(
      <Button target="_blank" href="https://choerodon.github.io/choerodon-ui/">
        link button
      </Button>,
    );
    const link = wrapper.getByRole('link', { name: 'link button' });
    expect(link).toHaveAttribute('href', 'https://choerodon.github.io/choerodon-ui/');
    expect(link).toHaveAttribute('target', '_blank');
    expect(wrapper.container.firstChild).toMatchSnapshot();
  });

  it('fixbug renders {0} , 0 and {false}', () => {
    const wrapper = render(<Button>{0}</Button>);
    expect(wrapper.getByRole('button')).toHaveTextContent('0');
    expect(wrapper.container.firstChild).toMatchSnapshot();
    const wrapper1 = render(<Button>0</Button>);
    expect(wrapper1.container.firstChild).toMatchSnapshot();
    wrapper1.unmount();
    const wrapper2 = render(<Button>{false}</Button>);
    expect(wrapper2.container.firstChild).toMatchSnapshot();
  });
});
