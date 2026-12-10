---
order: 1
title:
  zh-CN: 受控输入框
  en-US: Controlled TextField
---

## zh-CN

受控输入框

## en-US

Controlled TextField

````jsx
import React from 'react';
import { EmailField } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

class App extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      value: 'abc@123.com',
    };
  }

  handleChange = (value, oldValue) => {
    console.log('[newValue]', value, '[oldValue]', oldValue);
    this.setState({
      value,
    });
  }

  handleInput = (e) => {
    console.log('[input]', e.target.value);
  }

  render() {
    return <EmailField value={this.state.value} onChange={this.handleChange} onInput={this.handleInput} />;
  }
}

createRoot(document.getElementById('container')).render(
  <App />
);
````
