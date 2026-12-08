const path = require('path').posix;

function localizedRoute(name, locale) {
  const suffix = locale === 'zh-CN' ? '-cn' : '';
  if (name === '/') return suffix ? '/index-cn' : '/';
  return name + suffix + (/^\/components(?:-pro)?\//.test(name) ? '/' : '');
}

function routeName(value) {
  return value.replace(/\/index\.(en-US|zh-CN)\.md$/i, '').replace(/\.(en-US|zh-CN)\.md$/i, '')
    .replace(/\/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '').replace(/-cn$/, '')
    .replace(/^\/index$/, '').replace(/^\/CHANGELOG$/, '/changelog') || '/';
}

function resolveLink(href, page, pages, base) {
  if (!href || /^(?:[\w+.-]+:|\/\/)/.test(href)) return;
  const [, pathname, query, fragment] = href.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/);
  if (/\.(?:png|jpe?g|svg|gif|webp|ico)$/i.test(pathname)) return;
  const current = page.route;
  const relative = pathname.replace(/^\/choerodon-ui(?=\/)/, '')
    .replace(/^(components(?:-pro)?|docs)\//, '/$1/').replace(/^\/component-pro\//, '/components-pro/')
    .replace(/^\/(?:zh|en)\/procmp\/data-display\/table$/, '/components-pro/table');
  const candidates = !relative ? [current] : relative.startsWith('/') ? [relative] : [
    path.resolve(path.dirname('/' + page.file), relative),
    new URL(relative, 'https://docs.invalid' + current).pathname,
  ];
  const routes = candidates.map((name) => localizedRoute(routeName(name), page.locale));
  let target = routes.find((route) => pages.has(route)) || routes[0];
  let anchor = (fragment || '').slice(1);
  try { anchor = decodeURIComponent(anchor); } catch { /* Report malformed fragments as written. */ }
  const legacyDestination = {
    '/docs/react/getting-started#Import-on-Demand': ['/docs/react/introduce', 'Use-modularized-choerodon-ui'],
    '/docs/react/getting-started#按需加载': ['/docs/react/introduce', '按需加载'],
    '/components-pro/data-set#AxiosRequestConfig':  ['/components/configure', 'AxiosRequestConfig'],
    '/components/modal-provider#': ['/components-pro/modal', 'ModalProvider'],
    '/#rowSelection': ['/components/table', 'rowSelection'],
    '/components-pro/table#用户个性化': ['/components-pro/table', 'components-pro-table-demo-customized'],
  }[`${routeName(target)}#${anchor}`];
  if (legacyDestination) {
    target = localizedRoute(legacyDestination[0], page.locale);
    anchor = legacyDestination[1];
  }
  const url = pathname || target !== current ? base.replace(/\/$/, '') + target : '';
  const hash = legacyDestination ? `#${encodeURIComponent(anchor)}` : fragment || '';
  return { source: page.file, original: href, target, anchor, href: url + (query || '') + hash };
}

module.exports = { localizedRoute, resolveLink };
