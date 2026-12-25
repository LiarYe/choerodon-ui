import React from 'react';
import { fireEvent, render } from '../../../tests/helpers/test-utils';
import Checkbox from '..';
import focusTest from '../../../tests/helpers/focusTest';

describe('Checkbox', () => {
  focusTest(Checkbox);

  it('responses hover events', () => {
    const onMouseEnter = jest.fn();
    const onMouseLeave = jest.fn();

    const { getByRole } = render(<Checkbox onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} />);

    fireEvent.mouseEnter(getByRole('checkbox'));
    expect(onMouseEnter).toHaveBeenCalled();

    fireEvent.mouseLeave(getByRole('checkbox'));
    expect(onMouseLeave).toHaveBeenCalled();
  });
});
