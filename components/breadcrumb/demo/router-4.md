---
order: 3
iframe: 200
title:
  zh-CN: 自定义面包屑链接
  en-US: Custom Breadcrumb Links
---

## zh-CN

使用 React Router 6 的 `useLocation` 读取 URL 片段，将各级路径映射为自定义的 `Breadcrumb.Item`。

## en-US

Use React Router 6's `useLocation` to read the URL fragment and map each path segment to a custom `Breadcrumb.Item`.

````jsx
import { BrowserRouter, Link, useInRouterContext, useLocation } from 'react-router-dom';
import { Breadcrumb, Alert } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

const breadcrumbNameMap = {
  '/': 'Home',
  '/apps': 'Application List',
  '/apps/1': 'Application1',
  '/apps/2': 'Application2',
  '/apps/1/detail': 'Detail',
  '/apps/2/detail': 'Detail',
};

function Home() {
  const { hash } = useLocation();
  const segments = hash.slice(1).split('/').filter(Boolean);
  const paths = ['/', ...segments.map((_, i) => `/${segments.slice(0, i + 1).join('/')}`)];
  return (
    <div className="demo">
      <div className="demo-nav">
        <Link to="#/">Home</Link>
        <Link to="#/apps">Application List</Link>
      </div>
      {segments[0] === 'apps' ? (
        <ul className="app-list">
          {[1, 2].map(id => (
            <li key={id}>
              <Link to={`#/apps/${id}`}>Application{id}</Link>：<Link to={`#/apps/${id}/detail`}>Detail</Link>
            </li>
          ))}
        </ul>
      ) : 'Home Page'}
      <Alert style={{ margin: '16px 0' }} message="Click the navigation above to switch:" />
      <Breadcrumb>
        {paths.map(path => (
          <Breadcrumb.Item key={path}>
            <Link to={`#${path}`}>{breadcrumbNameMap[path]}</Link>
          </Breadcrumb.Item>
        ))}
      </Breadcrumb>
    </div>
  );
}

function App() {
  return useInRouterContext() ? <Home /> : <BrowserRouter><Home /></BrowserRouter>;
}

createRoot(document.getElementById('container')).render(<App />);
````

````css
.demo {
  margin: 16px;
}
.demo-nav {
  height: 30px;
  line-height: 30px;
  margin-bottom: 16px;
  background: #f8f8f8;
}
.demo-nav a {
  line-height: 30px;
  padding: 0 8px;
}
.app-list {
  margin-top: 16px;
}
````
