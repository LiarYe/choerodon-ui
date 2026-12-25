import { fireEvent } from '../../../tests/helpers/test-utils';
import { openColorPicker, popup } from './test-palette';

describe('ColorPicker preset selection', () => {
  const palette = '.c7n-pro-color-picker-popup-view-palettes';
  const block = palette + '-block';
  const active = block + '-active';
  const storageKey = 'color.picker.customized.used';
  const palettes = () => [...popup().querySelectorAll(palette)];

  beforeEach(() => jest.useFakeTimers());

  afterEach(() => {
    jest.useRealTimers();
    localStorage.removeItem(storageKey);
  });

  function open(defaultValue, onChange) {
    return openColorPicker({ preset: true, defaultValue, onChange });
  }

  function expectRecentUnselected() {
    expect(palettes()[2].querySelector(active)).not.toBeInTheDocument();
    expect(palettes()[2].querySelector('i.icon-check')).not.toBeInTheDocument();
  }

  it.each([
    ['#E6E9F0', [1, 1]],
    ['#FFFFFF', [0, 1]],
  ])('selects %s only in the preset palettes when recent colors contain the same color', (color, counts) => {
    localStorage.setItem(storageKey, JSON.stringify([color, color]));
    open(color);
    expect(palettes()).toHaveLength(3);
    expect(palettes().slice(0, 2).map(group => group.querySelectorAll(active).length)).toEqual(counts);
    expect(popup().querySelectorAll(active + ' i.icon-check')).toHaveLength(counts.reduce((sum, count) => sum + count, 0));
    expectRecentUnselected();
  });

  it.each(['#FFFFFF', '#F2F2F2', '#123456'])('keeps recent %s clickable without an active class or check', color => {
    const onChange = jest.fn();
    localStorage.setItem(storageKey, JSON.stringify([color]));
    const { editor } = open('#000000', onChange);
    fireEvent.click(palettes()[2].querySelector(block));
    expect(editor).toHaveValue(color);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(color, '#000000', undefined);
    expectRecentUnselected();
    expect(popup().querySelectorAll(active)).toHaveLength(color === '#FFFFFF' ? 1 : 0);
  });

  it.each([
    ['#fff', 1], ['rgba(255, 255, 255, 1)', 1], ['rgba(255, 255, 255, 0.5)', 0],
    [undefined, 0], ['', 0], ['invalid', 0], ['linear-gradient(#000, #fff)', 0],
  ])('matches preset selection by RGBA for %s without selecting recent colors', (value, count) => {
    localStorage.setItem(storageKey, JSON.stringify(['#FFFFFF']));
    open(value);
    expect(palettes()[0].querySelector(active)).not.toBeInTheDocument();
    expect(palettes()[1].querySelectorAll(active)).toHaveLength(count);
    expect(palettes()[1].querySelectorAll('i.icon-check')).toHaveLength(count);
    expectRecentUnselected();
  });

  it.each([
    ['#E6E9F0', 0, 2],
    ['#FFFFFF', 1, 1],
  ])('moves selection to clicked preset %s without selecting matching recent colors', (color, index, count) => {
    const onChange = jest.fn();
    localStorage.setItem(storageKey, JSON.stringify([color]));
    const { editor } = open('#000000', onChange);
    fireEvent.click(palettes()[index].querySelector(block));
    expect(editor).toHaveValue(color);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(color, '#000000', undefined);
    expect(palettes()[index].querySelector(active)).toHaveStyle({ backgroundColor: color });
    expect(popup().querySelectorAll(active)).toHaveLength(count);
    expect(popup().querySelectorAll(active + ' i.icon-check')).toHaveLength(count);
    expectRecentUnselected();
  });
});
