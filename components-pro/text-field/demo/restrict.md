---
order: 8
title:
  zh-CN: 限制输入
  en-US: Restrict input
---

## zh-CN

限制输入。

## en-US

Restrict input.

````jsx
import { TextField } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

createRoot(document.getElementById('container')).render(
  <TextField placeholder="限制数字" restrict="0-9" />
);
````
