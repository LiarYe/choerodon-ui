---
order: 2
title:
  zh-CN: 按钮不可选择
  en-US: disabled
---

## zh-CN

按钮能否选择，默认为false。


## en-US

Buttons display mode, flat and raised, default raised.


````jsx
import React from 'react';
import { Button } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

class App extends React.PureComponent {
  render() {
    return (
      <div>
        <Button>默认可选择按钮</Button>
        <Button disabled>不可选择按钮</Button>
        <Button color="primary" disabled>不可选择按钮</Button>
        <br />
        <br />
        <Button funcType="flat" color="primary" disabled>不可选择按钮</Button>
        <Button funcType="flat" icon="save" disabled />
      </div>
    );
  }
}

createRoot(document.getElementById('container')).render(
  <App />
);

````
