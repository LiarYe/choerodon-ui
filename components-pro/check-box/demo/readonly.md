---
order: 3
title:
  zh-CN: 只读
  en-US: Read Only
---

## zh-CN

只读。

## en-US

Read Only.

````jsx
import React from 'react';
import { CheckBox, DataSet, Tooltip } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

const data = [{ rd: 'C' }];

class App extends React.Component {
  ds = new DataSet({
    fields: [
      { name: 'rd', readOnly: true },
    ],
    data,
  });

  render() {
    return (
      <div>
        <Tooltip title="disabled">
          <CheckBox name="rd" disabled>A</CheckBox>
        </Tooltip>
        <CheckBox name="rd" checked disabled>B</CheckBox>
        <CheckBox name="rd" indeterminate disabled>C</CheckBox>
        <CheckBox name="rd" readOnly>D</CheckBox>
        <CheckBox name="rd" indeterminate readOnly>E</CheckBox>
        <CheckBox dataSet={this.ds} name="rd" value="C">F</CheckBox>
      </div>
    );
  }
}

createRoot(document.getElementById('container')).render(
  <App />
);
````
