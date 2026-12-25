import React from 'react';
import { act, fireEvent } from '../../../tests/helpers/test-utils';
import { editInput, field as popupField, openColorPicker, renderColorPicker, popup } from './test-palette';
import { configure, runInAction } from 'mobx';
import ColorPicker from '..';
import observeAction from './observeAction';
import { parseColor, parseGradient } from '../../../components-dataset/utils/color';
import localeContext from '../../locale-context/LocaleContext';
import en from '../../locale-context/en_US';
import zh from '../../locale-context/zh_CN';

describe('ColorPicker gradient editing', () => {
  let view;
  const nodes = selector => [...popup().querySelectorAll(selector)];

  beforeEach(() => jest.useFakeTimers());

  beforeAll(() => {
    configure({ enforceActions: 'always' });
    act(() => localeContext.setLocale(zh));
  });

  function open(props = {}) {
    view = openColorPicker({ gradientMode: ['single', 'gradient'], ...props });
    return view.picker;
  }

  function input(selector, value, displayedValue = value) {
    editInput(popupField(selector), value);
    expect(popupField(selector)).toHaveValue(displayedValue);
  }

  afterEach(() => {
    view?.unmount();
    view = undefined;
    jest.useRealTimers();
    localStorage.clear();
    act(() => localeContext.setLocale(zh));
  });

  afterAll(() => {
    configure({ enforceActions: 'never' });
  });

  it('localizes visible panel labels while keeping English aria labels on locale changes', () => {
    const picker = open({ preset: true });
    expect(popupField('.c7n-pro-color-picker-no-fill').textContent).toBe('无填充色');
    expect(popupField('.c7n-pro-color-picker-preset-opacity > span').textContent).toBe('透明度');
    expect(nodes('input[aria-label="Opacity"]')).toHaveLength(1);
    act(() => localeContext.setLocale(en));
    expect(popupField('.c7n-pro-color-picker-no-fill').textContent).toBe('No fill');
    expect(popupField('.c7n-pro-color-picker-preset-opacity > span').textContent).toBe('Opacity');
    expect(nodes('input[aria-label="Opacity"]')).toHaveLength(1);
    expect(nodes('[role="tab"]').map(tab => tab.textContent)).toEqual(['Solid', 'Gradient']);
    act(() => picker.handleModeChange('gradient'));
    expect(nodes('.c7n-pro-color-picker-stop-list-header span').map(node => node.textContent)).toEqual(['Position', 'Color value', 'Opacity']);
    expect(popupField('button.c7n-pro-color-picker-stop-add').getAttribute('aria-label')).toBe('Add color stop');
    expect(popupField('.c7n-pro-color-picker-direction-options button').getAttribute('aria-label')).toBe('Gradient direction 135 degrees');
    expect([...nodes('.c7n-pro-color-picker-stop-row')[0].querySelectorAll('input')].map(input => input.getAttribute('aria-label'))).toEqual([
      'Color stop 1 position', 'Color stop 1 color', 'Color stop 1 alpha',
    ]);
    expect(nodes('.c7n-pro-color-picker-stop-track button').map(button => button.getAttribute('aria-label'))).toEqual(['Color stop 0%', 'Color stop 100%']);
    expect(nodes('button[aria-label="Remove color stop 2"]')).toHaveLength(1);
    expect(nodes('button[aria-label="Gradient direction radial"]')).toHaveLength(1);
    expect(nodes('.c7n-pro-color-picker-direction-option > span').at(-1).textContent).toBe('Radial');
    expect(popupField('.c7n-pro-color-picker-gradient-style-title').textContent).toBe('Gradient style value');
    expect(nodes('textarea[aria-label="Gradient CSS"]')).toHaveLength(1);
    editInput(popupField('textarea'), 'invalid', 'input');
    fireEvent.blur(popupField('textarea'));
    expect(popupField('[role="alert"]').textContent).toBe('Please enter a valid gradient color');
    const labels = () => nodes('[aria-label]').map(node => node.getAttribute('aria-label'));
    const englishLabels = labels();
    act(() => localeContext.setLocale(zh));
    expect(labels()).toEqual(englishLabels);
    expect(nodes('.c7n-pro-color-picker-stop-list-header span').map(node => node.textContent)).toEqual(['位置', '色值', '不透明度']);
    expect(popupField('.c7n-pro-color-picker-preset-opacity > span').textContent).toBe('透明度');
    expect(popupField('.c7n-pro-color-picker-gradient-direction > span').textContent).toBe('渐变方向');
    expect(nodes('.c7n-pro-color-picker-direction-option > span').at(-1).textContent).toBe('径向');
    expect(popupField('.c7n-pro-color-picker-gradient-style-title').textContent).toBe('渐变样式值');
    expect(popupField('[role="alert"]').textContent).toBe('请输入有效的渐变颜色');
  });

  it('initializes and edits observable state with strict actions enabled', () => {
    view = renderColorPicker({ gradientMode: ['single', 'gradient'], defaultValue: '#123456', preset: true });
    const { picker } = view;
    expect(picker).toMatchObject({
      activeMode: 'single', stops: [], selectedStop: 0, gradientType: 'linear',
      gradientAngle: 135, gradientText: '', gradientError: false, stopColorDrafts: {}, gradientHidden: true,
      hueColor: undefined, gradienLeft: undefined, footerHex: undefined,
    });
    expect(picker.footerEditFlag).toBeUndefined();
    act(() => runInAction(() => { picker.gradientAngle = 90; }));
    expect(picker.gradientAngle).toBe(90);
    act(() => picker.setPopup(true));
    act(() => picker.onExpandChange({ stopPropagation: jest.fn() }));
    expect(picker.gradientHidden).toBe(false);
    expect(popupField('.c7n-pro-color-picker-custom-panel').style.display).toBe('block');
    act(() => picker.handleModeChange('gradient'));
    act(() => picker.setColor('#00ff00'));
    expect(popupField('input[name="Hex"]').value).toBe('00ff00');
    act(() => picker.handleNoFill());
    expect(nodes('.c7n-pro-color-picker-stop-row')).toHaveLength(2);
    expect(picker.getValue()).toBeUndefined();
  });

  it('uses the committed color when a controlled color edit is rejected', () => {
    const picker = open({ defaultValue: '#123456', onBeforeChange: () => false });
    act(() => picker.setColor('#abcdef'));
    act(() => picker.handleModeChange('gradient'));
    expect(parseColor(picker.stops[0].color)).toMatchObject(parseColor('#123456'));
  });

  it('renders popup content without initializing color state', () => {
    const picker = open({ defaultValue: '#123456' });
    act(() => runInAction(() => { picker.hueColor = undefined; }));
    const setColor = observeAction(picker, 'setColor');
    const hsv = { ...picker.HSV };
    const rgba = { ...picker.RGBA };
    try {
      picker.getPopupContent();
      expect(setColor).not.toHaveBeenCalled();
      expect(picker.hueColor).toBeUndefined();
      expect(picker.HSV).toEqual(hsv);
      expect(picker.RGBA).toEqual(rgba);
    } finally {
      setColor.mockRestore();
    }
  });

  it('keeps single color and gradient drafts across tab changes', () => {
    const picker = open({ defaultValue: '#12345680' });
    expect(popupField('[role="tablist"]')).toBeInTheDocument();
    act(() => picker.handleModeChange('gradient'));
    expect(parseGradient(picker.getValue()).stops).toHaveLength(2);
    const gradient = picker.getValue();
    act(() => picker.handleModeChange('single'));
    expect(picker.getValue()).toBe('#12345680');
    act(() => picker.handleModeChange('gradient'));
    expect(picker.getValue()).toBe(gradient);
  });

  it('places tabs inside the custom panel and initializes the gradient with 72% white', () => {
    const picker = open({ preset: true, defaultValue: '#000000' });
    expect(nodes('.c7n-pro-color-picker-custom-panel [role="tablist"]')).toHaveLength(1);
    act(() => picker.handleModeChange('gradient'));
    expect(picker.stops[1].color).toBe('#b8b8b8');
    act(() => picker.selectStop(picker.stops[1].id));
    act(() => picker.handleModeChange('single'));
    expect(picker.getValue()).toBe('#b8b8b8');
  });

  it('supports gradient-only mode without committing on open', () => {
    const onChange = jest.fn();
    const picker = open({ gradientMode: 'gradient', onChange });
    expect(picker.editingGradient).toBe(true);
    expect(picker.stops).toHaveLength(2);
    expect(popupField('[role="tablist"]')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    act(() => picker.setColor('#00ff00'));
    expect(parseGradient(picker.getValue()).stops[0].color).toBe('#00ff00');
  });

  it('adds, selects, moves and removes stops while retaining at least two', () => {
    const picker = open({ gradientMode: 'gradient' });
    picker.stopTrack.getBoundingClientRect = () => ({ left: 10, width: 200 });
    act(() => picker.handleStopTrackClick({ clientX: 110 }));
    expect(picker.stops).toHaveLength(3);
    const selected = picker.selectedStop;
    const event = { preventDefault: jest.fn(), stopPropagation: jest.fn() };
    act(() => picker.handleStopMouseDown(event, selected));
    act(() => document.dispatchEvent(new MouseEvent('mousemove', { clientX: 310 })));
    expect(picker.stops.find(stop => stop.id === selected).position).toBe(100);
    act(() => picker.setPopup(false));
    expect(picker.popup).toBe(true);
    act(() => document.dispatchEvent(new MouseEvent('mouseup')));
    act(() => document.dispatchEvent(new MouseEvent('mousemove', { clientX: 10 })));
    expect(picker.stops.find(stop => stop.id === selected).position).toBe(100);
    act(() => picker.updateStopPosition(-20));
    expect(picker.sortedStops[0].position).toBe(0);
    act(() => picker.removeStop());
    act(() => picker.removeStop());
    expect(picker.stops).toHaveLength(2);
    act(() => picker.setPopup(false));
    expect(picker.popup).toBe(false);
  });

  it('edits every stop row and applies preset opacity to all stops', () => {
    const picker = open({ gradientMode: 'gradient' });
    const second = picker.sortedStops[1].id;
    act(() => picker.updateStopColor(second, '#00ff00'));
    act(() => picker.updateStopPosition(72.5, second));
    expect(picker.stops.find(stop => stop.id === second)).toMatchObject({ color: '#00ff00', position: 72.5 });
    act(() => picker.changeOpacity(0.375));
    expect(picker.stops.map(stop => parseColor(stop.color).a)).toEqual([0.375, 0.375]);
    expect(parseColor(picker.currentStopColor).a).toBeCloseTo(0.375, 2);
  });

  it('supports incremental row edits, row deletion and decimal preset opacity', () => {
    const picker = open({ preset: true, gradientMode: 'gradient' });
    editInput(popupField('input[aria-label="Color stop 2 color"]'), '#', 'change');
    expect(popupField('input[aria-label="Color stop 2 color"]').value).toBe('#');
    editInput(popupField('input[aria-label="Color stop 2 color"]'), '#123456', 'change');
    editInput(popupField('input[aria-label="Color stop 2 position"]'), '72.5', 'change');
    expect(picker.sortedStops[1].position).toBe(100);
    fireEvent.blur(popupField('input[aria-label="Color stop 2 position"]'));
    expect(picker.currentStopColor).toBe('#123456');
    editInput(popupField('input[aria-label="Opacity"]'), '0.375', 'change');
    expect(picker.stops.map(stop => parseColor(stop.color).a)).toEqual([0.375, 0.375]);
    expect(popupField('input[aria-label="Opacity"]').getAttribute('max')).toBe('1');
    expect(popupField('input[aria-label="Opacity"]').value).toBe('0.38');
    fireEvent.click(popupField('button.c7n-pro-color-picker-stop-add'));
    expect(nodes('.c7n-pro-color-picker-stop-row')).toHaveLength(3);
    expect(nodes('.c7n-pro-color-picker-stop-row')[1].querySelector('input').value).toBe('36.25');
    expect(nodes('.c7n-pro-color-picker-stop-row')[1].querySelector('input[aria-label="Color stop 2 alpha"]').value).toBe('0.38');
    fireEvent.click(popupField('button[aria-label="Remove color stop 2"]'));
    expect(nodes('.c7n-pro-color-picker-stop-row')).toHaveLength(2);
    expect(popupField('button[aria-label="Remove color stop 1"]')).toHaveAttribute('aria-disabled', 'true');
    expect(nodes('.c7n-pro-color-picker-popup-footer-input-rgba input')).toHaveLength(4);
  });

  it('inserts interpolated RGBA stops in the largest gap regardless of selection', () => {
    const picker = open({ gradientMode: 'gradient', defaultValue: 'linear-gradient(135deg, #000 0%, rgba(100, 50, 0, 0.2) 20%, rgba(200, 150, 100, 0.8) 100%)' });
    act(() => picker.selectStop(picker.sortedStops[0].id));
    fireEvent.click(popupField('button[aria-label="Add color stop"]'));
    expect(picker.sortedStops[2].position).toBe(60);
    expect(parseColor(picker.currentStopColor)).toEqual({ r: 150, g: 100, b: 50, a: 0.5 });
    act(() => picker.addStop());
    expect(picker.sortedStops[2].position).toBe(40);
    expect(parseColor(picker.currentStopColor)).toEqual({ r: 125, g: 75, b: 25, a: 0.35 });
  });

  it('interpolates track insertions and handles coincident stops', () => {
    const picker = open({ gradientMode: 'gradient', defaultValue: 'linear-gradient(90deg, #000 0%, #fff 100%)' });
    act(() => picker.addStop(25));
    expect(parseColor(picker.currentStopColor)).toEqual({ r: 64, g: 64, b: 64, a: 1 });
    act(() => picker.loadGradient(parseGradient('linear-gradient(90deg, #000 50%, #fff 50%)')));
    act(() => picker.addStop());
    expect(picker.sortedStops).toHaveLength(3);
    expect(picker.sortedStops[2].position).toBe(50);
    expect(parseColor(picker.currentStopColor)).toEqual({ r: 255, g: 255, b: 255, a: 1 });
  });

  it('renders the title before tabs and orders gradient controls', () => {
    const picker = open({ preset: true, gradientMode: 'gradient' });
    const editor = popupField('.c7n-pro-color-picker-gradient-editor');
    expect(nodes('.c7n-pro-color-picker-gradient-preview')).toHaveLength(0);
    expect(Array.from(editor.children).map(node => node.className).slice(0, 3)).toEqual([
      'c7n-pro-color-picker-popup-view', 'c7n-pro-color-picker-stop-track', 'c7n-pro-color-picker-stop-list-header',
    ]);
    expect(nodes('.c7n-pro-color-picker-custom-panel > .c7n-pro-color-picker-popup-view-picker-name')).toHaveLength(1);
    const panel = popupField('.c7n-pro-color-picker-custom-panel');
    expect(panel.firstElementChild.className).toBe('c7n-pro-color-picker-popup-view-picker-name');
    expect(nodes('.c7n-pro-color-picker-stop-list-header .icon-add')).toHaveLength(1);
    expect(nodes('.c7n-pro-color-picker-stop-list-header span').map(node => node.textContent)).toEqual(['位置', '色值', '不透明度']);
    expect(popupField('.c7n-pro-color-picker-stop-track-color').style.background).toBe('linear-gradient(90deg, #ff0000 0%, #ffb8b8 100%)');
    expect([...nodes('.c7n-pro-color-picker-stop-row')[0].querySelectorAll('input')].map(input => input.getAttribute('aria-label'))).toEqual([
      'Color stop 1 position', 'Color stop 1 color', 'Color stop 1 alpha',
    ]);
    expect(nodes('.c7n-pro-color-picker-stop-row')[0].querySelectorAll('input.c7n-pro-color-picker-stop-color')).toHaveLength(1);
    expect(nodes('.c7n-pro-color-picker-stop-row .icon-remove')).toHaveLength(2);
    expect(nodes('.c7n-pro-color-picker-stop-add .icon-add')).toHaveLength(1);
    expect(nodes('.c7n-pro-color-picker-direction-options button').map(button => button.getAttribute('aria-label'))).toEqual([
      'Gradient direction 135 degrees', 'Gradient direction 90 degrees', 'Gradient direction 225 degrees', 'Gradient direction 315 degrees', 'Gradient direction 180 degrees', 'Gradient direction 45 degrees', 'Gradient direction radial',
    ]);
    expect(nodes('.c7n-pro-color-picker-direction-option > span').map(label => label.textContent)).toEqual([
      '135°', '90°', '-135°', '-45°', '-180°', '45°', '径向',
    ]);
    expect(popupField('.c7n-pro-color-picker-gradient-style-title').textContent).toBe('渐变样式值');
    expect(popupField('.c7n-pro-color-picker-preset-opacity').textContent).not.toContain('%');
    editInput(popupField('input[aria-label="Color stop 2 alpha"]'), '0.123', 'change');
    expect(parseColor(picker.sortedStops[1].color).a).toBe(0.12);
    expect(parseColor(picker.sortedStops[0].color).a).toBe(1);
    editInput(popupField('input[aria-label="Color stop 2 alpha"]'), '2', 'change');
    expect(parseColor(picker.sortedStops[1].color).a).toBe(1);
    editInput(popupField('input[aria-label="Color stop 2 alpha"]'), '-1', 'change');
    expect(parseColor(picker.sortedStops[1].color).a).toBe(0);
  });

  it.each([false, true])('keeps the picker title above native second-level tabs with preset %s', preset => {
    const picker = open({ preset, defaultValue: 'rgba(255, 184, 100, 0.375)' });
    ['single', 'gradient'].forEach(mode => {
      act(() => picker.handleModeChange(mode));
      const panel = popupField('.c7n-pro-color-picker-custom-panel');
      expect(panel.firstElementChild.className).toBe('c7n-pro-color-picker-popup-view-picker-name');
      expect(panel.children[1].classList.contains('c7n-tabs-second-level')).toBe(true);
      expect(nodes('.c7n-pro-color-picker-mode-tabs .c7n-pro-color-picker-popup-view-picker-name')).toHaveLength(0);
      expect(nodes('.c7n-pro-color-picker-popup-footer-input-rgba input').map(input => Number(input.value))).toEqual([255, 184, 100, 0.38]);
      expect(Array.from(panel.children).map(node => node.className)).toMatchSnapshot(mode);
    });
  });

  it('shows compact HEX without changing CSS and preserves alpha and color drafts during edits', () => {
    const value = 'linear-gradient(90deg, rgba(255, 184, 100, 0.375) 0%, #12345680 100%)';
    const onChange = jest.fn();
    const picker = open({ defaultValue: value, onChange });
    const input = () => popupField('input[aria-label="Color stop 1 color"]');
    expect(input().value).toBe('#ffb864');
    expect(popupField('input[aria-label="Color stop 2 color"]').value).toBe('#123456');
    expect(picker.getValue()).toBe(value);
    expect(onChange).not.toHaveBeenCalled();
    editInput(input(), '#', 'change');
    expect(input().value).toBe('#');
    expect(picker.getValue()).toBe(value);
    editInput(input(), '#abcdef', 'change');
    expect(input().value).toBe('#abcdef');
    expect(parseColor(picker.currentStopColor)).toEqual({ r: 171, g: 205, b: 239, a: 0.375 });
    fireEvent.blur(input());
    expect(input().value).toBe('#abcdef');
    editInput(input(), '#1234', 'change');
    expect(input().value).toBe('#1234');
    expect(parseColor(picker.currentStopColor).a).toBe(0.375);
    fireEvent.blur(input());
    expect(input().value).toBe('#112233');
    editInput(input(), 'rgba(10, 20, 30, 0.123456)', 'change');
    expect(input().value).toBe('rgba(10, 20, 30, 0.123456)');
    fireEvent.blur(input());
    expect(input().value).toBe('#0a141e');
    expect(parseColor(picker.currentStopColor).a).toBe(0.375);
    expect(picker.getValue()).toContain('#0a141e60 0%');
    expect(picker.getValue()).toContain('#12345680 100%');
  });

  it.each(['abc', 'abcd', 'abcdef', 'abcdef80', 'ab', 'abcde', 'xyz', ''])('normalizes unprefixed stop draft %s only on blur', draft => {
    const onChange = jest.fn();
    const picker = open({ defaultValue: 'linear-gradient(90deg, rgba(10, 20, 30, 0.375) 0%, #ffffff 100%)', onChange });
    const original = picker.getValue();
    const field = () => popupField('input[aria-label="Color stop 1 color"]');
    editInput(field(), draft, 'change');
    expect(field().value).toBe(draft);
    expect(picker.getValue()).toBe(original);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(field());
    const parsed = parseColor(`#${draft}`);
    expect(parseColor(picker.sortedStops[0].color)).toEqual(parsed ? { ...parsed, a: 0.375 } : { r: 10, g: 20, b: 30, a: 0.375 });
    expect(field().value).toBe(parsed ? picker.rgbToHEX(parsed.r, parsed.g, parsed.b, 1) : '#0a141e');
    expect(onChange).toHaveBeenCalledTimes(parsed ? 1 : 0);
  });

  it.each(['#abcdef80', '#abcdef'])('preserves stop alpha through every actual input deletion from %s', hex => {
    const picker = open({ defaultValue: 'linear-gradient(90deg, rgba(10, 20, 30, 0.375) 0%, #12345680 100%)' });
    const selector = 'input[aria-label="Color stop 1 color"]';
    input(selector, hex);
    let previous = parseColor(hex);
    for (let length = hex.length - 1; length >= 0; length -= 1) {
      const value = hex.slice(0, length);
      input(selector, value);
      previous = parseColor(value) || previous;
      expect(parseColor(picker.currentStopColor)).toEqual({ ...previous, a: 0.375 });
      expect(parseColor(parseGradient(picker.getValue()).stops[0].color).a).toBeCloseTo(0.375, 2);
      expect(popupField('input[aria-label="Color stop 1 alpha"]').value).toBe('0.38');
      expect(parseColor(picker.sortedStops[1].color).a).toBe(128 / 255);
    }
    fireEvent.blur(popupField(selector));
    expect(popupField(selector).value).toBe('#aabbcc');
    expect(parseColor(picker.currentStopColor).a).toBe(0.375);
  });

  it.each([
    '#abc', '#abcd', '#abcdef', '#abcdef80',
    'rgb(10, 20, 30)', 'rgba(10, 20, 30, 0.1)',
    'rgb(10 20 30 / 10%)', 'rgba(10% 20% 30% / 20%)',
  ])('changes only RGB through actual color input %s', value => {
    const picker = open({ defaultValue: 'linear-gradient(90deg, rgba(1, 2, 3, 0.375) 0%, #fff 100%)' });
    input('input[aria-label="Color stop 1 color"]', value);
    expect(parseColor(picker.currentStopColor)).toEqual({ ...parseColor(value), a: 0.375 });
  });

  it.each(['#abcd', '#abcdef80', 'rgba(10, 20, 30, 0.123456)'])('uses parsed alpha for the first actual color input %s on an empty stop', value => {
    const picker = open({ gradientMode: 'gradient' });
    act(() => picker.handleNoFill());
    input('input[aria-label="Color stop 1 color"]', value);
    expect(parseColor(picker.currentStopColor)).toEqual(parseColor(value));
    expect(picker.getValue()).toBeUndefined();
    input('input[aria-label="Color stop 2 color"]', '#fff');
    expect(parseColor(parseGradient(picker.getValue()).stops[0].color).a).toBeCloseTo(parseColor(value).a, 2);
    input('input[aria-label="Color stop 1 color"]', '#1234');
    expect(parseColor(picker.currentStopColor)).toEqual({ ...parseColor('#1234'), a: parseColor(value).a });
  });

  it.each([0, 1])('preserves existing endpoint alpha %s for RGBA and HEX color inputs', alpha => {
    const picker = open({ defaultValue: `linear-gradient(90deg, rgba(1, 2, 3, ${alpha}) 0%, #fff 100%)` });
    ['rgba(10, 20, 30, 0.5)', '#abcdef80', '#abcd'].forEach(value => {
      input('input[aria-label="Color stop 1 color"]', value);
      expect(parseColor(picker.currentStopColor)).toEqual({ ...parseColor(value), a: alpha });
    });
  });

  it('allows actual row Alpha, footer RGBA alpha and footer HEX alpha inputs to change alpha independently', () => {
    const picker = open({ defaultValue: 'linear-gradient(90deg, rgba(10, 20, 30, 0.375) 0%, #fff 100%)' });
    input('input[aria-label="Color stop 1 color"]', '#abcd');
    input('input[aria-label="Color stop 1 alpha"]', '0.123456', '0.12');
    expect(parseColor(picker.currentStopColor)).toEqual({ r: 170, g: 187, b: 204, a: 0.12 });
    expect(picker.stopColorDrafts).toEqual({});
    input('input[name="a"]', '0.5');
    expect(parseColor(picker.currentStopColor).a).toBeCloseTo(0.5, 2);
    input('input[name="Hex"]', '12345680');
    expect(parseColor(picker.currentStopColor)).toEqual(parseColor('#12345680'));
    expect(parseColor(picker.sortedStops[1].color).a).toBe(1);
    expect(parseColor(parseGradient(picker.getValue()).stops[0].color)).toEqual(parseColor('#12345680'));
  });

  it('uses decimal preset alpha for single colors including endpoints', () => {
    const picker = open({ preset: true, defaultValue: 'rgba(10, 20, 30, 0.375)' });
    const input = () => popupField('input[aria-label="Opacity"]');
    expect(input().value).toBe('0.38');
    editInput(input(), '0', 'change');
    expect(parseColor(picker.getValue()).a).toBe(0);
    editInput(input(), '1', 'change');
    expect(parseColor(picker.getValue()).a).toBe(1);
  });

  it('updates selected stop color through HEX and RGBA inputs', () => {
    const picker = open({ gradientMode: 'gradient' });
    editInput(popupField('input[name="Hex"]'), '00ff00', 'input');
    expect(picker.currentStopColor).toBe('#00ff00');
    const previous = picker.getValue();
    editInput(popupField('input[name="Hex"]'), 'invalid');
    expect(picker.getValue()).toBe(previous);
    editInput(popupField('input[name="a"]'), '0.5');
    expect(parseColor(picker.currentStopColor).a).toBeCloseTo(0.5, 2);
    editInput(popupField('input[name="r"]'), '-20');
    expect(parseColor(picker.currentStopColor).r).toBe(0);
    expect(parseGradient(picker.getValue())).toBeDefined();
  });

  it('preserves pixel stops through loading, editing and mode changes', () => {
    const value = 'repeating-linear-gradient(to top left, lightpink, lightpink 5px, white 5px, white 10px)';
    const picker = open({ defaultValue: value });
    expect(picker.gradientStopUnit).toBe('px');
    expect(picker.gradientValue).toBe('repeating-linear-gradient(315deg, #ffb6c1 0px, #ffb6c1 5px, #ffffff 5px, #ffffff 10px)');
    expect(nodes('.c7n-pro-color-picker-stop-position > span').map(node => node.textContent)).toEqual(['px', 'px', 'px', 'px']);
    expect(popupField('input[aria-label="Color stop 4 position"]')).not.toHaveAttribute('max');
    expect(nodes('.c7n-pro-color-picker-stop-track button').map(node => node.style.left)).toEqual(['0%', '50%', '50%', '100%']);
    expect(popupField('.c7n-pro-color-picker-stop-track-color').style.background).toBe('linear-gradient(90deg, #ffb6c1 0%, #ffb6c1 50%, #ffffff 50%, #ffffff 100%)');
    picker.stopTrack.getBoundingClientRect = () => ({ left: 10, width: 200 });
    expect(picker.getStopPosition({ clientX: 110 })).toBe(5);
    act(() => picker.updateStopPosition(250, picker.sortedStops[3].id));
    expect(parseGradient(picker.getValue()).stops[3].position).toBe(250);
    expect(picker.getStopPosition({ clientX: 110 })).toBe(125);
    act(() => picker.addStop(500));
    expect(picker.sortedStops[4].position).toBe(250);
    act(() => picker.handleModeChange('single'));
    act(() => picker.handleModeChange('gradient'));
    expect(parseGradient(picker.getValue()).stopUnit).toBe('px');
    act(() => picker.handleDirectionChange({ target: { value: 'radial' } }));
    expect(parseGradient(picker.getValue())).toMatchObject({ type: 'radial', stopUnit: 'px' });
    nodes('.c7n-pro-color-picker-direction-options button').forEach(button => {
      expect(button.style.background).toContain('250px');
    });
    act(() => picker.loadGradient(parseGradient('linear-gradient(#000 0px, #fff 0px)')));
    expect(picker.stopPositionRange).toBe(1);
    picker.stopTrack.getBoundingClientRect = () => ({ left: 10, width: 200 });
    expect(picker.getStopPosition({ clientX: 110 })).toBe(0.5);
    act(() => picker.handleNoFill());
    expect(picker.gradientStopUnit).toBeUndefined();
    act(() => picker.loadGradient(parseGradient(value)));
    act(() => picker.loadGradient(parseGradient('linear-gradient(#000, #fff)')));
    expect(picker.gradientStopUnit).toBeUndefined();
    act(() => picker.updateStopPosition(250, picker.sortedStops[1].id));
    expect(picker.sortedStops[1].position).toBe(100);
  });

  it('supports radial and linear directions', () => {
    const picker = open({ gradientMode: 'gradient' });
    act(() => picker.handleDirectionChange({ target: { value: 'radial' } }));
    expect(parseGradient(picker.getValue()).type).toBe('radial');
    act(() => picker.handleDirectionChange({ target: { value: '45' } }));
    expect(parseGradient(picker.getValue())).toMatchObject({ type: 'linear', angle: 45 });
    expect(nodes('button[aria-label="Gradient direction 45 degrees"] .icon-check')).toHaveLength(1);
    expect(nodes('button[aria-label="Gradient direction 0 degrees"]')).toHaveLength(0);
    fireEvent.click(popupField('button[aria-label="Gradient direction radial"]'));
    expect(parseGradient(picker.getValue()).type).toBe('radial');
  });

  it('validates TextArea on blur and preserves the last valid value on errors', () => {
    const picker = open({ defaultValue: 'linear-gradient(90deg, #ff0000 0%, #0000ff 100%)' });
    const previous = picker.getValue();
    editInput(popupField('textarea'), 'bad gradient', 'input');
    expect(picker.getValue()).toBe(previous);
    fireEvent.blur(popupField('textarea'));
    expect(picker.gradientError).toBe(true);
    expect(picker.getValue()).toBe(previous);
    expect(nodes('[role="alert"]')).toHaveLength(1);
    const value = 'radial-gradient(at center, rgba(0, 0, 0, 0.5) 0%, #fff 100%)';
    editInput(popupField('textarea'), value);
    fireEvent.blur(popupField('textarea'));
    expect(picker.gradientError).toBe(false);
    expect(parseGradient(picker.getValue()).type).toBe('radial');
  });

  it('keeps preset and opacity editing open in both modes', () => {
    const picker = open({ preset: true, defaultValue: '#123456' });
    act(() => picker.handlePreset('#00ff00'));
    expect(picker.popup).toBe(true);
    expect(picker.getValue()).toBe('#00ff00');
    act(() => picker.changeOpacity(0.5));
    expect(parseColor(picker.getValue()).a).toBeCloseTo(0.5, 2);
    act(() => picker.handleModeChange('gradient'));
    act(() => picker.handlePreset('#0000ff'));
    act(() => picker.changeOpacity(0.25));
    expect(picker.popup).toBe(true);
    expect(parseColor(picker.currentStopColor)).toMatchObject({ b: 255 });
    expect(parseColor(picker.currentStopColor).a).toBeCloseTo(0.25, 2);
  });

  it('rebuilds the gradient from a preset with 72% white and clears drafts', () => {
    const picker = open({ preset: true, gradientMode: ['single', 'gradient'], defaultValue: '#000000' });
    act(() => picker.handleModeChange('gradient'));
    const stopId = picker.selectedStop;
    act(() => picker.updateStopColor(stopId, '#123456'));
    runInAction(() => {
      picker.stopColorDrafts = { [stopId]: '#123456' };
    });
    act(() => picker.handleModeChange('single'));
    act(() => picker.handlePreset('#ff0000'));
    act(() => picker.handleModeChange('gradient'));
    expect(picker.stops).toHaveLength(2);
    expect(picker.stops[0].color).toBe('#ff0000');
    expect(picker.stops[1].color).toBe('#ffb8b8');
    act(() => picker.addStop());
    act(() => picker.handleDirectionChange({ target: { value: 'radial' } }));
    act(() => picker.handlePreset('#0000ff'));
    expect(parseGradient(picker.getValue())).toEqual({
      type: 'linear', angle: 135, stops: [{ color: '#0000ff', position: 0 }, { color: '#b8b8ff', position: 100 }],
    });
    runInAction(() => {
      picker.stopColorDrafts = { [picker.selectedStop]: '#bad' };
    });
    editInput(popupField('input[name="Hex"]'), 'invalid');
    act(() => picker.handleGradientTextInput({ target: { value: 'bad gradient' } }));
    act(() => picker.handleNoFill());
    expect(picker.stopColorDrafts).toEqual({});
    expect(picker.footerHex).toBeUndefined();
    expect(picker.gradientText).toBe('');
    expect(picker.stops.map(stop => stop.color)).toEqual(['', '']);
    expect(picker.getValue()).toBeUndefined();
  });

  it.each([[0, 100], [200, 0], [0, 0]])('ignores panel clicks with dimensions %s by %s', (width, height) => {
    const onChange = jest.fn();
    const picker = open({ defaultValue: '#123456', onChange });
    const hsv = { ...picker.HSV };
    const rgba = { ...picker.RGBA };
    picker.gradient.getBoundingClientRect = () => ({ left: 10, top: 20, width, height });
    act(() => picker.handleGPClick({ clientX: 110, clientY: 70 }));
    expect(picker.getValue()).toBe('#123456');
    expect(picker.HSV).toEqual(hsv);
    expect(picker.RGBA).toEqual(rgba);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('ignores zero-width sliders and applies valid opacity clicks and drags', () => {
    const onChange = jest.fn();
    const picker = open({ preset: true, defaultValue: '#ff0000', onChange });
    act(() => picker.handleHueClick({ clientX: 100 }));
    act(() => picker.handleOpacityClick({ clientX: 100 }));
    act(() => picker.handlePresetOpacityClick({ clientX: 100 }));
    expect(picker.getValue()).toBe('#ff0000');
    expect(Object.values(picker.HSV).every(Number.isFinite)).toBe(true);
    expect(Object.values(picker.RGBA).every(Number.isFinite)).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
    picker.opacity.getBoundingClientRect = () => ({ left: 10, width: 200 });
    act(() => picker.handleOpacityClick({ clientX: 110 }));
    expect(picker.getValue()).toBe('#ff000080');
    picker.presetOpacity.getBoundingClientRect = () => ({ left: 10, width: 200 });
    act(() => picker.handlePresetOpacityMouseDown({ preventDefault: jest.fn() }));
    act(() => document.dispatchEvent(new MouseEvent('mousemove', { clientX: 60 })));
    expect(parseColor(picker.getValue()).a).toBe(0.25);
    act(() => picker.setPopup(false));
    expect(picker.popup).toBe(true);
    act(() => document.dispatchEvent(new MouseEvent('mouseup')));
    act(() => document.dispatchEvent(new MouseEvent('mousemove', { clientX: 210 })));
    expect(parseColor(picker.getValue()).a).toBe(0.25);
    act(() => picker.setPopup(false));
    expect(picker.popup).toBe(false);
  });

  it('keeps color geometry finite for zero and valid dimensions', () => {
    const picker = open({ defaultValue: '#123456' });
    const pointer = document.createElement('div');
    const wrap = document.createElement('div');
    wrap.getBoundingClientRect = () => ({ left: 10, top: 20, width: 0, height: 0 });
    pointer.getBoundingClientRect = () => ({ width: 0, height: 0 });
    expect(picker.setGradientPointer(20, 30, pointer, wrap, true)).toEqual({ left: 0, top: 0 });
    expect(pointer.style.left).toBe('0px');
    expect(pointer.style.top).toBe('0px');
    expect(picker.positionToHSV(0, 0, 0, 0)).toEqual(picker.HSV);
    wrap.getBoundingClientRect = () => ({ left: 10, top: 20, width: 200, height: 100 });
    pointer.getBoundingClientRect = () => ({ width: 10, height: 6 });
    expect(picker.setGradientPointer(110, 70, pointer, wrap, true)).toEqual({ left: 100, top: 50 });
    expect(pointer.style.left).toBe('95px');
    expect(pointer.style.top).toBe('47px');
    expect(picker.positionToHSV(100, 50, 200, 100)).toMatchObject({ s: 0.5, v: 0.5 });
  });

  it('keeps internal focus open and closes for an external blur', () => {
    jest.useFakeTimers();
    const picker = open({ defaultValue: '#123456' });
    const trigger = view.editor;
    const popupInput = popupField('input');
    act(() => trigger.focus());
    act(() => popupInput.focus());
    expect(popupInput).toHaveFocus();
    expect(popup()).toBeVisible();
    const outside = document.body.appendChild(document.createElement('button'));
    try {
      act(() => outside.focus());
      act(() => jest.advanceTimersByTime(50));
    } finally {
      outside.remove();
    }
    expect(picker.popup).toBe(false);
  });

  it('synchronizes controlled gradient updates without emitting changes', () => {
    const onChange = jest.fn();
    const picker = open({ value: 'linear-gradient(90deg, #000 0%, #fff 100%)', onChange });
    view.rerender(<ColorPicker ref={view.ref} gradientMode={['single', 'gradient']} value="radial-gradient(at center, #f00 0%, #0f0 100%)" onChange={onChange} />);
    expect(picker.gradientType).toBe('radial');
    expect(picker.currentStopColor).toBe('#f00');
    expect(onChange).not.toHaveBeenCalled();
  });
});
