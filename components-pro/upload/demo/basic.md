---
order: 0
title:
  zh-CN: 基本使用
  en-US: Basic Usage
---

## zh-CN

文件上传。

## en-US

File Upload.

```jsx
import { Upload } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';


const props = {
  headers: {
    'Access-Control-Allow-Origin': '*',
  },
  action: 'https://www.mocky.io/v2/5cc8019d300000980a055e76',
  multiple: true,
  accept: ['.deb', '.txt', '.pdf', 'image/*'],
  uploadImmediately: true,
  showUploadList: false,
};

createRoot(document.getElementById('container')).render(
  <div>
    <Upload {...props} />
  </div>
);
```
