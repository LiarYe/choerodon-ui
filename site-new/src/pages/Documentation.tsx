import { Link, useLocation } from 'dumi';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, message } from 'choerodon-ui';
import { categories } from 'choerodon-ui-font';
import { localeContext } from 'choerodon-ui/pro';
import type { Locale as ProLocale } from 'choerodon-ui/pro/lib/locale-context/locale';
// The site shares the version of the library in this workspace, not an installed distribution.
// eslint-disable-next-line import/no-relative-packages
import { version } from '../../../package.json';
import DemoCard, { DemoStyles, EditLink, demoAnchor, localized, visibleDemos } from './DemoPreview';
import DemoEnvironment from './DemoEnvironment';
import documentIndex from '../adapters/document-index';
import logo from '../assets/home/logo-title.svg';
import banner from '../assets/home/banner-bg.svg';
import feature1 from '../assets/home/feature-1.svg';
import feature2 from '../assets/home/feature-2.svg';
import feature3 from '../assets/home/feature-3.svg';
import feature4 from '../assets/home/feature-4.svg';
import feature5 from '../assets/home/feature-5.svg';
import feature6 from '../assets/home/feature-6.svg';
import 'choerodon-ui/lib/grid/style/index.less';
import './documentation.less';

type Locale = 'en-US' | 'zh-CN';
type Demo = { id: string; file: string };
type Document = {
  file: string;
  name: string;
  route: string;
  kind: 'article' | 'component';
  locale: Locale;
  meta: { title?: string; subtitle?: string; category?: string; type?: string; toc?: boolean; disabled?: boolean; link?: string; cols?: 1 | 2 };
  html: string;
  intro?: string;
  api?: string;
  toc: { id: string; text: string; level: number }[];
  demos: Demo[];
};

const documents: Document[] = documentIndex;
const normalize = (route: string) => route.replace(/\/$/, '') || '/';
const sectionOf = (route: string) => route.split('/')[1];
const belongsToSection = (doc: Document, item: Document) => item.kind === doc.kind &&
  (doc.kind !== 'component' || sectionOf(item.route) === sectionOf(doc.route));
const homeRoute = (cn: boolean) => cn ? '/index-cn' : '/';
const title = (doc: Document) => [doc.meta.title || doc.name.split('/').pop(), doc.meta.subtitle].filter(Boolean).join(' ');

const repository = 'https://github.com/open-hand/choerodon-ui';
const introduction = (cn: boolean) => `/docs/react/introduce${cn ? '-cn' : ''}`;
const features = [
  { image: feature1, en: ['Elegant and beautiful', 'Designed based on the Material Design system'], cn: ['优雅美观', '基于 Material Design 体系精心设计'] },
  { image: feature2, en: ['Common design patterns', 'Typical pages and scenarios drawn from enterprise applications'], cn: ['常见设计模式', '提炼自中后台应用的典型页面和场景'] },
  { image: feature3, en: ['Latest technology stack', 'Developed with front-end technologies such as React and MobX'], cn: ['最新技术栈', '使用 React/mobx 等前端前沿技术开发'] },
  { image: feature4, en: ['Best practices', 'Good engineering practices help you consistently produce high-quality code'], cn: ['最佳实践', '良好的工程实践助你持续产出高质量代码'] },
  { image: feature5, en: ['Themes', 'Configurable themes to meet diverse branding needs'], cn: ['主题', '可配置的主题满足多样化的品牌诉求'] },
  { image: feature6, en: ['Internationalization', 'Built-in support for internationalization'], cn: ['国际化', '内建业界通用的国际化方案（敬请期待）'] },
];

