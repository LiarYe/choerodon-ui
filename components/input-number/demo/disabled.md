---
order: 2
title:
    zh-CN: 不可用
    en-US: Disabled
---

## zh-CN

点击按钮切换可用状态。

## en-US

Click the button to toggle between available and disabled states.

````jsx
import React from 'react';
import { InputNumber, Button } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

class App extends React.Component {
  state = {
    disabled: true,
  };

  toggle = () => {
    this.setState({
      disabled: !this.state.disabled,
    });
  }

  render() {
    return (
      <div>
        <InputNumber label="禁用" min={1} max={10} disabled={this.state.disabled} defaultValue={3} />
        <div style={{ marginTop: 20 }}>
          <Button onClick={this.toggle} type="primary">Toggle disabled</Button>
        </div>
      </div>
    );
  }
}

createRoot(document.getElementById('container')).render(<App />);
````
