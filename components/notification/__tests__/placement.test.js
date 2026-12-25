import { act } from 'react';
import notification from '..';

describe('Notification.placement', () => {
  afterEach(async () => { await act(async () => { notification.destroy(); }); });

  ['open', 'config'].forEach(method => {
    ['topLeft', 'topRight', 'bottomRight', 'bottomLeft'].forEach(placement => {
      it(`sets and reuses ${placement} by ${method}`, async () => {
        const top = method === 'config' ? 50 : 24;
        const bottom = method === 'config' ? 100 : 24;
        await act(async () => {
          if (method === 'config') notification.config({ placement, top, bottom });
          const args = { message: 'Title', ...(method === 'open' ? { placement } : {}) };
          notification.open(args);
          notification.open(args);
        });
        const nodes = document.querySelectorAll(`.c7n-notification-${placement}`);
        expect(nodes).toHaveLength(1);
        const style = window.getComputedStyle(nodes[0]);
        expect(style.top).toBe(placement.startsWith('top') ? `${top}px` : 'auto');
        expect(style.bottom).toBe(placement.startsWith('bottom') ? `${bottom}px` : 'auto');
        expect(style[placement.endsWith('Left') ? 'left' : 'right']).toBe('0px');
      });
    });
  });

  it('mounts inside the configured parent', async () => {
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    try {
      notification.config({ getContainer: () => parent });
      await act(async () => { notification.open({ message: 'Title' }); });
      expect(parent.querySelector('.c7n-notification')).not.toBe(null);
    } finally {
      notification.config({ getContainer: () => document.body });
      parent.remove();
    }
  });
});
