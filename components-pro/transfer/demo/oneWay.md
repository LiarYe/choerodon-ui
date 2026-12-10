---
order: 7
title:
  zh-CN:  单向
  en-US: oneWay
---

## zh-CN

单向穿梭

## en-US

oneWay

```jsx
import React from 'react';
import { DataSet, Transfer, Row, Col } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

function handleDataSetChange({ record, name, value, oldValue }) {
  console.log('[dataset newValue]', value, '[oldValue]', oldValue, '[record.get(name)]', record.get(name));
}

const { Option } = Transfer;

const optionData = [
  { text: 'Jack', value: 'jack' },
  { text: 'Huazhen', value: 'huazhen' },
  { text: 'Lucy', value: 'lucy' },
  { text: 'Niu', value: 'jiaqin' },
  { text: 'Shao', value: 'shao' },
];

const data = [{
  'first-name': 'huazhen',
}];

class App extends React.Component {
  optionDs = new DataSet({
    data: optionData,
    selection: 'single',
  });

  ds = new DataSet({
    fields: [
      { 
        name: 'first-name', 
        type: 'string', 
        label: '名', 
        textField: 'text', 
        valueField: 'value', 
        options: this.optionDs,
      },
    ],
    events: {
      update: handleDataSetChange,
    },
  });

  render() {
    return (
      <div>
        <Transfer 
          dataSet={this.ds} 
          name="first-name"  
          titles={['Source', 'Target']} 
          oneWay 
          sortable
          searchable
        />
      </div>
    );
  }
}

createRoot(document.getElementById('container')).render(
  <App />
);
```
