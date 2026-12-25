import React from 'react';
import RichText from 'choerodon-ui/pro/lib/rich-text';

import { renderToString } from 'react-dom/server.node';
import BaseEditor from 'choerodon-ui/pro/lib/rich-text/BaseEditor';
import { fireEvent, render, screen, waitFor, within } from '../../../tests/helpers/test-utils';

jest.mock('react-quill-new', () => { throw new Error('preview must not load the editor wrapper'); });

const { RichTextViewer } = RichText;
const sources = ['/first.png', '/same.png', '/same.png', '/last.png'];
const ops = sources.map(image => ({ insert: { image } }));
const openDialog = () => screen.findByRole('dialog', undefined, { timeout: 10000 });

test('HTML preview hydrates the sanitized server content without loading Quill', () => {
  const value = '<h2><em>Title</em></h2><img src="/first.png" width="28" onerror="bad()"><script>bad()</script><a href="javascript:bad()">link</a>';
  const element = <BaseEditor mode="preview" value={value} />;
  const container = document.createElement('div');
  container.innerHTML = renderToString(element);
  const editor = container.querySelector('.ql-editor');
  expect(editor.querySelector('h2 em').textContent).toBe('Title');
  expect(editor.querySelector('img').getAttribute('src')).toBe('/first.png');
  expect(editor.querySelector('img').getAttribute('width')).toBe('28');
  expect(editor.innerHTML).not.toMatch(/onerror|script|bad\(\)/i);
  const serverContent = editor.innerHTML;
  const { rerender } = render(element, { container, hydrate: true });
  expect(container.querySelector('.ql-editor')).toBe(editor);
  expect(editor.innerHTML).toBe(serverContent);
  rerender(<BaseEditor mode="preview" value="<strong>Updated</strong>" />);
  expect(editor.innerHTML).toBe('<strong>Updated</strong>');
});

test('Viewer renders serialized Delta ops exactly like the array, including literal markup', () => {
  const delta = [{ insert: '<em>literal</em>', attributes: { bold: true } }, ...ops];
  const { container, rerender } = render(<RichTextViewer deltaOps={delta} />);
  const editor = container.querySelector('.ql-editor');
  const markup = editor.innerHTML;
  rerender(<RichTextViewer deltaOps={JSON.stringify(delta)} />);
  expect(editor.innerHTML).toBe(markup);
  expect(editor.querySelector('strong').textContent).toBe('<em>literal</em>');
  expect(editor.querySelectorAll('img')).toHaveLength(ops.length);
});

async function expectSlide(dialog, index) {
  await waitFor(() => {
    const current = dialog.querySelector('.yarl__slide_current');
    expect(current.getAttribute('aria-label')).toBe(`${index + 1} of ${sources.length}`);
    expect(current.querySelector('img').src).toBe(new URL(sources[index], document.baseURI).href);
  });
}

test('Viewer opens the clicked occurrence after late data, navigates without wrapping and restores focus', async () => {
  const { container, rerender } = render(<RichTextViewer />);
  expect(container.querySelector('.ql-editor img')).toBeNull();
  rerender(<RichTextViewer deltaOps={ops} />);
  const trigger = container.querySelectorAll('.ql-editor img')[2];
  fireEvent.click(trigger);
  const dialog = await openDialog();
  const button = name => within(dialog).getByRole('button', { name });
  await expectSlide(dialog, 2);
  expect(dialog.contains(document.activeElement)).toBe(true);
  expect(button('Zoom in')).toBeTruthy();
  fireEvent.click(button('Next'));
  await expectSlide(dialog, 3);
  expect(button('Next').disabled).toBe(true);
  const previous = index => {
    fireEvent.click(button('Previous'));
    return expectSlide(dialog, index);
  };
  await previous(2);
  await previous(1);
  await previous(0);
  expect(button('Previous').disabled).toBe(true);
  fireEvent.keyDown(document.activeElement, { key: 'Escape', code: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(document.activeElement).toBe(trigger);
}, 20000);

test('RichText preview opens one layer and one close returns to the middle image', async () => {
  const { container } = render(<RichText mode="preview" value={ops} />);
  const trigger = container.querySelectorAll('.ql-editor img')[1];
  fireEvent.click(trigger);
  const dialog = await openDialog();
  expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1);
  await expectSlide(dialog, 1);
  fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
  await waitFor(() => expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(0));
  expect(document.activeElement).toBe(trigger);
}, 20000);
