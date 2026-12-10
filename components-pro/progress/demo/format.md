---
order: 3
title:
  zh-CN: 自定义文字格式
  en-US: Custom Font Format
---

## zh-CN

自定义文字格式。


## en-US

Custom Font Format.


````jsx
import { Progress } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

function format() {
  return 'Done';
}

createRoot(document.getElementById('container')).render(
  <Progress value={100} format={format} status="success" />
);

````
