import { act, fireEvent, screen } from '../../../tests/helpers/test-utils';

const picker = 'c7n-pro-calendar-picker';
const calendar = 'c7n-pro-calendar';
const keyCodes = {
  ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40,
  Home: 36, End: 35, PageUp: 33, PageDown: 34, Enter: 13, Escape: 27,
  Tab: 9, ' ': 32,
};

export const getEditor = () => screen.getAllByRole('textbox')
  .find(editor => !editor.classList.contains(`${picker  }-multiple-value`));
export const getPicker = editor => editor.closest(`.${  picker  }-wrapper`);
export const getPopup = () => document.querySelector(`.${  picker  }-popup`);
export const getSelectedCells = () => [...getPopup().querySelectorAll(`.${  calendar  }-selected`)];

export function advance(ms) {
  act(() => jest.advanceTimersByTime(ms));
}

export function setPickerSize(editor, width) {
  // The trigger monitors its rendered host, whose nesting differs in multiple mode.
  const wrapper = getPicker(editor);
  for (let node = editor; node; node = node === wrapper ? null : node.parentElement) {
    Object.defineProperties(node, {
      offsetWidth: { configurable: true, value: width },
      offsetHeight: { configurable: true, value: width ? 32 : 0 },
    });
  }
}

export function openPicker(editor = getEditor()) {
  setPickerSize(editor, 120);
  fireEvent.click(editor);
  advance(170);
}

export function pressKey(key, editor = getEditor()) {
  fireEvent.keyDown(editor, { key, keyCode: keyCodes[key] });
  advance(170);
}

export function expectDisabledPicker(editor = getEditor()) {
  expect(editor).toBeDisabled();
  fireEvent.click(editor);
  advance(170);
  expect(getPopup()).not.toBeInTheDocument();
}

export function expectCursorSequence(steps) {
  steps.forEach(([key, expected]) => {
    pressKey(key);
    expect(getSelectedCells()[0]).toHaveTextContent(new RegExp(`^${  expected  }$`));
  });
}
