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
import { DataSet, Output, Row, Col } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

class App extends React.Component {
  ds = new DataSet({
    autoCreate: true,
    fields: [
      { name: 'first-name', type: 'string', defaultValue: 'Huazhen', required: true },
      { name: 'number', type: 'number', defaultValue: 18888.11, required: true, precision: 4, formatterOptions: { options: { useGrouping: false } } },
    ],
  });

  render() {
    return (
      <Row>
        <Col span={12}>
          <Output dataSet={this.ds} name="first-name" />
        </Col>
        <Col span={12}>
          <Output dataSet={this.ds} name="number" />
        </Col>
      </Row>
    );
  }
}

createRoot(document.getElementById('container')).render(
  <App />
);
````
