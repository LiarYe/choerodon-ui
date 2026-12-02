import { createRef, Ref } from 'react';
import { render } from '@testing-library/react';
import InputElement from '../../../../components/auto-complete/InputElement';

test('keeps the input ref stable and detaches each ref on replacement or unmount', () => {
  const handle = createRef<Pick<HTMLInputElement, 'focus' | 'blur'>>();
  const cleanup = jest.fn();
  const callback = jest.fn(() => cleanup);
  const object = createRef<HTMLInputElement>();
  const view = (ref: Ref<HTMLInputElement>) => <InputElement ref={handle}><input ref={ref} /></InputElement>;
  const { getByRole, rerender, unmount } = render(view(callback));
  const input = getByRole('textbox');
  rerender(view(callback));
  expect(callback.mock.calls).toEqual([[input]]);
  expect(cleanup).not.toHaveBeenCalled();
  rerender(view(object));
  expect(cleanup).toHaveBeenCalledTimes(1);
  expect(callback).toHaveBeenCalledTimes(1);
  expect(object.current).toBe(input);
  handle.current!.focus();
  expect(document.activeElement).toBe(input);
  handle.current!.blur();
  expect(document.activeElement).not.toBe(input);
  unmount();
  expect(object.current).toBeNull();
});
