import React from 'react';
import { act, render } from '@testing-library/react';
import DataSet from '../../data-set';

const deferred = () => {
  let resolve;
  const promise = new Promise(yes => { resolve = yes; });
  return { promise, resolve };
};

const tick = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

export default function selectedDataCases(Component, registerCase, cascader = false) {
  const value = (key, multiple = false) => {
    const item = cascader ? [key] : key;
    return multiple ? [item] : item;
  };
  const createOptions = () => new DataSet({
    paging: false,
    data: [
      { value: 'a', meaning: 'A', parentId: 1 },
      { value: 'b', meaning: 'B', parentId: 2 },
      { value: 'c', meaning: 'C', parentId: 1 },
    ],
  });
  const createDataSet = (options, multiple = false) => new DataSet({
    fields: [
      { name: 'parent', type: 'number' },
      { name: 'choice', type: cascader ? 'auto' : 'string', multiple, options, textField: 'meaning', valueField: 'value', cascadeMap: { parentId: 'parent' } },
      { name: 'other', type: cascader ? 'auto' : 'string', multiple, options, textField: 'meaning', valueField: 'value', cascadeMap: { parentId: 'parent' } },
    ],
    data: [
      { parent: 1, choice: value('a', multiple), other: value('c', multiple) },
      { parent: 2, choice: value('b', multiple), other: value('b', multiple) },
    ],
  });

  const setup = async (props = {}) => {
    const options = createOptions();
    const ds = createDataSet(options, props.multiple);
    const ref = React.createRef();
    let componentProps = { dataSet: ds, record: ds.get(0), name: 'choice', ...props };
    const { rerender, unmount } = render(<Component {...componentProps} ref={ref} />);
    const setProps = next => {
      componentProps = { ...componentProps, ...next };
      rerender(<Component {...componentProps} ref={ref} />);
    };
    await act(async () => { await tick(); });
    const instance = ref.current;
    const gate = deferred();
    const ready = jest.spyOn(instance.field, 'ready').mockReturnValueOnce(gate.promise).mockResolvedValue(undefined);
    const processing = jest.spyOn(instance, 'processSelectedData');
    act(() => { options.remove(options.get(0)); });
    expect(processing).toHaveBeenCalled();
    const pending = processing.mock.results[0].value;
    return {
      options, ds, setProps, unmount, instance, gate, ready, processing,
      finish: async () => {
        await act(async () => { gate.resolve(); await pending; await tick(); });
      },
      cleanup: async () => {
        gate.resolve();
        await pending;
        processing.mockRestore();
        ready.mockRestore();
        if (ref.current) unmount();
      },
    };
  };

  registerCase.each([false, true])('abandons the old record after a real options reaction (multiple=%s)', async multiple => {
    const ctx = await setup({ multiple });
    try {
      await act(async () => { ctx.setProps({ record: ctx.ds.get(1) }); await tick(); });
      expect(ctx.ds.get(1).get('choice')).toEqual(value('b', multiple));
      await ctx.finish();
      expect(ctx.ds.get(1).get('choice')).toEqual(value('b', multiple));
      expect(ctx.ds.get(1).dirty).toBe(false);
      expect(ctx.ds.get(0).get('choice')).toEqual(value('a', multiple));
    } finally { await ctx.cleanup(); }
  });

  registerCase.each([false, true])('uses the latest user value while ready is pending (multiple=%s)', async multiple => {
    const ctx = await setup({ multiple });
    try {
      act(() => { ctx.ds.get(0).set('choice', value('c', multiple)); });
      await ctx.finish();
      expect(ctx.ds.get(0).get('choice')).toEqual(value('c', multiple));
    } finally { await ctx.cleanup(); }
  });

  registerCase.each(['dataSet', 'field', 'options'])('abandons pending work when the %s binding changes', async binding => {
    const ctx = await setup();
    try {
      const next = binding === 'dataSet' ? createDataSet(createOptions()) : undefined;
      const props = binding === 'dataSet' ? { dataSet: next, record: next.get(1) }
        : binding === 'field' ? { name: 'other' } : { options: createOptions() };
      await act(async () => { ctx.setProps(props); await tick(); });
      const write = jest.spyOn(ctx.instance, 'setValue');
      await ctx.finish();
      expect(write).not.toHaveBeenCalled();
      write.mockRestore();
      expect(ctx.ds.get(0).get('choice')).toEqual(value('a'));
    } finally { await ctx.cleanup(); }
  });

  registerCase('does not commit after unmount', async () => {
    const ctx = await setup();
    try {
      ctx.unmount();
      const write = jest.spyOn(ctx.instance, 'setValue');
      const combo = jest.spyOn(ctx.instance, 'generateComboOption');
      await ctx.finish();
      expect(write).not.toHaveBeenCalled();
      expect(combo).not.toHaveBeenCalled();
      expect(ctx.ds.get(0).get('choice')).toEqual(value('a'));
      write.mockRestore();
      combo.mockRestore();
    } finally { await ctx.cleanup(); }
  });

  registerCase('ignores the older task when a newer reaction finishes first', async () => {
    const ctx = await setup();
    try {
      const newer = deferred();
      ctx.ready.mockReturnValueOnce(newer.promise);
      act(() => { ctx.options.create({ value: 'd', meaning: 'D', parentId: 1 }); });
      expect(ctx.processing.mock.calls.length).toBeGreaterThan(1);
      await act(async () => { newer.resolve(); await tick(); });
      const write = jest.spyOn(ctx.instance, 'setValue');
      await ctx.finish();
      expect(write).not.toHaveBeenCalled();
      write.mockRestore();
    } finally { await ctx.cleanup(); }
  });

  registerCase.each([false, true])('still corrects an invalid cascade value (multiple=%s)', async multiple => {
    const ctx = await setup({ multiple });
    try {
      await ctx.finish();
      expect(ctx.ds.get(0).get('choice')).toEqual(multiple ? [] : null);
    } finally { await ctx.cleanup(); }
  });

  if (!cascader) {
    registerCase.each(['record', 'value', 'unmount', 'generation', 'text', 'unchanged'])('handles a deferred combo hook: %s', async change => {
      const hook = jest.fn(() => true);
      const ctx = await setup({ combo: true, beforeCreateComboOption: hook });
      const original = deferred();
      const next = deferred();
      const ensure = jest.spyOn(ctx.instance, 'ensureOptionsForComboOption')
        .mockReturnValueOnce(original.promise).mockReturnValue(next.promise);
      const write = jest.spyOn(ctx.instance, 'doCreateOrUpdateComboOption');
      try {
        act(() => { ctx.instance.setText('typed'); });
        await ctx.finish();
        expect(ensure.mock.calls).toEqual([['typed']]);
        if (change === 'record') ctx.setProps({ record: ctx.ds.get(1) });
        if (change === 'value') act(() => { ctx.ds.get(0).set('choice', 'c'); });
        if (change === 'unmount') ctx.unmount();
        if (change === 'generation') act(() => { ctx.options.create({ value: 'd', parentId: 1 }); });
        if (change === 'text') act(() => { ctx.instance.setText(undefined); });
        await act(async () => { original.resolve(ctx.options); await tick(); });
        if (change !== 'unchanged') {
          expect(hook).not.toHaveBeenCalled();
          expect(write).not.toHaveBeenCalled();
        }
        if (change === 'generation') {
          expect(ensure.mock.calls).toEqual([['typed'], ['typed']]);
          await act(async () => { next.resolve(ctx.options); await tick(); });
        }
        if (change === 'generation' || change === 'unchanged') {
          expect(hook).toHaveBeenCalledTimes(1);
          expect(write.mock.calls).toEqual([['typed', 'typed']]);
        }
      } finally {
        await act(async () => { original.resolve(ctx.options); next.resolve(ctx.options); await tick(); });
        write.mockRestore();
        ensure.mockRestore();
        await ctx.cleanup();
      }
    });

    registerCase('defers combo cleanup and rebuilds from the latest value only', async () => {
      const ctx = await setup({ combo: true });
      try {
        act(() => { ctx.instance.createComboOption('sentinel'); });
        const before = ctx.instance.comboOptions.data.slice();
        const newer = deferred();
        ctx.ready.mockReturnValueOnce(newer.promise);
        act(() => { ctx.options.create({ value: 'd', meaning: 'D', parentId: 1 }); });
        expect(ctx.instance.comboOptions.data).toEqual(before);
        act(() => { ctx.ds.get(0).set('choice', 'custom'); });
        await act(async () => { newer.resolve(); await tick(); });
        expect(ctx.instance.comboOptions.map(record => record.get('value'))).toContain('custom');
        const committed = ctx.instance.comboOptions.data.slice();
        await ctx.finish();
        expect(ctx.instance.comboOptions.data).toEqual(committed);
        expect(ctx.ds.get(0).get('choice')).toBe('custom');
      } finally { await ctx.cleanup(); }
    });

    registerCase('invalidates pending processing when option checking is disabled', async () => {
      const ctx = await setup();
      try {
        ctx.setProps({ checkValueOnOptionsChange: false });
        await ctx.finish();
        expect(ctx.ds.get(0).get('choice')).toBe('a');
      } finally { await ctx.cleanup(); }
    });
  }
}
