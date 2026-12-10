---
order: 2
title:
  zh-CN: 改变
  en-US: Changer
---

## zh-CN

改变每页显示条目数。

## en-US

Change `pageSize`.

````jsx
import { Pagination } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

function onShowSizeChange(current, pageSize) {
  console.log(current, pageSize);
}

createRoot(document.getElementById('container')).render(
  <Pagination
    tiny={false}
    showSizeChangerLabel={false}
    showTotal={false}
    onShowSizeChange={onShowSizeChange}
    defaultCurrent={3}
    total={500}
  />
);
````
