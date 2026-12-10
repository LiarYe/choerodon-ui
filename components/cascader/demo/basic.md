---
order: 0
title:
  zh-CN: 基本
  en-US: Basic
---

## zh-CN

省市区级联。

## en-US

Cascade selection box for selecting province/city/district.

````jsx
import { Cascader } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

const options = [{
  value: 'zhejiang',
  label: 'Zhejiang',
  children: [{
    value: 'hangzhou',
    label: 'Hangzhou',
    children: [{
      value: 'xihu',
      label: 'West Lake',
    }],
  }],
}, {
  value: 'jiangsu',
  label: 'Jiangsu',
  children: [{
    value: 'nanjing',
    label: 'Nanjing',
    children: [{
      value: 'zhonghuamen',
      label: 'Zhong Hua Men',
    }],
  }],
}];

function onChange(value) {
  console.log(value);
}

createRoot(document.getElementById('container')).render(
  <Cascader label="cascader" options={options} onChange={onChange} placeholder="Please select" />
);
````
