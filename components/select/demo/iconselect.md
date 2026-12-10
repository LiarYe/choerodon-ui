---
order: 12
title:
  zh-CN: 图标下拉框
  en-US: Icon Select
---

## zh-CN

图标下拉框。

## en-US

Icon Select.

````jsx
import { IconSelect } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

createRoot(document.getElementById('container')).render(
  <IconSelect showAll style={{ width: '300px' }} defaultValue={['root']} />
);
````
