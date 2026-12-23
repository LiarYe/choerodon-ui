import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import Modal from 'choerodon-ui/lib/modal/index';

const dialogs = () => Array.from(document.querySelectorAll('.c7n-confirm'));
const finishAnimation = () => act(async () => { jest.runAllTimers(); });
async function open(config) {
  let handle;
  await act(async () => { handle = Modal.confirm(config); });
  return handle;
}

describe('confirm root lifecycle', () => {
  let hosts;
  const previous = global.IS_REACT_ACT_ENVIRONMENT;
  beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true;
    jest.useFakeTimers();
    hosts = Array.from(document.body.childNodes);
  });
  afterEach(() => {
    jest.useRealTimers();
    global.IS_REACT_ACT_ENVIRONMENT = previous;
  });

  it('passes the close handle to the cancel action without a second notification', async () => {
    const onCancel = jest.fn(close => close());
    const handle = await open({ onCancel });
    await act(async () => { dialogs()[0].querySelector('.c7n-btn').click(); });
    expect(onCancel).toHaveBeenCalledWith(handle.destroy);
    expect(dialogs()).toHaveLength(1);
    await finishAnimation();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(Array.from(document.body.childNodes)).toEqual(hosts);
  });

  it('delivers Dialog cancellation once after leave and removal', async () => {
    const onCancel = jest.fn(() => expect(Array.from(document.body.childNodes)).toEqual(hosts));
    const handle = await open({ onCancel });
    await act(async () => { dialogs()[0].querySelector('.c7n-modal-close').click(); });
    handle.destroy();
    expect(onCancel).not.toHaveBeenCalled();
    await finishAnimation();
    handle.destroy();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledWith({ triggerCancel: true });
    expect(Array.from(document.body.childNodes)).toEqual(hosts);
  });

  it.each(['zoom', '', 'custom'])('clears the controlled leave state on reopen (%j)', async transitionName => {
    const root = createRoot(document.createElement('div'));
    const render = visible => act(async () => {
      root.render(<Modal visible={visible} transitionName={transitionName}
        maskTransitionName={transitionName === 'zoom' ? 'fade' : transitionName} />);
    });
    try {
      await render(true);
      const mask = document.querySelector('.c7n-modal-mask');
      const host = mask.parentElement;
      await render(false); // close during appear
      expect(host.hasAttribute('data-dialog-leaving')).toBe(transitionName === 'zoom');
      expect(host.hasAttribute('data-mask-leaving')).toBe(transitionName === 'zoom');
      await finishAnimation();
      await render(true);
      await finishAnimation();
      expect(host.hasAttribute('data-dialog-leaving')).toBe(false);
      expect(host.hasAttribute('data-mask-leaving')).toBe(false);
      expect(mask.classList.contains('c7n-modal-mask-hidden')).toBe(false);
      expect(host.querySelector('.c7n-modal-wrap').style.display).not.toBe('none');
    } finally {
      await act(async () => root.unmount());
    }
  });

  it.each(['close', 'unmount'])('releases the scroll lock on %s after reopening during leave', async finish => {
    const root = createRoot(document.createElement('div'));
    const render = visible => act(async () => { root.render(<Modal visible={visible} />); });
    let mounted = true;
    try {
      await render(true);
      await finishAnimation();
      await render(false);
      expect(document.body.style.overflow).toBe('hidden');
      await render(true);
      await finishAnimation();
      expect(document.body.style.overflow).toBe('hidden');

      if (finish === 'close') {
        await render(false);
        await finishAnimation();
      } else {
        await act(async () => root.unmount());
        mounted = false;
      }
      expect(document.body.style.overflow).toBe('');
    } finally {
      if (mounted) await act(async () => root.unmount());
    }
  });

  it('destroys twice before the first commit without mounting content', async () => {
    const mount = jest.fn();
    const onCancel = jest.fn();
    await act(async () => {
      const handle = Modal.confirm({ content: <span ref={mount} />, onCancel });
      handle.destroy();
      handle.destroy();
    });
    expect(Array.from(document.body.childNodes)).toEqual(hosts);
    expect(mount).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('isolates simultaneous dialogs and ignores stale handles after reopening', async () => {
    const a = await open({ title: 'first' });
    const b = await open({ title: 'second' });
    expect(dialogs()).toHaveLength(2);
    await act(async () => { a.destroy(); });
    await finishAnimation();
    expect(dialogs().map(node => node.querySelector('.c7n-confirm-title').textContent)).toEqual(['second']);
    const c = await open({ title: 'third' });
    await act(async () => { a.destroy(); b.destroy(); });
    await finishAnimation();
    expect(dialogs().map(node => node.querySelector('.c7n-confirm-title').textContent)).toEqual(['third']);
    await act(async () => { c.destroy(); });
    await finishAnimation();
    expect(Array.from(document.body.childNodes)).toEqual(hosts);
  });
});
