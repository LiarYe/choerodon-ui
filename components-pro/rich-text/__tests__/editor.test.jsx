import React from 'react';
import RichText from 'choerodon-ui/pro/lib/rich-text';
import { act, fireEvent, render, screen, waitFor, within } from '../../../tests/helpers/test-utils';

const { Quill } = RichText;

test('wrapper change receives the edit delta while the field receives the whole document', () => {
  const wrapperChange = jest.fn();
  const fieldChange = jest.fn();
  const view = text => <RichText value={[{ insert: `${text}\n` }]} options={{ onChange: wrapperChange }} onChange={fieldChange} />;
  const { container, rerender } = render(view('initial'));
  rerender(view('external'));
  const editor = Quill.find(container.querySelector('.ql-container'));
  expect(editor.getText()).toBe('external\n');
  expect(wrapperChange).not.toHaveBeenCalled();
  expect(fieldChange).not.toHaveBeenCalled();
  act(() => { editor.insertText(8, '!', 'user'); });
  expect(wrapperChange).toHaveBeenCalledTimes(1);
  expect(wrapperChange).toHaveBeenCalledWith(
    '<p>external!</p>',
    expect.objectContaining({ ops: [{ retain: 8 }, { insert: '!' }] }),
    'user',
    expect.objectContaining({ getContents: expect.any(Function) }),
  );
  expect(fieldChange).toHaveBeenCalledTimes(1);
  expect(fieldChange.mock.calls[0][0]).toEqual([{ insert: 'external!\n' }]);
});

test('an unedited Quill document opens the clicked duplicate once and restores focus', async () => {
  const value = ['/first.png', '/same.png', '/same.png', '/last.png'].map(image => ({ insert: { image } }));
  const { container } = render(<RichText value={value} />);
  const editor = container.querySelector('.ql-container .ql-editor');
  const trigger = editor.querySelectorAll('img')[2];
  // The first click loads the lightbox and its zoom plugin through Suspense.
  await act(async () => { fireEvent.click(trigger); });
  const dialog = await screen.findByRole('dialog', undefined, { timeout: 10000 });
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  expect(dialog.querySelector('.yarl__slide_current')).toHaveAttribute('aria-label', '3 of 4');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(container).toContainElement(document.activeElement);
  expect(editor.querySelectorAll('img')[2]).toBe(trigger);
}, 20000);
