import React from 'react';
import { act } from '../../../tests/helpers/test-utils';
import { editInput, field, openColorPicker, popup } from './test-palette';
import { configure, isAction } from 'mobx';
import ColorPicker from '..';
import DataSet from '../../data-set';
import { parseColor, parseGradient } from '../../../components-dataset/utils/color';

describe('ColorPicker footer HEX draft', () => {
  let view;
  let outside;

  beforeAll(() => {
    configure({ enforceActions: 'always' });
  });

  beforeEach(() => {
    jest.useFakeTimers();
    outside = document.createElement('button');
    document.body.appendChild(outside);
  });

  afterEach(() => {
    view?.unmount();
    outside.remove();
    jest.useRealTimers();
    localStorage.clear();
  });

  afterAll(() => {
    configure({ enforceActions: 'never' });
  });

  function open(props = {}) {
    view = openColorPicker({ defaultValue: '#123456', ...props });
    act(() => field('input[name="Hex"]').focus());
    return view.picker;
  }

  function input(value, event = 'input') {
    editInput(field('input[name="Hex"]'), value, event);
    expect(field('input[name="Hex"]').value).toBe(value);
  }

  function blur() {
    act(() => {
      outside.focus();
      jest.advanceTimersByTime(50);
    });
  }

  it('replaces an old HEX draft on controlled value updates without footer focus', () => {
    const onChange = jest.fn();
    const picker = open({ value: '#123456', onChange });
    input('12');
    view.rerender(<ColorPicker ref={view.ref} value="#abcdef80" onChange={onChange} />);
    expect(picker.footerHex).toBeUndefined();
    expect(picker.footerHexOriginal).toBeUndefined();
    expect(field('input[name="Hex"]').value).toBe('abcdef80');
    expect(picker.RGBA).toMatchObject({ r: 171, g: 205, b: 239, a: 128 / 255 });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps every deletion draft unchanged and restores the original color on partial blur', () => {
    const onChange = jest.fn();
    const picker = open({ onChange });
    expect(isAction(picker.handleFooterInput)).toBe(true);
    expect(isAction(picker.handleFooterFocus)).toBe(true);
    expect(isAction(picker.handleFooterBlur)).toBe(true);
    expect(picker.footerHexOriginal).toBe('#123456');
    ['12345', '1234', '123', '12', '1'].forEach(value => {
      input(value);
      expect(picker.getValue()).toBe('#123456');
    });
    blur();
    expect(picker.getValue()).toBe('#123456');
    expect(picker.RGBA).toMatchObject({ r: 18, g: 52, b: 86, a: 1 });
    expect(picker.footerHex).toBeUndefined();
    expect(picker.footerHexOriginal).toBeUndefined();
    expect(onChange).not.toHaveBeenCalled();
    act(() => picker.setPopup(true));
    expect(field('input[name="Hex"]').value).toBe('123456');
  });

  it('clears the DataSet field without a hash after deleting the entire draft and blurring', () => {
    const dataSet = new DataSet({
      fields: [{ name: 'color', type: 'color' }],
      data: [{ color: '#123456' }],
    });
    const picker = open({ dataSet, name: 'color' });
    ['12345', '1234', '123', '12', '1', ''].forEach(value => input(value));
    expect(dataSet.current.get('color')).toBe('#123456');
    blur();
    expect(dataSet.current.get('color')).toBeNull();
    expect(picker.getValue()).toBeUndefined();
    expect(view.editor.value).toBe('');
    act(() => picker.setPopup(true));
    expect(field('input[name="Hex"]').value).toBe('');
    expect([...popup().querySelectorAll('.c7n-pro-color-picker-popup-footer-input-rgba input')].map(node => node.value)).toEqual(['', '', '', '']);
  });

  it.each(['abc', 'abcdef', 'abcdef80'])('commits valid new HEX %s and its alpha once on blur', value => {
    const onChange = jest.fn();
    const picker = open({ onChange });
    input(value);
    input(value, 'change');
    expect(picker.getValue()).toBe('#123456');
    blur();
    expect(picker.getValue()).toBe(`#${value}`);
    expect(parseColor(picker.getValue())).toEqual(parseColor(`#${value}`));
    const committed = picker.getValue();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(picker.footerHex).toBeUndefined();
    expect(picker.footerHexOriginal).toBeUndefined();
    act(() => picker.setPopup(true));
    expect(picker.getValue()).toBe(committed);
  });

  it.each([
    ['#12345680', 'abc'], ['#12345680', 'abc0'], ['#12345680', 'abcdef'], ['#12345680', 'abcdef00'],
    ['rgba(18, 52, 86, 0.375)', 'abc'], ['rgba(18, 52, 86, 0.375)', 'abc0'],
    ['rgba(18, 52, 86, 0.375)', 'abcdef'], ['rgba(18, 52, 86, 0.375)', 'abcdef80'],
    ['#12345600', 'abc'], ['#12345600', 'abcf'], ['#12345600', 'abcdef'], ['#12345600', 'abcdefff'],
  ])('previews HEX alpha from %s and commits %s in HEX format on blur', (original, value) => {
    const onChange = jest.fn();
    const picker = open({ defaultValue: original, onChange });
    expect(document.activeElement).toBe(field('input[name="Hex"]'));
    input('');
    for (let length = 1; length <= value.length; length += 1) {
      const draft = value.slice(0, length);
      input(draft);
      expect(picker.getValue()).toBe(original);
      const parsed = parseColor(`#${draft}`);
      if (parsed) {
        expect(picker.RGBA).toMatchObject(parsed);
        expect(picker.HSV).toMatchObject(picker.rgbToHSV(parsed.r / 255, parsed.g / 255, parsed.b / 255, parsed.a));
      }
    }
    expect(onChange).not.toHaveBeenCalled();
    blur();
    const expected = value.length === 4 ? parseColor(original) : parseColor(`#${value}`);
    expect(parseColor(picker.getValue())).toEqual(expected);
    expect(picker.getValue()).toBe(value.length === 4 ? original : `#${value}`);
    expect(picker.RGBA.a).toBe(expected.a);
    expect(picker.HSV.a).toBe(expected.a);
    expect(onChange).toHaveBeenCalledTimes(value.length === 4 ? 0 : 1);
    expect(picker.footerHex).toBeUndefined();
    expect(picker.footerHexOriginal).toBeUndefined();
    const committed = picker.getValue();
    act(() => picker.setPopup(true));
    expect(picker.getValue()).toBe(committed);
    expect(picker.RGBA.a).toBe(expected.a);
    expect(picker.HSV.a).toBe(expected.a);
  });

  it.each(['#12345680', '#12345600'])('removes the alpha suffix from %s without restoring it or changing output format', original => {
    const onChange = jest.fn();
    const picker = open({ defaultValue: original, onChange });
    input(original.slice(1, -1));
    expect(picker.getValue()).toBe(original);
    input(original.slice(1, -2));
    expect(picker.RGBA.a).toBe(1);
    expect(picker.HSV.a).toBe(1);
    expect(picker.getValue()).toBe(original);
    blur();
    expect(picker.getValue()).toBe('#123456');
    expect(view.editor).toHaveValue('#123456');
    expect(onChange).toHaveBeenCalledTimes(1);
    act(() => picker.setPopup(true));
    expect(field('input[name="Hex"]').value).toBe('123456');
    expect(field('input[name="a"]').value).toBe('1');
    expect(picker.getValue()).toBe('#123456');
  });

  it.each(['abc', 'abc0', 'abcdef', 'abcdef80'])('uses parsed alpha on the first %s edit of an empty field', value => {
    const onChange = jest.fn();
    const picker = open({ defaultValue: undefined, onChange });
    expect(picker.footerHexOriginal).toBeUndefined();
    for (let length = 1; length <= value.length; length += 1) {
      const draft = value.slice(0, length);
      input(draft);
      const parsed = parseColor(`#${draft}`);
      if (parsed) {
        expect(picker.RGBA).toMatchObject(parsed);
        expect(picker.HSV.a).toBe(parsed.a);
      }
      expect(picker.getValue()).toBeUndefined();
    }
    blur();
    if (value.length === 4) {
      expect(picker.getValue()).toBeUndefined();
      expect(onChange).not.toHaveBeenCalled();
      return;
    }
    expect(picker.getValue()).toBe(`#${value}`);
    expect(picker.RGBA.a).toBe(parseColor(`#${value}`).a);
    expect(picker.HSV.a).toBe(parseColor(`#${value}`).a);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('restores the original RGB and alpha after an invalid draft blur', () => {
    const original = 'rgba(18, 52, 86, 0.375)';
    const onChange = jest.fn();
    const picker = open({ defaultValue: original, onChange });
    ['abc', 'abc0', 'abcde', 'abcdef', 'abcdef00', 'invalid'].forEach(value => input(value));
    blur();
    expect(picker.getValue()).toBe(original);
    expect(picker.RGBA).toMatchObject(parseColor(original));
    expect(picker.HSV.a).toBe(0.375);
    expect(onChange).not.toHaveBeenCalled();
    expect(picker.footerHex).toBeUndefined();
    expect(picker.footerHexOriginal).toBeUndefined();
  });

  it('preserves immediate gradient HEX commits and ignores empty footer blur', () => {
    const onChange = jest.fn();
    const picker = open({ gradientMode: 'gradient', defaultValue: 'linear-gradient(90deg, #123456 0%, #abcdef 100%)', onChange });
    editInput(field('input[name="Hex"]'), '00ff00');
    const committed = picker.getValue();
    expect(parseGradient(committed).stops[0].color).toBe('#00ff00');
    input('');
    blur();
    expect(picker.getValue()).toBe(committed);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it.each(['abcdef00', 'abcdef80'])('preserves immediate gradient %s alpha changes through real input and blur', value => {
    const onChange = jest.fn();
    const picker = open({ gradientMode: 'gradient', defaultValue: 'linear-gradient(90deg, #123456 0%, #abcdef 100%)', onChange });
    input(value);
    const committed = picker.getValue();
    expect(parseGradient(committed).stops[0].color).toBe(`#${value}`);
    expect(picker.RGBA.a).toBe(parseColor(`#${value}`).a);
    expect(picker.HSV.a).toBe(parseColor(`#${value}`).a);
    blur();
    expect(picker.getValue()).toBe(committed);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
