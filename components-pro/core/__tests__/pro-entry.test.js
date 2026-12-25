import React from 'react';
import { render } from '../../../tests/helpers/test-utils';
import * as Pro from '../../index';
import Mentions from '../../mentions';
import TextArea from '../../text-area/TextArea';

describe('Pro entry observer inheritance', () => {
  it('loads the complete entry and preserves the public observed TextArea', () => {
    expect(Pro.Mentions).toBe(Mentions);
    expect(Pro.TextArea).toBe(TextArea);
    expect(Pro.TextArea.prototype.constructor).toBe(TextArea);
    expect(Object.getPrototypeOf(Pro.Mentions.prototype)).toBe(TextArea.prototype);
    expect(Pro.Mentions.getMentions('@first @second')).toEqual([
      { mentionsKey: '@', value: 'first' },
      { mentionsKey: '@', value: 'second' },
    ]);
    const { getByRole, rerender, unmount } = render(<Pro.Mentions value="@first" />);
    expect(getByRole('textbox')).toHaveValue('@first');
    rerender(<Pro.Mentions value="@second" />);
    expect(getByRole('textbox')).toHaveValue('@second');
    unmount();
  });
});
