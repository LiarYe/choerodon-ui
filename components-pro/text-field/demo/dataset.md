---
order: 2
title:
  zh-CN: 数据源
  en-US: DataSet
---

## zh-CN

绑定数据源。

## en-US

DataSet binding.

````jsx
import React from 'react';
import { DataSet, TextField } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

function handleDataSetChange({ record, name, value, oldValue }) {
  console.log('[dataset newValue]', value, '[oldValue]', oldValue, `[record.get('${name}')]`, record.get(name));
}

class App extends React.Component {
  ds = new DataSet({
    autoCreate: true,
    fields: [
      { name: 'first-name', type: 'string', defaultValue: 'Huazhen'},
    ],
    events: {
      update: handleDataSetChange,
    },
  });

  render() {
    return <TextField dataSet={this.ds} name="first-name" clearButton />;
  }
}

createRoot(document.getElementById('container')).render(
  <App />
);
````
