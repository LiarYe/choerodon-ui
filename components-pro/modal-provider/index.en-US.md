---
category: Pro Components
subtitle: 模态框提供者
type: Feedback
title: ModalProvider
---

模态框提供者。

## 何时使用

## API

### ModalProvider

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| location | The router's `location` object, available via `useLocation()` in React Router 6. A change to `pathname` closes modals with `closeOnLocationChange` set to `true`. | { pathname: string } |  |
| getContainer | 指定模态框所在的容器, 用于嵌入式模态框, 当为false时取当前ModalProvider的父节点元素。 参考： [/components-pro/modal/#components-pro-modal-demo-embedded](/components-pro/modal/#components-pro-modal-demo-embedded) | false \| () => HTMLElement | () => document.body |
