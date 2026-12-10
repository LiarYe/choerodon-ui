---
order: 0
title:
  zh-CN: 基本
  en-US: Basic
---

## zh-CN

数字输入框。

## en-US

Numeric-only input box.

````jsx
import React from 'react';
import { InputNumber } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

const App = () => {
  const [value, setValue] = React.useState(3);

  const onChange = React.useCallback((nextValue) => {
    console.log('changed', nextValue);
    setValue(nextValue);
  }, []);

  return (
    <InputNumber label="数字" min={1} max={10} value={value} onChange={onChange} />
  )
}

createRoot(document.getElementById('container')).render(
  <App />
);
````
