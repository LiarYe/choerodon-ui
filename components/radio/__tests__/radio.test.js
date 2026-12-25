import React from 'react';
import { fireEvent, render } from '../../../tests/helpers/test-utils';
import Radio from '../radio';
import focusTest from '../../../tests/helpers/focusTest';

describe('Radio', () => {
  focusTest(Radio);

  it('should render correctly', () => {
    const wrapper = render(<Radio className="customized">Test</Radio>);
    expect(wrapper.getByRole('radio', { name: 'Test' })).toBeInTheDocument();
    expect(wrapper.container.firstChild).toMatchSnapshot();
  });

  it('responses hover events', () => {
    const onMouseEnter = jest.fn();
    const onMouseLeave = jest.fn();

    const { getByRole } = render(<Radio onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} />);

    fireEvent.mouseEnter(getByRole('radio'));
    expect(onMouseEnter).toHaveBeenCalled();

    fireEvent.mouseLeave(getByRole('radio'));
    expect(onMouseLeave).toHaveBeenCalled();
  });
});
