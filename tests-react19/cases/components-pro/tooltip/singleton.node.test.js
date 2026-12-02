/** @jest-environment node */
import { show, hide } from 'choerodon-ui/pro/lib/tooltip/singleton';

test('show and hide settle without a DOM', async () => {
  expect(typeof window).toBe('undefined');
  await expect(Promise.all([show(null, {}), hide()])).resolves.toEqual([undefined, undefined]);
});

test('show and hide settle with a window but no document', async () => {
  global.window = {};
  try {
    await expect(Promise.all([show(null, {}), hide()])).resolves.toEqual([undefined, undefined]);
  } finally {
    delete global.window;
  }
});
