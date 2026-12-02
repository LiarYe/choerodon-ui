import { createRef } from 'react';
import { fireEvent, waitFor } from '@testing-library/react';
import { render } from '../../../shared/render';
import Typography from '../../../../components-pro/typography/Typography';
import Base from '../../../../components-pro/typography/Base';
import Trigger from '../../../../components/trigger/Trigger';

test('copy tooltip opens against the focusable copy control itself', async () => {
  const mountPopup = jest.spyOn(Trigger.prototype, 'getPopupContainer');
  try {
    const { container, getByRole } = render(<Base component="div" copyable>text</Base>);
    const button = getByRole('button');
    expect(button.parentElement).toBe(container.firstElementChild);
    button.focus();
    expect(document.activeElement).toBe(button);
    fireEvent.mouseEnter(button);
    await waitFor(() => expect(mountPopup).toHaveBeenCalledWith(button));
  } finally {
    mountPopup.mockRestore();
  }
});

test('cleans up the previous pair before attaching replacement refs', () => {
  const events: string[] = [];
  const track = (name: string) => jest.fn((node: HTMLElement | null) => {
    events.push(node ? name : `${name} null`);
    if (node) return () => { events.push(`${name} cleanup`); };
    return undefined;
  });
  const ref = track('ref');
  const content = track('content');
  const objectRef = createRef<HTMLElement>();
  const { container, rerender, unmount } = render(<Typography component="article" ref={ref} setContentRef={content} />);
  const article = container.querySelector('article');
  expect(article).not.toBeNull();
  expect(ref).toHaveBeenCalledWith(article);
  expect(content).toHaveBeenCalledWith(article);
  rerender(<Typography component="article" ref={ref} setContentRef={content}>updated</Typography>);
  expect(events).toEqual(['ref', 'content']);
  rerender(<Typography component="article" ref={objectRef} setContentRef={content} />);
  expect(objectRef.current).toBe(article);
  expect(content).toHaveBeenLastCalledWith(article);
  unmount();
  expect(objectRef.current).toBeNull();
  expect(events).toEqual(['ref', 'content', 'ref cleanup', 'content cleanup', 'content', 'content cleanup']);
});

test('Base measures the forwarded DOM node without reattaching on update', () => {
  const measure = jest.fn(() => 100);
  const cleanup = jest.fn();
  const ref = jest.fn((node: HTMLDivElement | null) => {
    if (node) Object.defineProperty(node, 'scrollWidth', { get: measure });
    return cleanup;
  });
  const { container, rerender, unmount } = render(<Base component="div" ellipsis ref={ref}>first</Base>);
  expect(ref).toHaveBeenCalledWith(container.firstChild);
  expect(measure).toHaveBeenCalled();
  rerender(<Base component="div" ellipsis ref={ref}>updated</Base>);
  expect(ref).toHaveBeenCalledTimes(1);
  unmount();
  expect(cleanup).toHaveBeenCalledTimes(1);
});
