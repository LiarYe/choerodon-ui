---
order: 0
title:
  zh-CN: 基本使用
  en-US: Basic
---

## zh-CN

基本使用

## en-US

Basic usage.

```jsx
import { Mentions } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

const { Option, getMentions } = Mentions;

function onChange(value) {
  console.log('Change:', value);

  console.log('getMentions: ', getMentions(value));
}

function onSelect(option, mentionsKey) {
  console.log('select:', option, 'mentionsKey:', mentionsKey);
}

createRoot(document.getElementById('container')).render(
  <Mentions
    style={{ width: '100%' }}
    onChange={onChange}
    onSelect={onSelect}
    defaultValue="@mike"
  >
    <Option value="mike">mike</Option>
    <Option value="jason">jason</Option>
    <Option value="Kevin">Kevin</Option>
  </Mentions>
);
```
