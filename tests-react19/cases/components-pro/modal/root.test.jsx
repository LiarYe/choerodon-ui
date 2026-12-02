import React, { act, StrictMode } from 'react';
import Modal from 'choerodon-ui/pro/lib/modal/index';
import ModalProvider from 'choerodon-ui/pro/lib/modal-provider/ModalProvider';
import ModalManager from 'choerodon-ui/pro/lib/modal-manager';

const client = require('react-dom/client');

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
