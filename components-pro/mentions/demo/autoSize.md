---
order: 5
title:
  zh-CN: 自动大小
  en-US: autoSize
---

## zh-CN

自适应内容高度。

## en-US

Height autoSize.

```jsx
import { Mentions } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

const { Option } = Mentions;

createRoot(document.getElementById('container')).render(
  <Mentions autoSize style={{ width: '100%' }}>
    <Option value="mike">mike</Option>
    <Option value="jason">jason</Option>
    <Option value="Kevin">Kevin</Option>
  </Mentions>
);
```
