---
order: 9
title:
  zh-CN: 侧边弹出
  en-US: Sidebar
---

## zh-CN

侧边弹出。

## en-US

Sidebar.

```jsx
import React from 'react';
import { Modal, Button } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

const { Sidebar } = Modal;

class App extends React.Component {
  state = { visible: false };

  showModal = () => {
    this.setState({
      visible: true,
    });
  };

  handleOk = () => {
    this.setState({
      visible: false,
    });
  };

  handleCancel = () => {
    this.setState({
      visible: false,
    });
  };

  render() {
    return (
      <div>
        <Button type="primary" onClick={this.showModal}>
          Open
        </Button>
        <Sidebar
          className="modal-demo-sidebar-dialog"
          title="Basic Modal"
          visible={this.state.visible}
          onOk={this.handleOk}
          onCancel={this.handleCancel}
          cancelText="取消"
          okText="确定"
          width={400}
          closable
        >
          <p>Some contents...</p>
          <p>Some contents...</p>
          <p>Some contents...</p>
        </Sidebar>
      </div>
    );
  }
}

createRoot(document.getElementById('container')).render(<App />);
```

<style>
.modal-demo-sidebar-dialog p {
  margin: 0;
}
</style>
