import React, { createRef } from 'react';
import { act, render, screen } from '../../../tests/helpers/test-utils';
import { getObserverTree, runInAction } from 'mobx';
import { observer } from 'mobx-react';
import TextArea from '../TextArea';
import TextAreaEntry from '..';
import IntlField from '../../intl-field';
import IntlFieldClass from '../../intl-field/IntlField';
import Mentions from '../../mentions';
import MentionsClass from '../../mentions/Mentions';
import * as Pro from '../../index';

describe('TextArea observer inheritance', () => {
  it('preserves constructor, prototype, static and entry identities', () => {
    expect(TextAreaEntry).toBe(TextArea);
    expect(Pro.TextArea).toBe(TextArea);
    expect(Pro.IntlField).toBe(IntlFieldClass);
    expect(Pro.Mentions).toBe(MentionsClass);
    expect(IntlField).toBe(IntlFieldClass);
    expect(Mentions).toBe(MentionsClass);
    expect(TextArea.name).toBe('TextArea');
    expect(TextArea.displayName).toBe('TextArea');
    expect(Object.hasOwnProperty.call(TextArea, 'defaultProps')).toBe(true);
    expect(Object.hasOwnProperty.call(TextArea, '__PRO_TEXTAREA')).toBe(true);
    expect(TextArea.defaultProps.suffixCls).toBe('textarea');
    [IntlField, Mentions].forEach(Component => {
      expect(Object.getPrototypeOf(Component)).toBe(TextArea);
      expect(Object.getPrototypeOf(Component.prototype)).toBe(TextArea.prototype);
      expect(Component.__PRO_TEXTAREA).toBe(true);
      expect(Component.prototype.render).toBe(TextArea.prototype.render);
    });
    expect(IntlField.defaultProps.rows).toBe(3);
    expect(Mentions.defaultProps.rows).toBe(1);
    expect(Mentions.Option).toBeDefined();
    expect(Mentions.getMentions('@alice')).toEqual([{ mentionsKey: '@', value: 'alice' }]);
    class DuplicateObserver extends TextArea {}
    expect(() => observer(DuplicateObserver)).toThrow(/already been declared/);
  });

  it.each([TextArea, IntlField, Mentions])('reacts to inherited state and disposes %p', Component => {
    const ref = createRef();
    const { unmount } = render(<Component ref={ref} defaultValue="hello" />);
    const instance = ref.current;
    const forceUpdate = jest.spyOn(instance, 'forceUpdate');
    try {
      expect(instance).toBeInstanceOf(TextArea);
      expect(instance).toBeInstanceOf(Component);
      expect(instance.constructor).toBe(Component);
      expect(getObserverTree(instance, 'text').observers.length).toBeGreaterThan(0);
      act(() => {
        runInAction(() => { instance.text = 'changed'; });
      });
      expect(screen.getByRole('textbox')).toHaveValue('changed');
      expect(forceUpdate).toHaveBeenCalled();
    } finally {
      unmount();
    }
    expect(getObserverTree(instance, 'text').observers || []).toHaveLength(0);
    forceUpdate.mockClear();
    act(() => {
      runInAction(() => { instance.text = 'after unmount'; });
    });
    expect(forceUpdate).not.toHaveBeenCalled();
  });

  it('preserves IntlField prefixes after prop updates and mode changes', () => {
    const { container, rerender } = render(<IntlField />);
    rerender(<IntlField readOnly />);
    expect(screen.getByRole('textbox')).toHaveAttribute('readonly');
    expect(container.querySelector('.c7n-pro-input-suffix')).toBeInTheDocument();
    rerender(<IntlField type="multipleLine" />);
    expect(container.querySelector('textarea.c7n-pro-textarea')).toBeInTheDocument();
    rerender(<IntlField type="multipleLine" displayOutput />);
    expect(container.querySelector('.c7n-pro-output')).toBeInTheDocument();
    rerender(<IntlField type="singleLine" />);
    expect(container.querySelector('input.c7n-pro-input')).toBeInTheDocument();
    expect(container.querySelector('.c7n-pro-input-suffix')).toBeInTheDocument();
    rerender(<IntlField type="singleLine" prefixCls="custom-intl" />);
    expect(screen.getByRole('textbox')).toHaveClass('custom-intl');
    rerender(<IntlField type="singleLine" />);
    expect(container.querySelector('.c7n-pro-input-suffix')).toBeInTheDocument();
  });

  it('tracks IntlField own loading state and runs inherited cleanup', () => {
    const ref = createRef();
    const { container, unmount } = render(<IntlField ref={ref} />);
    const instance = ref.current;
    const close = jest.fn();
    const removeListener = jest.spyOn(window, 'removeEventListener');
    try {
      expect(container.querySelector('.c7n-progress')).toBeNull();
      act(() => { instance.setLoading(true); });
      expect(container.querySelector('.c7n-progress')).not.toBeNull();
      expect(getObserverTree(instance, 'loading').observers.length).toBeGreaterThan(0);
      instance.modal = { close };
    } finally {
      unmount();
    }
    expect(close).toHaveBeenCalledTimes(1);
    expect(removeListener).toHaveBeenCalledWith('resize', instance.handleWindowResize, false);
    removeListener.mockRestore();
    expect(getObserverTree(instance, 'loading').observers || []).toHaveLength(0);
  });

  it('tracks Mentions own measuring state and releases its subscription', () => {
    const ref = createRef();
    const { container, unmount } = render(<Mentions ref={ref} defaultValue="@alice" />);
    const instance = ref.current;
    try {
      expect(container.querySelector('.c7n-pro-mentions-measure')).toBeNull();
      act(() => {
        runInAction(() => {
          instance.measurePrefix = '@';
          instance.measuring = true;
        });
      });
      expect(container.querySelector('.c7n-pro-mentions-measure')).not.toBeNull();
      expect(getObserverTree(instance, 'measuring').observers.length).toBeGreaterThan(0);
      act(() => { instance.stopMeasure(); });
      expect(container.querySelector('.c7n-pro-mentions-measure')).toBeNull();
    } finally {
      unmount();
    }
    expect(getObserverTree(instance, 'measuring').observers || []).toHaveLength(0);
  });
});
