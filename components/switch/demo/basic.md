---
order: 0
title:
  zh-CN: 基本
  en-US: Basic
---

## zh-CN

最简单的用法。

## en-US

The most basic usage.

```jsx
import { Switch } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

function onChange(checked) {
  console.log(`switch to ${checked}`);
}

createRoot(document.getElementById('container')).render(<Switch defaultChecked onChange={onChange} />);
```

<style>
.c7n-switch {
  margin-bottom: 8px;
}
</style>