export function HomePage({ locale }: { locale: Locale }) {
  const cn = locale === 'zh-CN';
  return <>
    <main className="c7n-home" lang={locale}>
      <section className="c7n-home-banner" aria-labelledby="c7n-home-title">
        <img className="c7n-home-illustration" src={banner} width={908} height={468} alt="" />
        <div className="c7n-home-intro">
          <h1 id="c7n-home-title">Choerodon UI</h1>
          <p className="c7n-home-tagline">{cn ? '——基于Ant Design@3.4.0' : '——based on Ant Design@3.4.0'}</p>
          <p>{cn
            ? 'Choerodon UI 是一组基于 Ant Design Components 实现谷歌的 Material Design 的 React 组件，用于开发和服务于企业级后台产品。'
            : "Choerodon UI is a set of React components based on Ant Design Components that implement Google's material design for developing and serving enterprise back-end products."}</p>
          <div className="c7n-home-actions">
            <Link to={introduction(cn)}>{cn ? '开始使用' : 'Getting Started'}</Link>
            <a href={repository} target="_blank" rel="noopener noreferrer">GitHub</a>
          </div>
        </div>
      </section>
      <section className="c7n-home-features" aria-labelledby="c7n-home-feature-title">
        <h2 id="c7n-home-feature-title">Choerodon UI {cn ? '特性' : 'Features'}</h2>
        <ul>
          {features.map(({ image, en, cn: zh }) => {
            const [name, description] = cn ? zh : en;
            return <li key={name}>
              <img src={image} width={173} height={200} alt="" />
              <h3>{name}</h3>
              <p>{description}</p>
            </li>;
          })}
        </ul>
      </section>
    </main>
    <SiteFooter cn={cn} />
  </>;
}

function SiteFooter({ cn }: { cn: boolean }) {
  return <footer className="c7n-site-footer">
    <div className="c7n-site-footer-links">
      <section>
        <h2>{cn ? '相关资源' : 'Resources'}</h2>
        <a href="http://choerodon.io/">Choerodon</a>
      </section>
      <section>
        <h2>{cn ? '帮助' : 'Help'}</h2>
        <a href={repository} target="_blank" rel="noopener noreferrer">GitHub</a>
        <Link to={`/changelog${cn ? '-cn' : ''}`}>{cn ? '更新记录' : 'Change Log'}</Link>
        <a href={`${repository}/issues`} target="_blank" rel="noopener noreferrer">{cn ? '讨论列表' : 'Issues'}</a>
      </section>
    </div>
    <p>Copyright@ The choerodon Author. All rights reserved.</p>
  </footer>;
}

const obsoleteIcons = new Set(['outstanding_tasks', 'unallocated_question', 'unfinished_question']);

function IconCatalog({ cn }: { cn: boolean }) {
  async function copyIcon(name: string) {
    try {
      await navigator.clipboard.writeText(`<Icon type="${name}" />`);
      message.success(cn ? '已复制' : 'Copied');
    } catch {
      message.error(cn ? '复制失败' : 'Copy failed');
    }
  }
  const entries = Object.entries(categories) as [keyof ProLocale['Icon'], string[]][];
  return <>{entries.map(([category, icons]) => <section key={category}>
    <h3>{localeContext.get<ProLocale, 'Icon'>('Icon', category)}{localeContext.get<ProLocale, 'Icon'>('Icon', 'icons')}</h3>
    <ul className="c7n-doc-icon-list">{icons.filter((name) => !obsoleteIcons.has(name)).map((name) => <li key={name}>
      <button type="button" onClick={() => { copyIcon(name); }}>
        <Icon type={name} aria-hidden="true" />
        <span>{name}</span>
      </button>
    </li>)}</ul>
  </section>)}</>;
}

function ComponentIntro({ doc, ready }: { doc: Document; ready: boolean }) {
  const body = useRef<HTMLDivElement>(null);
  const [catalog, setCatalog] = useState<Element | null>(null);
  useEffect(() => {
    setCatalog(body.current?.querySelector('#c7n-icon-catalog') ?? null);
  }, [doc]);
  return <>
    <div ref={body} className="markdown" dangerouslySetInnerHTML={{ __html: doc.intro ?? doc.html }} />
    {ready && catalog && createPortal(<IconCatalog cn={doc.locale === 'zh-CN'} />, catalog)}
  </>;
}

function DocumentPager({ doc }: { doc: Document }) {
  const pages = documents.filter((item) => belongsToSection(doc, item) && item.locale === doc.locale && !item.meta.disabled && !item.meta.link);
  const index = pages.indexOf(doc);
  if (index < 0 || pages.length < 2) return null;
  return <footer className="c7n-doc-pager">
    {pages[index - 1] && <Link rel="prev" to={pages[index - 1].route}>← {title(pages[index - 1])}</Link>}
    {pages[index + 1] && <Link rel="next" to={pages[index + 1].route}>{title(pages[index + 1])} →</Link>}
  </footer>;
}

