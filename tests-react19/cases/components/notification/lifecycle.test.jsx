import React, { act, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { MessageManager, NotificationManager } from 'choerodon-ui/shared';
import messageApi from 'choerodon-ui/lib/message';
import notification from 'choerodon-ui/lib/notification';
import Notification from 'choerodon-ui/lib/notification/Notification';

describe.each([
  ['notification', notification, text => notification.open({ message: text, duration: 0 }),
    () => NotificationManager.instances.get('c7n-notification-topRight')],
  ['message', messageApi, text => messageApi.info(text, 0), () => MessageManager.instance],
])('%s container failure', (_name, api, open, cached) => {
  it.each([false, true])('allows retry without losing a reentrant replacement (%s)', async reenter => {
    const parent = document.createElement('div');
    const getContainer = jest.fn(() => parent).mockImplementationOnce(() => {
      if (reenter) {
        api.destroy();
        open('new');
      }
      throw new Error('container failed');
    });
    const previous = global.IS_REACT_ACT_ENVIRONMENT;
    global.IS_REACT_ACT_ENVIRONMENT = true;
    api.config({ getContainer });
    try {
      await act(async () => {
        expect(() => open('old')).toThrow('container failed');
        if (!reenter) expect(cached()).toBeUndefined();
        open('retry');
      });
      expect(getContainer).toHaveBeenCalledTimes(2);
      expect(parent.textContent).toBe(reenter ? 'newretry' : 'retry');
    } finally {
      await act(async () => { api.destroy(); });
      api.config({ getContainer: () => document.body });
      global.IS_REACT_ACT_ENVIRONMENT = previous;
    }
  });
});

it.each([
  ['message', messageApi, () => messageApi.info('visible', 0, undefined, 'top'), 'move-up-leave'],
  ['notification', notification, () => {
    notification.open({ key: 'visible', message: 'visible', duration: 0 });
    return () => notification.close('visible');
  }, 'c7n-notification-fade-leave'],
])('%s animates the notice host until leave finishes', async (name, api, open, leaveClass) => {
  const previous = global.IS_REACT_ACT_ENVIRONMENT;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  const parent = document.createElement('section');
  api.config({ getContainer: () => parent });
  try {
    let close;
    await act(async () => { close = open(); });
    await act(async () => { jest.runAllTimers(); }); // finish enter
    const selector = `.c7n-${name}-notice`;
    const host = parent.querySelector(selector);
    expect(host).not.toBeNull();
    await act(async () => { close(); });
    expect(parent.querySelector(selector)).toBe(host);
    expect(host.classList.contains(leaveClass)).toBe(true);
    await act(async () => { jest.runAllTimers(); });
    expect(parent.querySelector(selector)).toBeNull();
  } finally {
    await act(async () => { api.destroy(); });
    api.config({ getContainer: () => document.body });
    jest.useRealTimers();
    global.IS_REACT_ACT_ENVIRONMENT = previous;
  }
});

it.each([false, true])('evicts only a still-current rejected legacy promise (replaced: %s)', async replace => {
  const key = 'c7n-notification-topRight';
  const failed = Promise.reject(new Error('legacy'));
  const next = { destroy: jest.fn() };
  NotificationManager.instances.set(key, failed);
  MessageManager.instance = failed;
  try {
    notification.open({ message: 'old' });
    notification.close('old');
    const hide = messageApi.info('old');
    MessageManager.remove('old');
    if (replace) {
      notification.destroy();
      messageApi.destroy();
      NotificationManager.instances.set(key, next);
      MessageManager.instance = next;
    }
    hide();
    await Promise.resolve();
    expect(NotificationManager.instances.get(key)).toBe(replace ? next : undefined);
    expect(MessageManager.instance).toBe(replace ? next : undefined);
    expect(next.destroy).not.toHaveBeenCalled();
  } finally {
    notification.destroy();
    messageApi.destroy();
  }
});

it.each(['pending', 'resolved'])('clears the captured %s notification promise, not its replacement', async state => {
  const key = 'c7n-notification-topRight';
  const old = { notice: jest.fn(), removeNotice: jest.fn(), destroy: jest.fn() };
  const next = { notice: jest.fn(), removeNotice: jest.fn(), destroy: jest.fn() };
  let resolve;
  NotificationManager.instances.set(key, state === 'pending'
    ? new Promise(done => { resolve = done; }) : Promise.resolve(old));
  try {
    notification.open({ message: 'old', key: 'same' });
    notification.close('same');
    notification.destroy();
    expect(NotificationManager.instances.has(key)).toBe(false);
    NotificationManager.instances.set(key, next);
    notification.open({ message: 'new', key: 'same' });
    if (resolve) resolve(old);
    await Promise.resolve();
    expect(old.notice).toHaveBeenCalledTimes(1);
    expect(old.removeNotice).toHaveBeenCalledWith('same');
    expect(old.destroy).toHaveBeenCalledTimes(1);
    expect(NotificationManager.instances.get(key)).toBe(next);
    expect(next.notice).toHaveBeenCalledTimes(1);
    expect(next.removeNotice).not.toHaveBeenCalled();
    expect(next.destroy).not.toHaveBeenCalled();
  } finally {
    notification.destroy();
  }
});

it('invalidates the factory handle during layout cleanup but unmounts after commit', async () => {
  const previous = global.IS_REACT_ACT_ENVIRONMENT;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const parent = document.createElement('section');
  const owner = createRoot(document.createElement('div'));
  const errors = jest.spyOn(console, 'error');
  const add = jest.spyOn(Notification.prototype, 'add');
  const remove = jest.spyOn(Notification.prototype, 'remove');
  let handle;
  let hostsDuringCleanup;
  function Owner() {
    useLayoutEffect(() => {
      Notification.newInstance({ getContainer: () => parent }, api => { handle = api; });
      return () => {
        handle.destroy();
        handle.notice({ key: 'stale' });
        handle.removeNotice('stale');
        hostsDuringCleanup = parent.childElementCount;
      };
    }, []);
    return null;
  }
  try {
    await act(async () => { owner.render(<Owner />); });
    await act(async () => { owner.unmount(); });
    expect(hostsDuringCleanup).toBe(1);
    expect(parent.childElementCount).toBe(0);
    expect(add).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    expect(errors.mock.calls.flat().join(' ')).not.toMatch(/synchronously unmount/i);
  } finally {
    add.mockRestore();
    remove.mockRestore();
    errors.mockRestore();
    global.IS_REACT_ACT_ENVIRONMENT = previous;
  }
});

it('discards pending notices, reuses the replacement placement and removes only owned hosts', async () => {
  const previous = global.IS_REACT_ACT_ENVIRONMENT;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const parent = document.body.appendChild(document.createElement('section'));
  notification.config({ getContainer: () => parent });
  const open = (message, key, placement = 'topRight') => notification.open({ message, key, placement, duration: 0 });
  try {
    await act(async () => {
      open('old', 'same');
      notification.destroy();
      open('new', 'same');
      open('closed', 'early');
      notification.close('early');
    });
    expect(parent.textContent).toBe('new');
    const host = parent.firstChild;
    await act(async () => {
      open('again', 'another');
      open('left', 'another', 'topLeft');
    });
    expect(parent.children).toHaveLength(2);
    expect(host.textContent).toBe('newagain');
    expect(parent.querySelector('.c7n-notification-topLeft').textContent).toBe('left');
    await act(async () => { notification.destroy(); });
    expect(parent.childNodes).toHaveLength(0);
    expect(parent.parentNode).toBe(document.body);
  } finally {
    await act(async () => { notification.destroy(); });
    notification.config({ getContainer: () => document.body });
    parent.remove();
    global.IS_REACT_ACT_ENVIRONMENT = previous;
  }
});
