---
order: 6
title:
  zh-CN: 栅格
  en-US: Grid
---

## zh-CN

栅格占位效果。

## en-US

Grid Skeleton usage.

```jsx
import { Skeleton } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

createRoot(document.getElementById('container')).render(<Skeleton grid={{ rows: 4, column: 3, gutter: 16 }} paragraph={false} active />);
```
