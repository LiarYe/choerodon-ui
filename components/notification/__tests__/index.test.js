import { act } from 'react';
import notification from '..';

const notices = () => document.querySelectorAll('.c7n-notification-notice');
const openPair = () => act(async () => {
  ['1', '2'].forEach(key => notification.open({ message: 'Notification Title', duration: 0, key }));
});

describe('notification', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(async () => {
    await act(async () => { notification.destroy(); });
    jest.useRealTimers();
  });

  it('should be able to hide manually', async () => {
    await openPair();
    expect(notices()).toHaveLength(2);
    const close = async key => {
      await act(async () => { notification.close(key); });
      await act(async () => { jest.runAllTimers(); });
    };
    await close('1');
    expect(notices()).toHaveLength(1);
    await close('2');
    expect(notices()).toHaveLength(0);
  });

  it('should be able to destroy globally', async () => {
    await openPair();
    expect(document.querySelectorAll('.c7n-notification')).toHaveLength(1);
    expect(notices()).toHaveLength(2);
    await act(async () => { notification.destroy(); });
    expect(document.querySelectorAll('.c7n-notification')).toHaveLength(0);
    expect(notices()).toHaveLength(0);
  });

  it('should be able to destroy after config', () => {
    notification.config({ bottom: 100 });
    notification.destroy();
  });

  it('should be able to open with icon', async () => {
    const types = ['success', 'info', 'warning', 'error'];
    await act(async () => {
      types.forEach(type => notification[type]({ message: 'Title', description: 'Description', duration: 0 }));
    });
    types.forEach(type => expect(document.querySelectorAll(`.c7n-notification-notice-icon-${type}`)).toHaveLength(1));
  });
});
