/** @jest-environment node */
import React from 'react';
import getReactNodeText from 'choerodon-ui/pro/lib/_util/getReactNodeText';

test('falls back to string conversion for elements without a DOM', async () => {
  expect(typeof document).toBe('undefined');
  await expect(getReactNodeText(<span>not rendered</span>)).resolves.toBe('[object Object]');
});
