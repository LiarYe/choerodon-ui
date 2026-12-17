# 破坏性变更与迁移指南

面向 Choerodon UI 维护者和使用 Choerodon UI 的应用开发者。本文记录升级后可能失效的用法，并提供可借鉴的迁移示例。应用项目应以自己的锁文件为准核对受影响的依赖版本。

## 变更索引

| 编号 | 变更 | 影响范围 |
| --- | --- | --- |
| [BC-001](#bc-001-mobx-react-9) | mobx-react 9 不再将类组件的 React 输入转为 observable | `observer` 类组件中依赖 `props`、`state`、`context` 的响应式计算和回调 |

新增条目时，在索引中追加编号，并按「适用范围与症状 → 变更原因 → 迁移示例 → 验证要点与参考」组织正文。同一个变更有多种迁移方式时，分别说明适用条件。

## BC-001: mobx-react 9

### 适用范围与症状

本仓库 `master` 使用 `mobx-react` 6.1.5，React 19 升级分支使用 9.2.2。组件库内部和应用项目都可能受影响：例如 `observer` 类组件把 `optionsFilter`、弹层内容工厂等回调传给其他组件，回调在下游的 MobX 响应式计算（derivation）中读取原组件的 `this.props`、`this.state` 或 `this.context`。

开发环境的典型错误：`[mobx-react] Cannot read "Component.props" in a reactive context, as it isn't observable.`

### 变更原因

旧版 `mobx-react` 会自动将 `observer` 类组件的 `props` 和 `state` 转为 observable。为兼容 React 18.2+ StrictMode，`mobx-react` 9 移除了类组件 `props`、`state`、`context` 的可观察化，并在开发环境对组件自身渲染之外的响应式读取抛出异常。这是 React 绑定层的变更，不是 MobX 6 对回调的一般限制。

判断时要看**谁执行回调**，而不是谁创建回调。`Select` 在 `filteredOptions` 的响应式计算中执行 `optionsFilter`，因此即使读取发生在父组件的类方法里，也会触发检查。箭头函数、`bind` 和 `@autobind` 都不能改变执行上下文。普通点击事件若没有活跃的 derivation，仍可正常读取 `this.props`。

### 迁移示例

#### 示例 A：需要保留回调时，在自身渲染中取值并显式传参

**适用：** 接收方要求函数，例如 `Select.optionsFilter`；组件库内部和应用项目都可以使用同一写法。

修改前，回调执行时才读取父组件的 React 输入：

```tsx
<Select optionsFilter={option => option.get('status') === this.props.requiredStatus} />
```

修改后，可以保留类方法，将渲染时取得的 `requiredStatus` 作为最后一个参数传入：

```tsx
import React from 'react';
import { observer } from 'mobx-react';
import { Select } from 'choerodon-ui/pro';

type OptionRecord = Parameters<NonNullable<React.ComponentProps<typeof Select>['optionsFilter']>>[0];

@observer
class StatusSelect extends React.Component<{ requiredStatus: string }> {
  optionsFilter(option: OptionRecord, requiredStatus: string): boolean {
    return option.get('status') === requiredStatus;
  }

  render() {
    const { requiredStatus } = this.props;
    return <Select optionsFilter={option => this.optionsFilter(option, requiredStatus)} />;
  }
}
```

父组件重新渲染时会生成捕获最新值的回调。如果回调仍需追踪 observable 数据，传入模型引用，在回调中读取所需字段，而不是在渲染时提前固定字段值。[TableDynamicFilterBar.tsx](./components-pro/table/query-bar/TableDynamicFilterBar.tsx) 即在渲染时取得 `newFilterDataSet`，回调执行时再查询字段，并通过 `field.get(prop, record)` 保留行级动态属性解析。

#### 示例 B：接收方支持节点时，在自身渲染中构造节点

**适用：** `Dropdown.overlay` 等同时接受节点和工厂函数的 API，且可以在所属组件渲染时构造内容。

修改前，把菜单工厂交给下游执行：

```tsx
<Dropdown overlay={this.getMenu} />
```

修改后，在 `ColumnFilter` 自身渲染时构造菜单，并保留首次打开时才构造的条件：

```tsx
<Dropdown
  overlay={this.hidden && !this.menu ? undefined : this.getMenu()}
  hidden={this.hidden}
  onHiddenChange={this.handleHiddenChange}
/>
```

原写法会由 `observer` `Trigger` 的弹层渲染路径执行菜单工厂，`getMenu` 此时再读取 `ColumnFilter` 的 `context` 或 `props` 就会触发检查。新写法将读取留在组件自身的渲染中。实际用法见[性能表 ColumnFilter.tsx](./components-pro/performance-table/tool-bar/ColumnFilter.tsx)和[普通表 ColumnFilter.tsx](./components-pro/table/query-bar/ColumnFilter.tsx)。如果 API 只支持函数，使用示例 A。

### 验证要点与参考

- 在开发环境实际打开下拉框或弹层，验证回调执行时不报错；仅验证组件初次挂载可能漏掉延迟执行的路径。
- 更新上游 props 或模型后再次执行回调，确认结果使用新值。若原逻辑依赖行级动态字段、弹层重开或选项回显，也应覆盖这些路径。
- 如果独立的 MobX `reaction` 确实需要响应 React prop 的变化，闭包取值不能建立订阅。可将所需 prop 同步至本地 observable，并在卸载时释放 reaction。
- 上游依据：[mobx-react README](https://github.com/mobxjs/mobx/blob/main/packages/mobx-react/README.md#note-on-using-props-and-state-in-derivations) · [v9 changelog](https://github.com/mobxjs/mobx/blob/main/packages/mobx-react/CHANGELOG.md#900)
