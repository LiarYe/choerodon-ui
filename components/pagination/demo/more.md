---
order: 1
title:
  zh-CN: 更多
  en-US: More
---

## zh-CN

更多分页。

## en-US

More pages.

````jsx
import { Pagination } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

createRoot(document.getElementById('container')).render(
  <Pagination
    defaultCurrent={6}
    total={500}
    tiny={false}
    showTotal={false}
    showSizeChanger={false}
  />
);
````
