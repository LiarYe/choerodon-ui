import { act } from 'react';
import { MessageManager } from 'choerodon-ui/shared';
import message from 'choerodon-ui/lib/message';

it.each(['pending', 'resolved'])('keeps operations on the original %s message promise', async state => {
  const old = { notice: jest.fn(), removeNotice: jest.fn(), destroy: jest.fn() };
  const next = { notice: jest.fn(), removeNotice: jest.fn(), destroy: jest.fn() };
  let resolve;
  MessageManager.instance = state === 'pending'
    ? new Promise(done => { resolve = done; }) : Promise.resolve(old);
  try {
    const hide = message.info('old', 0);
    MessageManager.remove('manual');
    message.destroy();
    expect(MessageManager.instance).toBeUndefined();
    MessageManager.instance = next;
    message.info('new', 0);
    hide();
    if (resolve) resolve(old);
    await Promise.resolve();
    expect(old.notice).toHaveBeenCalledTimes(1);
    expect(old.removeNotice.mock.calls).toEqual([['manual'], [old.notice.mock.calls[0][0].key]]);
    expect(old.destroy).toHaveBeenCalledTimes(1);
    expect(MessageManager.instance).toBe(next);
    expect(next.notice).toHaveBeenCalledTimes(1);
    expect(next.removeNotice).not.toHaveBeenCalled();
    expect(next.destroy).not.toHaveBeenCalled();
  } finally {
    message.destroy();
  }
});

it('isolates pending message generations, early hide and timed close', async () => {
  const previous = global.IS_REACT_ACT_ENVIRONMENT;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  const parent = document.body.appendChild(document.createElement('section'));
  message.config({ getContainer: () => parent });
  const onClose = jest.fn();
  const manualClose = jest.fn();
  try {
    await act(async () => {
      const stale = message.info('old', 0, manualClose);
      message.destroy();
      message.info('new', 0);
      message.info('hidden', 0, manualClose)();
      stale();
    });
    expect(parent.textContent).toBe('new');
    const host = parent.firstChild;
    let timed;
    await act(async () => { timed = message.info('timed', 1, onClose); });
    expect(parent.children).toHaveLength(1);
    expect(host.textContent).toBe('newtimed');
    const settled = jest.fn();
    const completion = timed.then(settled);
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => { jest.advanceTimersByTime(1000); });
    await Promise.all([completion, timed.promise]);
    expect(settled).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(manualClose).not.toHaveBeenCalled();
    await act(async () => { message.destroy(); });
    expect(parent.childNodes).toHaveLength(0);
    expect(parent.parentNode).toBe(document.body);
  } finally {
    await act(async () => { message.destroy(); });
    message.config({ getContainer: () => document.body });
    parent.remove();
    jest.useRealTimers();
    global.IS_REACT_ACT_ENVIRONMENT = previous;
  }
});
