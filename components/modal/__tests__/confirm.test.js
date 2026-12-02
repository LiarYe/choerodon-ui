import { act } from 'react';
import Modal from '..';

const buttons = () => document.querySelectorAll('.c7n-confirm .c7n-btn');

describe('Modal.confirm', () => {
  let handle;
  const open = async args => {
    await act(async () => { handle = Modal.confirm({ title: 'Delete?', ...args }); });
  };
  beforeEach(() => { jest.useFakeTimers(); });
  const destroyAndFlush = async () => {
    await act(async () => { handle.destroy(); });
    await act(async () => { jest.runAllTimers(); });
    handle = undefined;
    return document.querySelector('.c7n-confirm');
  };
  afterEach(async () => {
    try {
      if (handle) await destroyAndFlush();
    } finally {
      jest.useRealTimers();
    }
  });

  it.each([['cancel', 0], ['ok', 1]])('calls only the %s callback once', async (_, index) => {
    const callbacks = [jest.fn(), jest.fn()];
    await open({ onCancel: callbacks[0], onOk: callbacks[1] });
    await act(async () => { buttons()[index].click(); });
    expect(callbacks[index]).toHaveBeenCalledTimes(1);
    expect(callbacks[1 - index]).not.toHaveBeenCalled();
    expect(await destroyAndFlush()).toBeNull();
  });

  it.each([[1, 1], [0, 0], [1, 0], [0, 1]])('ignores a second click during leave (%i then %i)', async (first, second) => {
    const callbacks = [jest.fn(), jest.fn()];
    await open({ onCancel: callbacks[0], onOk: callbacks[1] });
    await act(async () => { buttons()[first].click(); });
    await act(async () => { buttons()[second].click(); });
    expect(callbacks[first]).toHaveBeenCalledTimes(1);
    expect(callbacks[1 - first]).not.toHaveBeenCalled();
  });

  it.each([
    ['rejected promise', () => Promise.reject(new Error('retry'))],
    ['unused close argument', close => { expect(close).toBe(handle.destroy); }],
    ['truthy return', () => true],
  ])('keeps confirm open after %s and allows retry', async (_, keepOpen) => {
    const onOk = jest.fn(keepOpen);
    await open({ onOk });
    await act(async () => { buttons()[1].click(); });
    await act(async () => { jest.runAllTimers(); });
    await act(async () => { buttons()[1].click(); });
    expect(onOk).toHaveBeenCalledTimes(2);
  });

  it.each([0, 1])('allows button %i without a callback', async index => {
    const errors = jest.spyOn(console, 'error');
    try {
      await open();
      await act(async () => { buttons()[index].click(); });
      await act(async () => { jest.runAllTimers(); });
      expect(errors).not.toHaveBeenCalled();
    } finally {
      errors.mockRestore();
    }
    expect(await destroyAndFlush()).toBeNull();
  });

  it('shows animation when closing', async () => {
    await open();
    await act(async () => { buttons()[0].click(); });
    expect(document.querySelectorAll('.c7n-confirm')).toHaveLength(1);
    await act(async () => { jest.runAllTimers(); });
    expect(document.querySelectorAll('.c7n-confirm')).toHaveLength(0);
    expect(await destroyAndFlush()).toBeNull();
  });

  it('ok only', async () => {
    await open({ okCancel: false });
    expect(buttons()).toHaveLength(1);
    expect(buttons()[0].textContent).toContain('OK');
    expect(await destroyAndFlush()).toBeNull();
  });
});
