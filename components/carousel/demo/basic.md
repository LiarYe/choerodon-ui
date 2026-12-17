---
order: 0
title:
  zh-CN: 基本
  en-US: Basic
---

## zh-CN

最简单的用法。

## en-US

Basic usage.

````jsx
import { Carousel } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

function onChange(a, b, c) {
  console.log(a, b, c);
}

createRoot(document.getElementById('container')).render(
  <Carousel className="c7n-slick-slide" afterChange={onChange} arrows>
    <div><h3>1</h3></div>
    <div><h3>2</h3></div>
    <div><h3>3</h3></div>
    <div><h3>4</h3></div>
  </Carousel>
);
````

````css
/* 以组件路径限定共享样式，使其只作用于 Carousel 的 Demo 容器。 */
[data-demo-component="/components/carousel"] .c7n-slick-slide {
  text-align: center;
  height: 160px;
  line-height: 160px;
  background: #364d79;
  overflow: hidden;
}

[data-demo-component="/components/carousel"] .c7n-slick-slide h3 {
  color: #fff;
}
````
