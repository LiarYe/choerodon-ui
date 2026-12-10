---
order: 5
title:
  zh-CN: 文本域
  en-US: TextArea
---

## zh-CN

用于多行输入。

## en-US

For multi-line input.

```jsx
import { Input } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

const { TextArea } = Input;

createRoot(document.getElementById('container')).render(
  <TextArea rows={4} maxLength={20} label="textarea" placeholder="textarea usage" />
);
```
