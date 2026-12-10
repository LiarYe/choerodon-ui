---
order: 0
title:
  zh-CN: 动态选项
  en-US: Dynamic Option
---

## zh-CN

动态选项。

## en-US

Dynamic Option.

````jsx
import React from 'react';
import { AutoComplete, DataSet } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

class App extends React.Component {
  state = {
    options: new DataSet({
      fields: [{
        name: 'value', type: 'string',
      }, {
        name: 'meaning', type: 'string',
      }],
    }),
  }

  render() {
    const { options } = this.state
    const handeValueChange = (v) => {
      const value = v.target.value
      const suffixList = ['@qq.com', '@163.com', '@hand-china.com']
      if (value.indexOf('@') !== -1) {
        options.loadData([])
      } else {
        options.loadData(suffixList.map(suffix => ({
          value: `${value}${suffix}`,
          meaning: `${value}${suffix}`,
        })))
      }
    }

    return (
      <AutoComplete options={options} onInput={handeValueChange} />
    );
  }
}

createRoot(document.getElementById('container')).render(
  <App />
);
````
