import React, { act, StrictMode } from 'react';
import Modal from 'choerodon-ui/pro/lib/modal/index';
import ModalProvider from 'choerodon-ui/pro/lib/modal-provider/ModalProvider';
import ModalManager from 'choerodon-ui/pro/lib/modal-manager';

const client = require('react-dom/client');
const events = require('css-animation/lib/Event');

describe('Pro Modal root selection', () => {
  const previous = global.IS_REACT_ACT_ENVIRONMENT;
  let createRoot;

  beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true;
    jest.useFakeTimers();
    createRoot = jest.spyOn(client, 'createRoot'); // call through to React DOM
  });

  afterEach(async () => {
    await act(async () => {
      createRoot.mock.results.forEach(({ type, value }) => {
        if (type === 'return') value.unmount();
      });
    });
    createRoot.mockRestore();
    document.body.replaceChildren();
    jest.useRealTimers();
    global.IS_REACT_ACT_ENVIRONMENT = previous;
  });

  async function openPair() {
    const afterClose = jest.fn();
    await act(async () => {
      const first = Modal.open({ children: 'first original', footer: null });
      const second = Modal.open({ children: 'second dialog', footer: null, afterClose });
      first.update({ children: 'first updated' });
      second.close(true);
    });
    await act(async () => { jest.runAllTimers(); });
    expect(ModalManager.containerInstances[0].state.modals.map(m => [m.children, m.hidden])).toEqual([['first updated', false]]);
    expect(afterClose).toHaveBeenCalledTimes(1);
    expect(document.body.textContent).not.toMatch(/first original|second dialog/);
  }

  it('shares the pending default root before either open commits', async () => {
    await openPair();
    expect(createRoot).toHaveBeenCalledTimes(1);
    expect(createRoot.mock.calls[0][0].textContent).toContain('first updated');
  });

  it('reactivates a reopened key and ignores its previous close deadline', async () => {
    const afterClose = jest.fn();
    let handle;
    await act(async () => {
      handle = Modal.open({ key: 'again', children: 'original', afterClose });
      handle.close(true);
    });
    await act(async () => { jest.advanceTimersByTime(100); });
    expect(afterClose).not.toHaveBeenCalled();
    await act(async () => { await handle.open({ children: 'reopened' }); });
    const active = () => document.querySelector('.c7n-pro-modal-active');
    expect(active().textContent).toContain('reopened');
    await act(async () => { jest.advanceTimersByTime(500); });
    expect(active().textContent).toContain('reopened');
    expect(afterClose).not.toHaveBeenCalled();
  });

  it('finishes an immediate close with a numeric key at the fallback deadline', async () => {
    const afterClose = jest.fn();
    await act(async () => {
      Modal.open({ key: 42, children: 'numeric', afterClose }).close(true);
    });
    await act(async () => { jest.advanceTimersByTime(499); });
    expect(afterClose).not.toHaveBeenCalled();
    await act(async () => { jest.advanceTimersByTime(1); });
    expect(afterClose).toHaveBeenCalledTimes(1);
    expect(ModalManager.containerInstances[0].state.modals).toHaveLength(0);
  });

  it('destroys a lower dialog closed before commit without deactivating the upper one', async () => {
    const afterClose = jest.fn();
    await act(async () => {
      const lower = Modal.open({ children: 'lower', afterClose });
      Modal.open({ children: 'upper' });
      lower.close(true);
    });
    expect(document.querySelector('.c7n-pro-modal-active').textContent).toContain('upper');
    await act(async () => { jest.runAllTimers(); });
    expect(afterClose).toHaveBeenCalledTimes(1);
    expect(ModalManager.containerInstances[0].state.modals.map(m => m.children)).toEqual(['upper']);
  });

  it('finishes each close once for a retained maskless dialog', async () => {
    const afterClose = jest.fn();
    let handle;
    await act(async () => {
      Modal.open({ children: 'masked' });
      handle = Modal.open({ key: 'maskless', mask: false, destroyOnClose: false, afterClose });
      handle.close();
    });
    expect(document.querySelector('.c7n-pro-modal-active').textContent).toContain('masked');
    await act(async () => { jest.runAllTimers(); });
    expect(afterClose).toHaveBeenCalledTimes(1);
    expect(ModalManager.containerInstances[0].state.modals[0]).toMatchObject({ key: 'maskless', hidden: true });
    await act(async () => { await handle.open(); });
    await act(async () => { await handle.close(); });
    await act(async () => { jest.runAllTimers(); });
    expect(afterClose).toHaveBeenCalledTimes(2);
  });

  describe('leave animation cleanup', () => {
    const originalEndEvents = events.endEvents.slice();
    const finish = node => node.dispatchEvent(new Event('animationend', { bubbles: true }));

    beforeAll(() => {
      events.endEvents.splice(0, events.endEvents.length, 'animationend');
    });

    afterAll(() => {
      events.endEvents.splice(0, events.endEvents.length, ...originalEndEvents);
    });

    it.each([
      ['zoom', {}, true],
      ['slide-right', { drawer: true }, false],
    ])('commits hidden for %s and the mask at animation end', async (motion, props, destroyOnClose) => {
      const afterClose = jest.fn();
      const afterOpenChange = jest.fn();
      let handle;
      await act(async () => {
        handle = Modal.open({ ...props, key: motion, destroyOnClose, afterClose, afterOpenChange });
      });
      const modal = document.querySelector('.c7n-pro-modal');
      const mask = document.querySelector('.c7n-pro-mask');
      await act(async () => {
        finish(modal);
        finish(mask);
      });
      await act(async () => { handle.close(); });
      await act(async () => { jest.advanceTimersByTime(30); });
      expect(modal.classList.contains(`${motion}-leave-active`)).toBe(true);
      expect(mask.classList.contains('fade-leave-active')).toBe(true);
      expect(modal.hidden).toBe(false);
      expect(mask.hidden).toBe(false);

      await act(async () => {
        finish(modal);
        expect(modal.hidden || !modal.isConnected).toBe(true);
        finish(mask);
        expect(mask.hidden).toBe(true);
      });
      expect(mask.hidden).toBe(true);
      expect(modal.isConnected).toBe(!destroyOnClose);
      if (!destroyOnClose) {
        expect(modal.hidden).toBe(true);
        await act(async () => { await handle.open(); });
        expect(modal.hidden).toBe(false);
        expect(getComputedStyle(modal).visibility).toBe('visible');
      }
      await act(async () => { jest.runAllTimers(); });
      expect(afterClose).toHaveBeenCalledTimes(1);
      expect(afterOpenChange.mock.calls.filter(([open]) => !open)).toEqual([[false]]);
    });

    it('keeps the lower modal and mask visible when reopening the top modal during leave', async () => {
      const afterClose = jest.fn();
      let handle;
      await act(async () => {
        Modal.open({ children: 'lower' });
        handle = Modal.open({ key: 'upper', children: 'upper', afterClose });
      });
      const [lower, upper] = document.querySelectorAll('.c7n-pro-modal');
      const mask = document.querySelector('.c7n-pro-mask');
      await act(async () => { [lower, upper, mask].forEach(finish); });
      await act(async () => { handle.close(); });
      expect(upper.classList.contains('zoom-leave')).toBe(true);
      expect(getComputedStyle(lower).visibility).toBe('visible');
      expect(getComputedStyle(mask).visibility).toBe('visible');
      await act(async () => { await handle.open(); });
      await act(async () => { finish(upper); });
      expect(upper.hidden).toBe(false);
      expect(getComputedStyle(upper).visibility).toBe('visible');
      expect(afterClose).not.toHaveBeenCalled();
    });
  });

  it('uses the committed provider portal without creating a default root', async () => {
    const app = document.createElement('div');
    const portal = document.createElement('div');
    document.body.append(app, portal);
    const root = client.createRoot(app);
    await act(async () => root.render(<StrictMode><ModalProvider getContainer={() => portal} /></StrictMode>));
    expect(ModalManager.containerInstances).toHaveLength(1);
    await openPair();
    expect(createRoot).toHaveBeenCalledTimes(1);
    expect(portal.textContent).toContain('first updated');
    expect(Array.from(document.body.children)).toEqual([app, portal]);
  });
});