function DocumentBody({ doc }: { doc: Document }) {
  return <div className="markdown" dangerouslySetInnerHTML={{ __html: doc.html }} />;
}

export function ArticlePage({ doc }: { doc: Document }) {
  return <article className="c7n-doc-content" lang={doc.locale}>
    <h1>{title(doc)} <EditLink file={doc.file} locale={doc.locale} /></h1>
    <DocumentBody doc={doc} />
    <DocumentPager doc={doc} />
  </article>;
}

export function ComponentPage({ doc, ready }: { doc: Document; ready: boolean }) {
  const demos = visibleDemos(doc.demos);
  const cn = doc.locale === 'zh-CN';
  const columns = doc.meta.cols === 1 || demos.some(({ cols }) => cols === 1) ? 1 : 2;
  return <article className="c7n-doc-content" lang={doc.locale}>
    <h1>{title(doc)} <EditLink file={doc.file} locale={doc.locale} /></h1>
    <ComponentIntro key={doc.file} doc={doc} ready={ready} />
    {demos.length > 0 && <>
      <h2>{cn ? '代码演示' : 'Examples'}</h2>
      <div className={`c7n-demo-grid c7n-demo-grid-${columns}`} data-demo-component={doc.name}>
        <DemoStyles demos={demos} />
        {Array.from({ length: columns }, (_, column) => (
          <div className="c7n-demo-column" key={column}>
            {demos.map((demo, index) => index % columns === column && (
              <DemoCard key={demo.file} demo={demo} route={doc.route} locale={doc.locale} ready={ready} order={index} />
            ))}
          </div>
        ))}
      </div>
    </>}
    {doc.api && <div className="markdown c7n-doc-api" dangerouslySetInnerHTML={{ __html: doc.api }} />}
    <DocumentPager doc={doc} />
  </article>;
}

function pageToc(doc: Document) {
  const headings = doc.toc.filter(({ level }) => level <= 3);
  const demos = visibleDemos(doc.demos).map((demo) => ({
    id: demoAnchor(demo), text: localized(demo.title, doc.locale),
  }));
  const api = doc.api ? headings.findIndex(({ level, text }) => level === 2 && /^API\b/i.test(text)) : -1;
  return api < 0 ? [...headings, ...demos] : [...headings.slice(0, api), ...demos, ...headings.slice(api)];
}

function PageToc({ doc, hash }: { doc: Document; hash: string }) {
  const nav = useRef<HTMLElement>(null);
  const [active, setActive] = useState('');
  const items = useMemo(() => pageToc(doc), [doc]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      let current = '';
      let nearest = -Infinity;
      // 双列示例按实际位置判断；同一行或页尾无法贴顶时优先选中指定锚点。
      for (const { id } of items) {
        const target = document.getElementById(id);
        if (!target) continue;
        const top = target.getBoundingClientRect().top;
        if (bottom && top >= 0 && target.matches(':target')) {
          current = target.id;
          break;
        }
        if ((top <= 1 || bottom) && (top > nearest || (top === nearest && target.matches(':target')))) {
          nearest = top;
          current = target.id;
        }
      }
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(document.querySelector('.c7n-doc-main')!);
    window.addEventListener('scroll', schedule);
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', schedule);
    schedule();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('hashchange', schedule);
      cancelAnimationFrame(frame);
    };
  }, [items, hash]);

  useEffect(() => {
    const menu = nav.current;
    const link = menu?.querySelector('[aria-current]');
    if (!menu || !link) return;
    const { top, bottom } = link.getBoundingClientRect();
    const bounds = menu.getBoundingClientRect();
    if (top < bounds.top) menu.scrollTop += top - bounds.top;
    else if (bottom > bounds.bottom) menu.scrollTop += bottom - bounds.bottom;
  }, [active]);

  return <nav ref={nav} className="c7n-doc-toc" aria-label={doc.locale === 'zh-CN' ? '本页目录' : 'On this page'}>
    <ul>{items.map(({ id, text }) => <li key={id}>
      <a href={`#${id}`} aria-current={active === id ? 'location' : undefined}>{text}</a>
    </li>)}</ul>
  </nav>;
}

