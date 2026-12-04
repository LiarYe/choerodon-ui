import React, { createRef } from 'react';
import { act, render } from '@testing-library/react';
import DatePicker from 'choerodon-ui/lib/date-picker';
import InputNumber from 'choerodon-ui/lib/input-number';
import Switch from 'choerodon-ui/lib/switch';
import TreeSelect from 'choerodon-ui/lib/tree-select';
import ModalContainer from 'choerodon-ui/pro/lib/modal-container';

it.each([
  ['MonthPicker', DatePicker.MonthPicker], ['InputNumber', InputNumber],
  ['Switch', Switch], ['TreeSelect', TreeSelect],
])('%s forwards autoFocus and imperative focus/blur to its host and callbacks', (_, Component) => {
  const ref = createRef();
  const onFocus = jest.fn();
  const onBlur = jest.fn();
  const { container } = render(<Component ref={ref} autoFocus onFocus={onFocus} onBlur={onBlur} />);
  const host = document.activeElement;
  expect(container.contains(host)).toBe(true);
  expect(onFocus).toHaveBeenCalled();
  onFocus.mockClear();
  act(() => ref.current.blur());
  expect(document.activeElement).not.toBe(host);
  expect(onBlur).toHaveBeenCalled();
  act(() => ref.current.focus());
  expect(document.activeElement).toBe(host);
  expect(onFocus).toHaveBeenCalled();
});

it('updates and unmounts the standalone Pro ModalContainer', () => {
  const ref = createRef();
  const { rerender, unmount } = render(<ModalContainer ref={ref} />);
  const mounted = ref.current;
  expect(mounted).not.toBeNull();
  rerender(<ModalContainer ref={ref} />);
  expect(ref.current).toBe(mounted);
  unmount();
  expect(ref.current).toBeNull();
});
