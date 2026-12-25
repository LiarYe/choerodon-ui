import React, { createRef } from 'react';
import { act, render, screen } from '../../../tests/helpers/test-utils';
import { observable, runInAction } from 'mobx';
import Cascader from '..';
import DataSet from '../../data-set';

describe('Cascader migration mounting', () => {
  it('refreshes mutated plain options on parent updates without rebuilding unchanged options', () => {
    const options = [{ value: 'root', meaning: 'Root', children: [{ value: 'child', meaning: 'Child' }] }];
    const ref = createRef();
    const value = ['root', 'child'];
    const view = disabled => <Cascader ref={ref} options={options} value={value} disabled={disabled} />;
    const { rerender } = render(view(false));
    const instance = ref.current;
    const first = instance.options;
    expect(screen.getByRole('textbox')).toHaveValue('Root/Child');
    rerender(view(true));
    expect(instance.options).toBe(first);
    options[0].children[0].meaning = 'Updated';
    rerender(view(true));
    expect(instance.options.get(1).get('meaning')).toBe('Updated');
    expect(screen.getByRole('textbox')).toHaveValue('Root/Updated');
    expect(options[0].children[0]).not.toHaveProperty('parentValue');
  });

  it('tracks nested observable additions and preserves supplied DataSet identity', () => {
    const options = observable([{ value: 'root', meaning: 'Root', children: [] }]);
    const ref = createRef();
    const { rerender } = render(<Cascader ref={ref} options={options} />);
    const instance = ref.current;
    const first = instance.options;
    act(() => runInAction(() => { options[0].children.push({ value: 'child', meaning: 'Child' }); }));
    expect(instance.options).not.toBe(first);
    expect(instance.options.get(1).parent).toBe(instance.options.get(0));
    const dataSet = new DataSet({ data: [{ value: 'external', meaning: 'External' }] });
    rerender(<Cascader ref={ref} options={dataSet} />);
    expect(instance.options).toBe(dataSet);
    rerender(<Cascader ref={ref} options={dataSet} multiple />);
    expect(instance.options).toBe(dataSet);
    rerender(<Cascader ref={ref} multiple />);
    expect(instance.options).toBe(instance.defaultOptions);
  });
});
