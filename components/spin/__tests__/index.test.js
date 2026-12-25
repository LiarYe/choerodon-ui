import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import Spin from '..';

describe('Spin', () => {
  it('should only affect the spin element when set style to a nested <Spin>xx</Spin>', () => {
    const wrapper = render(
      <Spin style={{ background: 'red' }}>
        <div>content</div>
      </Spin>,
    );
    expect(wrapper.container.querySelector('.c7n-spin-nested-loading')).not.toHaveAttribute('style');
    expect(wrapper.container.querySelector('.c7n-spin').style.background).toBe('red');
  });

  it("should render custom indicator when it's set", () => {
    const customIndicator = <div className="custom-indicator" />;
    const wrapper = render(<Spin indicator={customIndicator} />);
    expect(wrapper.container.querySelector('.custom-indicator')).toBeInTheDocument();
    expect(wrapper.container.firstChild).toMatchSnapshot();
  });
});
