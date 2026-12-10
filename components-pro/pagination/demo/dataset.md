---
order: 3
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
import { DataSet, Pagination } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

class App extends React.Component {
  ds = new DataSet({
    autoQuery: true,
    name: 'user',
    pageSize: 20,
  });

  render() {
    return <Pagination dataSet={this.ds} />;
  }
}

createRoot(document.getElementById('container')).render(
  <App />
);
````
