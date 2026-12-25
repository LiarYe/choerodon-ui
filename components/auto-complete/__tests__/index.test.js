import React from 'react';
import { fireEvent, render, screen } from '../../../tests/helpers/test-utils';
import AutoComplete from '..';
import focusTest from '../../../tests/helpers/focusTest';

describe('AutoComplete with a custom input', () => {
  focusTest(AutoComplete);

  it('keeps all options by default when entering text in a textarea', async () => {
    render(
      <AutoComplete dataSource={['12345', '23456', '34567']}>
        <textarea aria-label="Search options" />
      </AutoComplete>,
    );
    const input = screen.getByLabelText('Search options');
    expect(input.tagName).toBe('TEXTAREA');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '123' } });
    // The legacy menu renders its popup in a portal.
    const options = await Promise.all(['12345', '23456', '34567'].map(option => screen.findByText(option)));
    options.forEach(option => expect(option).toBeVisible());
  });

  it('passes the native input to its ref and clears it on unmount', () => {
    const mockRef = jest.fn();
    const { getByLabelText, unmount } = render(
      <AutoComplete dataSource={[]}>
        <input aria-label="Custom input" ref={mockRef} />
      </AutoComplete>,
    );
    expect(mockRef).toHaveBeenCalledWith(getByLabelText('Custom input'));
    unmount();
    expect(mockRef).toHaveBeenLastCalledWith(null);
  });
});
