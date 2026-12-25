import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import DatePicker from '..';
import focusTest from '../../../tests/helpers/focusTest';

const { WeekPicker } = DatePicker;

describe('WeekPicker', () => {
  focusTest(WeekPicker);

  it('should support style prop', () => {
    const { container } = render(<WeekPicker style={{ width: 400 }} />);
    expect(container.querySelector('[style*=width]')).toHaveStyle({ width: '400px' });
    expect(container.firstChild).toMatchSnapshot();
  });
});
