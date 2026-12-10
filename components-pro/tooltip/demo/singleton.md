---
order: 6
title:
  zh-CN: 单例模式
  en-US: Singleton
---

## zh-CN

单例模式。

## en-US

Singleton.

````jsx
import React from 'react';
import { Tooltip, Row, Col } from 'choerodon-ui/pro';
import { createRoot } from 'react-dom/client';

const App = () => {
  const handleMouseEnter = React.useCallback((e) => Tooltip.show(e.target, {
    title: e.target.textContent,
    placement: 'topLeft',
  }), []);
  const handleMouseLeave = React.useCallback(() => Tooltip.hide(), []);
  return (
    <Row>
      <Col span={12}>
        <div onMouseEnter={handleMouseEnter}>mouseEnter</div>
      </Col>
      <Col span={12}>
        <div onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>mouseEnter & mouseLeave</div>
      </Col>
    </Row>
  )
}

createRoot(document.getElementById('container')).render(
  <App />
);
````
