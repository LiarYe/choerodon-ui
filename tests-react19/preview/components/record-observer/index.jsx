import React, { useState } from 'react';
import { isObservable, runInAction } from 'mobx';
import { observer } from 'mobx-react';
import DataSet from 'choerodon-ui/dataset/data-set/DataSet';

export const title = 'A3 Record 与 MobX observer';
const element = <strong>普通元素</strong>;
const fragment = <>Fragment：<em>嵌套元素</em></>;

export default observer(function RecordObserverDemo() {
  const [dataSet] = useState(() => new DataSet({
    fields: [{ name: 'node', type: 'reactNode' }, { name: 'detail', type: 'object' }],
    data: [{ node: element, detail: { count: 0 } }],
  }));
  const record = dataSet.current;
  const node = record.get('node');
  const detail = record.get('detail');
  return (
    <section>
      <h2>{title}</h2>
      <p>{node}</p>
      <p>保留原引用：{node === element || node === fragment ? '是' : '否'}；节点可观察：{isObservable(node) ? '是' : '否'}</p>
      <button type="button" onClick={() => record.set('node', node === element ? fragment : element)}>切换元素 / Fragment</button>
      <button type="button" onClick={() => runInAction(() => { detail.count += 1; })}>增加嵌套计数</button>
      <p>observer 读取的计数：{detail.count}</p>
    </section>
  );
});
