import React from 'react';
import moment from 'moment';
import { render, screen, waitFor } from '../../../tests/helpers/test-utils';
import Panel from '../../rc-components/time-picker/Panel';

test('focuses and selects the formatted panel input on the next frame', async () => {
  render(<Panel focusOnOpen format="HH:mm:ss" value={moment('12:34:56', 'HH:mm:ss')} />);

  const input = screen.getByRole('textbox');
  expect(input).toHaveValue('12:34:56');
  expect(input).not.toHaveFocus();

  await waitFor(() => expect(input).toHaveFocus());
  expect([input.selectionStart, input.selectionEnd]).toEqual([0, input.value.length]);
});
