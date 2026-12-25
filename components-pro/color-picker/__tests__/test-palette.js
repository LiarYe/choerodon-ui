import React, { createRef } from 'react';
import { act, fireEvent, render } from '../../../tests/helpers/test-utils';
import ColorPicker from '..';

export const mainSelector = 'input.c7n-pro-color-picker';
export const popupSelector = '.c7n-pro-color-picker-popup';

export function popup() {
  return document.querySelector(popupSelector);
}

export function field(selector) {
  return popup().querySelector(selector);
}

export function editInput(element, value, event = 'input') {
  if (event === 'change') fireEvent.change(element, { target: { value } });
  else fireEvent.input(element, { target: { value } });
}

export function renderColorPicker(props = {}) {
  const ref = createRef();
  const view = render(<ColorPicker ref={ref} {...props} />);
  const editor = view.container.querySelector(mainSelector);
  return { ...view, ref, picker: ref.current, editor };
}

export function openColorPicker(props = {}, { focus = false } = {}) {
  const view = renderColorPicker(props);
  const trigger = view.picker.trigger.domNode;
  Object.defineProperties(trigger, {
    offsetWidth: { configurable: true, value: 160 },
    offsetHeight: { configurable: true, value: 32 },
  });
  if (focus) act(() => view.editor.focus());
  else fireEvent.click(view.editor);
  act(() => jest.advanceTimersByTime(props.triggerShowDelay ?? 150));
  return view;
}
