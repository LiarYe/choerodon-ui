import React from 'react';
import PerformanceTable from 'choerodon-ui/pro/lib/performance-table';
import { legacy, render } from '../../../shared/render';

const act = legacy ? require('react-dom/test-utils').act : React.act;

const data = [{ id: 'a', name: 'Alpha' }, { id: 'b', name: 'Beta' }];
const columns = [{ key: 'name', dataIndex: 'name', title: 'Name', width: 160 }];

it('updates the same header and rows after select-all, deselect-all and controlled changes', () => {
  const onChange = jest.fn();
  const table = keys => <PerformanceTable rowKey="id" data={data} columns={columns} height={180}
    rowSelection={{ fixed: false, selectedRowKeys: keys, onChange }} />;
  const { container, rerender } = render(table([]));
  const inputs = () => [...container.querySelectorAll('input[type="checkbox"]')];
  const mounted = inputs();
  const check = (checked, partial) => {
    expect(inputs().map(input => input.checked)).toEqual(checked);
    inputs().forEach((input, i) => expect(input).toBe(mounted[i]));
    expect(!!mounted[0].closest('.c7n-checkbox-indeterminate')).toBe(partial);
  };
  check([false, false, false], false);
  act(() => { mounted[0].click(); });
  expect(onChange).toHaveBeenNthCalledWith(1, ['a', 'b'], data);
  rerender(table(onChange.mock.calls[0][0]));
  check([true, true, true], false);
  act(() => { mounted[0].click(); });
  expect(onChange).toHaveBeenNthCalledWith(2, [], []);
  rerender(table(onChange.mock.calls[1][0]));
  check([false, false, false], false);
  rerender(table(['b']));
  check([false, false, true], true);
  rerender(table(['a', 'b']));
  check([true, true, true], false);
  rerender(table([]));
  check([false, false, false], false);
  expect(onChange).toHaveBeenCalledTimes(2);
});
