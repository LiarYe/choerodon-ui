---
category: Pro Components
subtitle: 模态框
type: Feedback
title: Modal
---

模态框。

## 何时使用

## API

### Modal

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| key | 唯一键， 当 destroyOnClose 为 false 时，必须指定 key。为了避免与其他 modal 的 key 重复，可通过 Modal.key()来获取唯一 key。 | string |  |
| title | 标题 | ReactNode |  |
| closable | 显示右上角关闭按钮 | boolean | false |
| border | 默认 Modal 的头和脚有边框线 | boolean | true |
| drawerBorder | 默认 drawer 的头和脚有边框线 | boolean | true |
| movable | 可移动， drawer 无法移动 | boolean | true |
| fullScreen | 全屏显示 | boolean | false |
| maskClosable | 点击蒙层是否允许关闭，可选 boolean \| click \| dblclick | boolean \| string | false |
| mask | 是否显示蒙层 | boolean | true |
| maskStyle | 蒙层样式 | CSSProperties |  |
| maskClassName | 蒙层自定义样式名 | string |  |
| keyboardClosable | 按 esc 键是否允许关闭 | boolean | true |
| destroyOnClose | 关闭时是否销毁 | boolean | true |
| footer | 底部内容 | ReactNode 或`(okBtn: ReactNode, cancelBtn: ReactNode) => ReactNode` |  |
| okText | 确认按钮文字 | ReactNode | 确定 |
| cancelText | 取消按钮文字 | ReactNode | 取消 |
| onClose | 关闭时回调，返回`false` `Promise.resolve(false)`或`Promise.reject()`不会关闭， 其他自动关闭 | () => Promise&lt;boolean&gt; |  |
| onOk | 点击确定回调，返回`false` `Promise.resolve(false)`或`Promise.reject()`不会关闭， 其他自动关闭 | () => Promise&lt;boolean&gt; |  |
| onCancel | 点击取消回调，返回`false` `Promise.resolve(false)`或`Promise.reject()`不会关闭， 其他自动关闭 | () => Promise&lt;boolean&gt; |  |
| afterClose | 关闭后回调 | () => void |  |
| drawer | 抽屉模式 | boolean | false |
| drawerTransitionName | 抽屉模式使用的动画， 可选值： 'slide-right' 'slide-left' 'slide-up' 'slide-down' | string | 'slide-right' |
| drawerOffset | 抽屉之间的位移距离 | number | 150 |
| okButton | 显示 ok 按钮 | boolean | true |
| cancelButton | 显示 cancel 按钮 | boolean | |
| buttonTrigger | ok 和 cancel 按钮的触发方式 | `click` `mouseDown` | `click` |
| okCancel | \<deprecated\> 同时显示 ok 和 cancel 按钮，false 的时候只显示 ok 按钮 | boolean | true |
| okFirst | ok 按钮是否排在第一个 | boolean | true |
| okProps | ok 按钮属性 | object |  |
| cancelProps | cancel 按钮属性 | object |  |
| autoCenter	| 是否居中显示	| boolean	| false |
| contentStyle | 内容样式 | object |  |
| bodyStyle | 内容体样式 | object |  |
| closeOnLocationChange | Whether to close the modal when `location.pathname` changes. Pass `location` to ModalProvider. Unmounting the provider closes its modals even when this option is `false`.  | boolean | true |
| resizable | 是否可调整大小 | boolean | false |
| customizable | 是否开启个性化 | boolean | false |
| customizedCode | 个性化编码，设置后默认将会存储调整大小后的宽高等个性化设置更改到 localStorage，如果要存储到后端, 请重写[全局配置](/components/configure)中的表格个性化钩子： `customizedSave` `customizedLoad` | string | |
| transitionAppear | 是否开启 Modal 打开和关闭时的动画 | boolean | true |
| beforeOpen | 弹框打开前回调 | () => void |  |
| afterOpenChange | 打开和关闭 Modal 时动画结束后的回调 | (open: boolean) => void |  |
| modalOkAndCancelIcon | Modal 确认和取消按钮是否展示icon。true 展示默认icon，false不展示，对象类型可以分别设置确认和取消icon | boolean \| { okIconType?: string \| boolean, cancelIconType?: string \| boolean } |  |
| iframeTopDiff | 挂在到 iframe 里时，距离 iframe 可视区域顶部的距离，单位：px | number | 100 |
| footerExtra | footer 额外渲染元素 | ReactNode |  |

<style>
.code-box-demo .c7n-pro-btn {
    margin-right: 8px;
}
</style>

### ModalProvider > v0.8.50

- Wrap your application in [ModalProvider](/components-pro/modal-provider/). In React Router 6, render `App` inside a router such as `BrowserRouter` and pass the result of `useLocation()` to the provider. Modals close by default when `pathname` changes, not when only the query string or hash changes.
- To access React context in a modal, place ModalProvider inside the relevant Context.Provider and use injectModal or useModal instead of Modal.open.

```jsx
import { ModalProvider } from 'choerodon-ui/pro';
import { useLocation } from 'react-router-dom';

function App() {
  const location = useLocation();
  return (
    <ModalProvider location={location}>
      <Main />
    </ModalProvider>
  );
}
```

### ModalContainer <= v0.8.50

- Older applications use ModalContainer. Render `App` inside a React Router 6 router as above.
- To access React context, place ModalContainer inside the relevant Context.Provider. Make it the first child to avoid mixing contexts across containers.

```jsx
import { ModalContainer } from 'choerodon-ui/pro';
import { useLocation } from 'react-router-dom';

function App() {
  const location = useLocation();
  return (
    <div>
      <ModalContainer location={location} />
      <Main />
    </div>
  );
}
```

### Modal.open

Modal.open()返回一个对象，该对象具有如下方法：

| 名称           | 说明 | 参数                 |
| -------------- | ---- | -------------------- |
| close(destroy) | 关闭 | `destroy` - 是否销毁 |
| open()         | 打开 |                      |
| update(props)  | 更新 |                      |

### Modal.preview

Modal.preview(props, modalProps) 图片预览, props参数如下

| 名称           | 说明 | 类型                 |
| -------------- | ---- | -------------------- |
| list         | 图片地址组 |  string[]    |
| defaultIndex | list的index | number |

### props.modal

Modal 会向内部组件注入 modal 对象，该对象具有如下属性与方法：

| 名称 | 说明 | 参数 |
| --- | --- | --- |
| handleOk(callback) | 注册响应 ok 按钮的钩子，返回值为 false 将阻止关闭 | `callback` - 钩子 |
| handleCancel(callback) | 注册响应 cancel 按钮的钩子，返回值为 false 将阻止关闭 | `callback` - 钩子 |
| close(destroy) | 关闭 | `destroy` - 是否销毁 |
| update(props) | 更新 |  |
| props | modal 的 props |  |
