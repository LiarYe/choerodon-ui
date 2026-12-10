---
order: 1
title:
    zh-CN: 不可用
    en-US: Disabled
---

## zh-CN

checkbox 不可用。

## en-US

Disabled checkbox.

````jsx
import { Checkbox } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

createRoot(document.getElementById('container')).render(
  <div>
    <Checkbox defaultChecked={false} disabled />
    <br />
    <Checkbox defaultChecked disabled />
  </div>
);
````