export default function Documentation() {
  const { pathname, search, hash } = useLocation();
  const route = normalize(pathname);
  const doc = documents.find((item) => normalize(item.route) === route);
  const locale = doc?.locale || (route === '/index-cn' ? 'zh-CN' : 'en-US');
  const section = sectionOf(route);
  const cn = locale === 'zh-CN';
  const translated = doc && documents.find((item) => item.name === doc.name && item.locale !== locale);
  const groups = new Map<string, Document[]>();
  for (const item of documents) {
    if (!doc || item.locale !== locale || item.meta.disabled || !belongsToSection(doc, item)) continue;
    const group = [item.meta.category, item.meta.type].filter(Boolean).join(' / ') || (cn ? '文档' : 'Docs');
    const list = groups.get(group) || [];
    list.push(item);
    groups.set(group, list);
  }
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    let id = hash.slice(1);
    try { id = decodeURIComponent(id); } catch { /* Keep an invalid fragment literal. */ }
    document.getElementById(id)?.scrollIntoView();
  }, [route, hash, doc]);
  return <div className="c7n-doc-site" lang={locale}>
    <header>
      <Link to={homeRoute(cn)}><img src={logo} width={250} height={32} alt="Choerodon UI" /></Link>
      <nav aria-label={cn ? '主导航' : 'Main navigation'}>
        <Link to={homeRoute(cn)} aria-current={!doc ? 'page' : undefined}>{cn ? '首页' : 'Home'}</Link>
        <a href="https://graysheep.gitee.io/choerodon-ui/index-cn">{cn ? '国内镜像' : 'Gitee'}</a>
        <Link to={introduction(cn)} aria-current={section === 'docs' ? 'page' : undefined}>{cn ? '文档' : 'Docs'}</Link>
        <Link to={`/components/button${cn ? '-cn' : ''}/`} aria-current={section === 'components' ? 'page' : undefined}>{cn ? '组件' : 'Components'}</Link>
        <Link to={`/components-pro/data-set${cn ? '-cn' : ''}/`} aria-current={section === 'components-pro' ? 'page' : undefined}>{cn ? 'Pro 组件' : 'Pro Components'}</Link>
        <Link to={`/changelog${cn ? '-cn' : ''}`} aria-current={route === `/changelog${cn ? '-cn' : ''}` ? 'page' : undefined}>{cn ? '更新日志' : 'Changelog'}</Link>
        <Link to={{ pathname: translated?.route || homeRoute(!cn), search, hash }} onClick={() => {
          try { window.localStorage.setItem('locale', cn ? 'en-US' : 'zh-CN'); } catch { /* Storage can be unavailable. */ }
        }}>{cn ? 'English' : '简体中文'}</Link>
        <select aria-label={cn ? '文档版本' : 'Documentation version'} defaultValue={version}>
          <option value={version}>{version}</option>
        </select>
      </nav>
    </header>
    {doc ? <main className="c7n-doc-grid">
      <aside aria-label={cn ? '文档目录' : 'Documentation sidebar'}>
        {[...groups].map(([group, items]) => <section key={group}>
          <h2>{group}</h2>
          <ul>{items.map((item) => {
            const label = <>
              {item.meta.title || item.name.split('/').pop()}
              {item.meta.subtitle && <span className="c7n-doc-sidebar-subtitle"> {item.meta.subtitle}</span>}
            </>;
            return <li key={item.file}>
              {item.meta.link ? <a href={item.meta.link}>{label}</a> : <Link to={item.route} aria-current={item === doc ? 'page' : undefined}>{label}</Link>}
            </li>;
          })}</ul>
        </section>)}
      </aside>
      <div className="c7n-doc-main">
        {doc.kind === 'component' ? <DemoEnvironment locale={locale}>{(ready) => <ComponentPage doc={doc} ready={ready} />}</DemoEnvironment> : <ArticlePage doc={doc} />}
        <SiteFooter cn={cn} />
      </div>
      {doc.meta.toc !== false && <PageToc doc={doc} hash={hash} />}
    </main> : <HomePage locale={locale} />}
  </div>;
}
