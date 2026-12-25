import React from 'react';
import { fireEvent, render } from '../../../tests/helpers/test-utils';
import Search from '../search';

describe('Search', () => {
  it('should show cross icon when input value exists', () => {
    const handleClear = jest.fn();
    const { container, getByRole, queryByRole, rerender } = render(<Search value="" />);
    expect(queryByRole('link')).not.toBeInTheDocument();
    expect(container.querySelector('.icon-search')).toBeInTheDocument();

    expect(container.firstChild).toMatchSnapshot();

    rerender(<Search value="a" handleClear={handleClear} />);
    expect(getByRole('textbox')).toHaveValue('a');
    const clear = getByRole('link');
    expect(clear.querySelector('.icon-cross-circle')).toBeInTheDocument();
    fireEvent.click(clear);
    expect(handleClear).toHaveBeenCalledTimes(1);

    expect(container.firstChild).toMatchSnapshot();
  });
});
