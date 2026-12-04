import throttleByAnimationFrame from '../throttleByAnimationFrame';

// Drive frames with the test clock rather than raf's cached jsdom scheduler.
jest.mock('raf', () => {
  const schedule = callback => setTimeout(callback, 16);
  schedule.cancel = id => clearTimeout(id);
  return schedule;
});

describe('Test utils function', () => {
  beforeAll(() => {
    jest.useFakeTimers();
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  it('throttle function should work', () => {
    const callback = jest.fn();
    const throttled = throttleByAnimationFrame(callback);
    throttled();
    throttled();
    expect(callback).not.toHaveBeenCalled();

    jest.runAllTimers();
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('throttle function should be canceled', () => {
    const callback = jest.fn();
    const throttled = throttleByAnimationFrame(callback);

    throttled();
    throttled.cancel();

    jest.runAllTimers();
    expect(callback).not.toHaveBeenCalled();
  });
});
