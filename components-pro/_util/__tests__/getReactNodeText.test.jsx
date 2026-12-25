import React, { useLayoutEffect } from 'react';
import getReactNodeText from 'choerodon-ui/pro/lib/_util/getReactNodeText';

test.each([
  ['text', 'text'], [0, ''], [42, '42'], [null, ''], [false, ''], [true, 'true'], [[1, null, 3], '1,null,3'],
])('converts %p without mounting', async (value, expected) => {
  const append = jest.spyOn(document.body, 'appendChild');
  try {
    const result = getReactNodeText(value);
    expect(result).toBeInstanceOf(Promise);
    await expect(result).resolves.toBe(expected);
    expect(append).not.toHaveBeenCalled();
  } finally {
    append.mockRestore();
  }
});

test('reads committed fragment text and unmounts before resolving', async () => {
  const cleanup = jest.fn();
  function Label() {
    useLayoutEffect(() => cleanup, []);
    return <span>nested<b> text</b></span>;
  }
  const before = Array.from(document.body.childNodes);
  await expect(getReactNodeText(<>prefix <Label /></>)).resolves.toBe('prefix nested text');
  expect(cleanup).toHaveBeenCalledTimes(1);
  expect(Array.from(document.body.childNodes)).toEqual(before);
});

test('rejects with the render error and removes the temporary container', async () => {
  const error = new Error('broken label');
  function Broken() { throw error; }
  const before = Array.from(document.body.childNodes);
  await expect(getReactNodeText(<Broken />)).rejects.toBe(error);
  expect(Array.from(document.body.childNodes)).toEqual(before);
});
