import { act, fireEvent, within } from '../../../tests/helpers/test-utils';
import { editInput, field, openColorPicker, popup } from './test-palette';
import { parseGradient } from '../../../components-dataset/utils/color';
import localeContext from '../../locale-context/LocaleContext';
import zh from '../../locale-context/zh_CN';

describe('ColorPicker blur source', () => {
  let outside;

  beforeEach(() => {
    localeContext.setLocale(zh);
    jest.useFakeTimers();
    outside = document.createElement('button');
    document.body.appendChild(outside);
  });

  afterEach(() => {
    outside.remove();
    jest.useRealTimers();
    localStorage.clear();
  });

  function open(props = {}) {
    const { picker, editor } = openColorPicker({ gradientMode: ['single', 'gradient'], ...props }, { focus: true });
    expect(editor).toHaveFocus();
    expect(popup()).toBeVisible();
    return picker;
  }

  it('only synchronizes blur from the real main input', () => {
    const picker = open({ defaultValue: '#123456' });
    const popupInput = field('input');
    const mainInput = picker.element;
    const value = picker.getValue();
    act(() => picker.syncValueOnBlur('abcdef', { target: popupInput }));
    expect(picker.getValue()).toBe(value);
    act(() => picker.syncValueOnBlur('abcdef', { target: mainInput }));
    expect(picker.getValue()).toBe('#abcdef');
  });

  it('keeps actual focus changes inside the popup and closes after leaving it', () => {
    const blurTargets = [];
    const picker = open({ defaultValue: '#12345680', onBlur: event => blurTargets.push(event.target) });
    const mainInput = picker.element;
    const popupInput = field('input');
    act(() => popupInput.focus());
    expect(document.activeElement).toBe(popupInput);
    expect(picker.trigger.focusTarget).toBe(mainInput);
    expect(picker.popup).toBe(true);
    act(() => mainInput.focus());
    expect(document.activeElement).toBe(mainInput);
    expect(picker.trigger.focusTarget).toBeNull();
    expect(picker.popup).toBe(true);
    expect(blurTargets).toEqual([]);
    act(() => popupInput.focus());
    act(() => outside.focus());
    act(() => {
      jest.advanceTimersByTime(50);
    });
    expect(picker.popup).toBe(false);
    expect(blurTargets).toEqual([popupInput]);
    act(() => mainInput.focus());
    act(() => {
      jest.advanceTimersByTime(150);
    });
    expect(picker.popup).toBe(true);
    expect(picker.getValue()).toBe('#12345680');
  });

  it.each([
    ['single', 'gradient', '#12345680', '渐变'],
    ['gradient', 'single', 'linear-gradient(90deg, #12345680 0%, #abcdef 100%)', '单色'],
  ])('preserves %s to %s commits through actual Trigger blur and reopening', (initialMode, nextMode, value, tabText) => {
    const blurTargets = [];
    const onChange = jest.fn();
    const picker = open({ defaultValue: value, onChange, onBlur: event => blurTargets.push(event.target) });
    expect(picker.activeMode).toBe(initialMode);
    const tabBar = field('.c7n-pro-color-picker-mode-tabs [role="tablist"]');
    act(() => tabBar.focus());
    expect(document.activeElement).toBe(tabBar);
    expect(picker.trigger.focusTarget).toBe(picker.element);
    expect(picker.trigger.activeElement).toBe(tabBar);
    fireEvent.click(within(popup()).getByRole('tab', { name: tabText }));
    const committed = picker.getValue();
    expect(committed).toBeDefined();
    expect(committed).not.toBe(value);
    expect(Boolean(parseGradient(committed))).toBe(nextMode === 'gradient');
    expect(picker.footerEditFlag).toBe(false);
    act(() => {
      outside.focus();
      jest.advanceTimersByTime(50);
    });
    expect(blurTargets).toEqual([tabBar]);
    expect(picker.popup).toBe(false);
    expect(picker.getValue()).toBe(committed);
    expect(onChange).toHaveBeenCalledTimes(1);
    act(() => {
      picker.element.focus();
      jest.advanceTimersByTime(150);
    });
    expect(picker.popup).toBe(true);
    expect(picker.getValue()).toBe(committed);
    expect(picker.activeMode).toBe(nextMode);
    expect(within(popup()).getByRole('tab', { name: tabText })).toHaveAttribute('aria-selected', 'true');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('preserves the committed value when switching modes and reopening', () => {
    const picker = open({ defaultValue: '#12345680', onChange: jest.fn() });
    act(() => picker.handleModeChange('gradient'));
    const gradient = picker.getValue();
    expect(parseGradient(gradient)).toBeDefined();
    act(() => picker.handleModeChange('single'));
    expect(picker.getValue()).toBe('#12345680');
    act(() => picker.setPopup(false));
    expect(picker.popup).toBe(false);
    act(() => picker.setPopup(true));
    expect(picker.getValue()).toBe('#12345680');
    expect(picker.activeMode).toBe('single');
    act(() => picker.handleModeChange('gradient'));
    expect(picker.getValue()).toBe(gradient);
  });

  it.each(['#abcdef80', 'rgba(171, 205, 239, 0.5)'])('refreshes HEX after main input %s is committed without footer focus', text => {
    const onChange = jest.fn();
    const picker = open({ defaultValue: '#123456', onChange });
    act(() => field('input[name="a"]').focus());
    act(() => picker.element.focus());
    editInput(picker.element, text, 'change');
    expect(picker.footerHex).toBeUndefined();
    expect(picker.footerHexOriginal).toBeUndefined();
    act(() => {
      outside.focus();
      jest.advanceTimersByTime(50);
      picker.setPopup(true);
    });
    expect(picker.getValue()).toBe(text);
    expect(field('input[name="Hex"]').value).toBe('abcdef80');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['', undefined],
    ['abcdef', '#abcdef'],
    ['#abcdef80', '#abcdef80'],
  ])('synchronizes real main input blur for %s', (text, expected) => {
    const picker = open({ defaultValue: '#123456' });
    editInput(picker.element, text, 'change');
    expect(picker.getValue()).toBe(text ? '#123456' : undefined);
    act(() => {
      outside.focus();
      jest.advanceTimersByTime(50);
    });
    expect(picker.getValue()).toBe(expected);
    act(() => picker.setPopup(false));
    act(() => picker.setPopup(true));
    expect(picker.getValue()).toBe(expected);
  });
});
