---
order: 2
iframe: 200
title:
  zh-CN: 嵌套路由
  en-US: Nested Routes
---

## zh-CN

使用 React Router 6 的 `matchRoutes` 匹配嵌套路由，将匹配结果和动态参数传给 `Breadcrumb`。示例在 `BrowserRouter` 中使用 URL 片段切换页面。

## en-US

Use React Router 6's `matchRoutes` to pass nested routes and dynamic parameters to `Breadcrumb`. This example uses the URL fragment inside a `BrowserRouter`.

````jsx
import { BrowserRouter, Link, matchRoutes, useInRouterContext, useLocation } from 'react-router-dom';
import { Breadcrumb, Alert } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

const routes = [{
  path: '/', breadcrumbName: 'Home',
  children: [{
    path: 'apps', breadcrumbName: 'Application List',
    children: [{
      path: ':id', breadcrumbName: 'Application:id',
      children: [{ path: 'detail', breadcrumbName: 'Detail' }],
    }],
  }],
}];

function Home() {
  const { hash } = useLocation();
  const matches = matchRoutes(routes, hash.slice(1) || '/') || [];
  const current = matches[matches.length - 1];
  return (
    <div className="demo">
      <div className="demo-nav">
        <Link to="#/">Home</Link>
        <Link to="#/apps">Application List</Link>
      </div>
      {matches.length > 1 ? (
        <ul className="app-list">
          {[1, 2].map(id => (
            <li key={id}>
              <Link to={`#/apps/${id}`}>Application{id}</Link>：<Link to={`#/apps/${id}/detail`}>Detail</Link>
            </li>
          ))}
        </ul>
      ) : 'Home Page'}
      <Alert style={{ margin: '16px 0' }} message="Click the navigation above to switch:" />
      <Breadcrumb routes={matches.map(match => match.route)} params={current?.params} />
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