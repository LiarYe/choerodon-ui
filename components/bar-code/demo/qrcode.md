---
order: 0
title:
  zh-CN: 二维码
  en-US: QRCode
---

## zh-CN

二维码

## en-US

QRCode

```jsx
import React from 'react';
import { TextField } from 'choerodon-ui/pro';
import { BarCode } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

const App = () => {
  const [text, setText] = React.useState('https://open.hand-china.com/choerodon-ui/zh');

  return (
    <div>
      <BarCode value={text || '-'} />
      <br />
      <TextField
        placeholder="-"
        maxLength={60}
        value={text}
        onInput={(e) => setText(e.target.value)}
      />
    </div>
  );
};

createRoot(document.getElementById('container')).render(<App />);
```
