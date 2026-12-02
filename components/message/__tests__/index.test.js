import React, { act, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import message from '..';

const notices = () => document.querySelectorAll('.c7n-message-notice');
const finishAnimations = () => act(async () => { jest.runAllTimers(); });

describe('message', () => {
  beforeEach(() => jest.useFakeTimers());

  afterEach(async () => {
    await act(async () => { message.destroy(); });
    jest.useRealTimers();
  });

  it('mounts at the configured top in the configured container', async () => {
    const parent = document.createElement('div');
    message.config({ top: 100, getContainer: () => parent });
    try {
      await act(async () => { message.info('whatever', 0, undefined, 'top'); });
      expect(parent.querySelector('.c7n-message').style.top).toBe('100px');
    } finally {
      message.config({ top: 24, getContainer: () => document.body });
    }
  });

  it('hides individual messages after leave', async () => {
    let hide1;
    let hide2;
    await act(async () => {
      hide1 = message.info('one', 0);
      hide2 = message.info('two', 0);
    });
    await finishAnimations();
    expect(notices()).toHaveLength(2);
    await act(async () => { hide1(); });
    expect(notices()).toHaveLength(2);
    await finishAnimations();
    expect(notices()).toHaveLength(1);
    expect(notices()[0].textContent).toBe('two');
    await act(async () => { hide2(); });
    await finishAnimations();
    expect(notices()).toHaveLength(0);
  });

  it('uses the default duration when onClose is the second argument', async () => {
    const onClose = jest.fn();
    await act(async () => { message.info('whatever', onClose); });
    await act(async () => { jest.advanceTimersByTime(2999); });
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => { jest.advanceTimersByTime(1); });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('supports hiding and destroying messages opened from a mounting component', async () => {
    const owner = createRoot(document.createElement('div'));
    let hide;
    function Test() {
      useLayoutEffect(() => {
        hide = message.loading('one', 0);
        message.loading('two', 0);
      }, []);
      return null;
    }
    try {
      await act(async () => { owner.render(<Test />); });
      expect(notices()).toHaveLength(2);
      await act(async () => { hide(); });
      await finishAnimations();
      expect(notices()).toHaveLength(1);
      await act(async () => { message.destroy(); });
      expect(document.querySelector('.c7n-message')).toBeNull();
    } finally {
      await act(async () => { owner.unmount(); });
    }
  });
});
