---
order: 1
title:
  zh-CN: 受控代码框
  en-US: Controlled Code Area
iframe: 150
across: true
---

## zh-CN

受控代码框。

## en-US

Controlled Code Area.

````jsx
import React from 'react';
import { CodeArea } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

const style = { height: 30 };

class App extends React.Component {
  state = {
    value: 'Controlled Value',
  }

  handleChange = (value) => {
    this.setState({ value });
  }

  render() {
    return <CodeArea value={this.state.value} style={style} onChange={this.handleChange} />;
  }
}

createRoot(document.getElementById('container')).render(
  <App />
);
````
