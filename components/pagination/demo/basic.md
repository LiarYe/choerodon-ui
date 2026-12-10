---
order: 0
title:
  zh-CN: 基本
  en-US: Basic
---

## zh-CN

基础分页。

## en-US

Basic pagination.

````jsx
import { Pagination } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

createRoot(document.getElementById('container')).render(
  <Pagination
    defaultCurrent={1}
    total={50}
    tiny={false}
    showTotal={false}
    showSizeChanger={false}
  />
);
````
