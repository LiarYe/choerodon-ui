import { act } from 'react';
import Modal from '..';

const footer = '.c7n-pro-modal-footer';
const mask = '.c7n-pro-mask.c7n-pro-mask-wrapper';
const methods = ['success', 'warning', 'error', 'open', 'confirm', 'info'];

async function open(method, props) {
  // confirm and its variants return the close result, not a mount promise.
  await act(async () => { Modal[method]({ children: 'content', ...props }); });
  expect(document.querySelectorAll(footer)).toHaveLength(1);
}

function click(button) {
  return act(async () => { document.querySelector(`${footer} .c7n-pro-btn-${button}`).click(); });
}

describe('modal triggers callbacks correctly', () => {
  beforeEach(() => { jest.useFakeTimers(); });

  afterEach(async () => {
    try {
      await act(async () => { Modal.destroyAll(); });
      await act(async () => { jest.runAllTimers(); });
      expect(document.querySelector(footer)).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('should not render title when title not defined', async () => {
    await open('confirm');
    expect(document.querySelector('.c7n-pro-confirm-title')).toBeNull();
  });

  it.each(['default', 'primary'])('allows the %s button without a callback', async button => {
    const errors = jest.spyOn(console, 'error');
    try {
      await open('open');
      await click(button);
      await act(async () => { jest.runAllTimers(); });
      expect(errors).not.toHaveBeenCalled();
      expect(document.querySelector(footer)).toBeNull();
    } finally {
      errors.mockRestore();
    }
  });

  it.each([['default', 'onCancel', 'onOk'], ['primary', 'onOk', 'onCancel']])(
    'triggers only the expected callback on %s click', async (button, expected, other) => {
      const callbacks = { onCancel: jest.fn(), onOk: jest.fn() };
      await open('open', callbacks);
      await click(button);
      expect(callbacks[expected]).toHaveBeenCalledTimes(1);
      expect(callbacks[other]).not.toHaveBeenCalled();
    },
  );

  it('only shows OK when okCancel is false', async () => {
    await open('open', { okCancel: false });
    const buttons = document.querySelectorAll(`${footer} .c7n-pro-btn`);
    expect(buttons).toHaveLength(1);
    expect(buttons[0].textContent).toBe('OK');
  });

  it.each(['success', 'warning', 'error'])('renders the %s icon', async type => {
    await open(type);
    expect(document.querySelectorAll(`.c7n-pro-confirm-${type}`)).toHaveLength(1);
  });

  it.each(methods)('%s applies maskClassName and maskStyle', async method => {
    await open(method, { maskClassName: 'maskClassName', maskStyle: { background: 'red' } });
    const masks = document.querySelectorAll(`${mask}.maskClassName`);
    expect(masks).toHaveLength(1);
    expect(masks[0].style.background).toBe('red');
  });

  it.each(methods)('%s hides the mask when mask is false', async method => {
    await open(method, { mask: false });
    const visibleMasks = Array.from(document.querySelectorAll(mask))
      .filter(node => window.getComputedStyle(node).display !== 'none');
    expect(visibleMasks).toHaveLength(0);
  });
});
