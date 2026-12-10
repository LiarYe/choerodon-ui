---
order: 1
title:
  zh-CN: 受控穿梭框
  en-US: Controlled Transfer
---

## zh-CN

受控穿梭框。

## en-US

Controlled Transfer.

````jsx
import React from 'react';
import { Transfer } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

const { Option } = Transfer;

class App extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      value: 'wu',
    };
  }

  handleChange = (value, oldValue) => {
    console.log('[constrolled]', 'newValue', value, '[oldValue]', oldValue);
    this.setState({
      value,
    });
  }

  render() {
    return (
      <Transfer value={this.state.value} onChange={this.handleChange}>
        <Option value="jack">Jack</Option>
        <Option value="lucy">Lucy</Option>
        <Option value="wu">Wu</Option>
      </Transfer>
    );
  }
}

createRoot(document.getElementById('container')).render(
  <App />
);
````
