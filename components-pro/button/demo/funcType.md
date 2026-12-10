---
order: 0
title:
  zh-CN: 按钮展现模式
  en-US: funcType
---

## zh-CN

按钮的展现模式，有flat、raised和link三种，默认为raised。


## en-US

Buttons display mode, flat raised and link, default raised.


````jsx
import React from 'react';
import { Button } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

class App extends React.PureComponent {
  render() {
    return (
      <div>
        <Button>默认raised按钮</Button>
        <Button funcType="flat">flat按钮</Button>
        <Button funcType="raised">raised按钮</Button>
        <Button funcType="link">link按钮</Button>
      </div>
    );
  }
}

createRoot(document.getElementById('container')).render(
  <App />
);

````
