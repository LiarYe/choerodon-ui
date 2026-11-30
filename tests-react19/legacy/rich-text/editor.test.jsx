import React from 'react';
import ReactDOM from 'react-dom';
import { act } from 'react-dom/test-utils';
import { fireEvent, waitFor, within } from '@testing-library/dom';
import RichText from 'choerodon-ui/pro/lib/rich-text';

// Load the ESM editor graph before timing the interactive assertions.
const Quill = RichText.Quill;

test('wrapper change receives the edit delta while the field receives the whole document', () => {
  const host = document.body.appendChild(document.createElement('div'));
  const wrapperChange = jest.fn();
  const fieldChange = jest.fn();
  const mount = text => act(() => {
    ReactDOM.render(<RichText value={[{ insert: `${text}\n` }]} options={{ onChange: wrapperChange }} onChange={fieldChange} />, host);
  });
  try {
    mount('initial');
    mount('external');
    const editor = Quill.find(host.querySelector('.ql-container'));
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
  } finally {
    act(() => { ReactDOM.unmountComponentAtNode(host); });
    host.remove();
  }
});

test('React 16: an unedited Quill document opens the clicked duplicate only once', async () => {
  expect(React.version.split('.')[0]).toBe('16');
  expect(Quill.version.split('.')[0]).toBe('2');
  const host = document.body.appendChild(document.createElement('div'));
  const value = ['/first.png', '/same.png', '/same.png', '/last.png'].map(image => ({ insert: { image } }));
  try {
    act(() => { ReactDOM.render(<RichText value={value} />, host); });
    const editor = host.querySelector('.ql-container .ql-editor');
    const trigger = editor.querySelectorAll('img')[2];
    act(() => { fireEvent.click(trigger); });
    const dialog = await within(document.body).findByRole('dialog');
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1);
    expect(dialog.querySelector('.yarl__slide_current').getAttribute('aria-label')).toBe('3 of 4');
    act(() => { fireEvent.click(within(dialog).getByRole('button', { name: 'Close' })); });
    await waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull());
    expect(host.contains(document.activeElement)).toBe(true);
    expect(editor.querySelectorAll('img')[2]).toBe(trigger);
  } finally {
    act(() => { ReactDOM.unmountComponentAtNode(host); });
    host.remove();
  }
});
