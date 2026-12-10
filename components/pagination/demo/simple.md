---
order: 6
title:
  zh-CN: 简洁
  en-US: Simple mode
---

## zh-CN

简单的翻页。

## en-US

Simple mode.

````jsx
import { Pagination } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

createRoot(document.getElementById('container')).render(
  <Pagination simple defaultCurrent={2} total={50} />
);
````
