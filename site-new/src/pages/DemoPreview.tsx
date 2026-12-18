import { Component, useEffect, useRef, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { Icon, Tooltip, message } from 'choerodon-ui';
import 'choerodon-ui/lib/tooltip/style';
import 'choerodon-ui/lib/message/style';
import Prism from 'prismjs';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-less';
import { demos, loadDemos, loadStyles, siteBase } from '../adapters/document-index';

const standaloneUrl = (id: string, route: string) => `${siteBase}iframe/${id}${route}`;

export type Locale = 'en-US' | 'zh-CN';
type Localized = string | Partial<Record<Locale, string>>;
export type DemoData = {
  id: string; file: string; title: Localized; content: Localized; source: string; style?: string;
  language?: string; version: string; iframe?: number | string; across: boolean; only: boolean; preview: boolean; cols?: 1 | 2;
  css: string;
};
type Compiled = { default: ComponentType };
export const demoAnchor = (demo: DemoData) => demo.file.replace('/demo/', '-demo-').replace(/\//g, '-').slice(0, -3);
export const localized = (value: Localized, locale: Locale) => typeof value === 'string' ? value : value[locale] || value['en-US'] || value['zh-CN'] || '';
export const getDemo = (file: string): DemoData => demos[file];
export function EditLink({ file, locale }: { file: string; locale: Locale }) {
  const label = locale === 'zh-CN' ? '在 GitHub 上编辑此页' : 'Edit this page on GitHub';
  return <Tooltip title={label}>
    <a className="c7n-doc-edit" aria-label={label} href={`https://github.com/open-hand/choerodon-ui/edit/master/${file}`}
      target="_blank" rel="noopener noreferrer">
      <Icon type="edit" aria-hidden="true" />
    </a>
  </Tooltip>;
}

export const visibleDemos = (refs: { file: string }[]) => {
  const items = refs.map(({ file }) => getDemo(file));
  return items.some(({ only }) => only) ? items.filter(({ only }) => only) : items.filter(({ preview }) => preview);
};

export function DemoStyles({ demos, standalone }: { demos: DemoData[]; standalone?: DemoData }) {
  // 样式随页面渲染，示例进入视口后再加载预览内容。普通独立预览沿用组件页的样式顺序。
  // iframe 和 across 示例的 Markdown 样式只在各自的 iframe 文档中生效。
  const styles = standalone && (standalone.iframe || standalone.across)
    ? [standalone] : demos.filter(({ iframe, across }) => !iframe && !across);
  // 直接打开被 only 或 preview 隐藏的示例时，仍须保留它自身的样式。
  if (standalone && !styles.includes(standalone)) styles.push(standalone);
  return <>{styles.map(({ file, css }) => css && <style key={file}>{css}</style>)}</>;
}

class DemoError extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {};

  static getDerivedStateFromError(error: Error) { return { error }; }

  render() {
    const { error } = this.state;
    const { children } = this.props;
    return error ? <pre role="alert">{error.message}</pre> : children;
  }
}

type CompiledDemoProps = { demo: DemoData; locale: Locale; refresh?: number };

export function CompiledDemo({ demo, ...props }: CompiledDemoProps) {
  return <DemoModule key={`${demo.file}:${demo.version}`} demo={demo} {...props} />;
}

function DemoModule({ demo, locale, refresh = 0 }: CompiledDemoProps) {
  const [compiled, setCompiled] = useState<Compiled>();
  const [error, setError] = useState<Error>();
  useEffect(() => {
    if (compiled) return undefined;
    setError(undefined);
    let active = true;
    loadDemos[demo.file]().then((module: Compiled) => { if (active) setCompiled(module); }, (err: Error) => { if (active) setError(err); });
    return () => { active = false; };
  }, [demo.file, demo.version, refresh, compiled]);
  if (error) return <pre role="alert">{error.message}</pre>;
  if (!compiled) return <span role="status">{locale === 'zh-CN' ? '加载中…' : 'Loading…'}</span>;
  const { default: Preview } = compiled;
  // 只重挂载示例及其错误边界，刷新时保留已加载的模块，避免加载占位内容使工具栏移位。
  return <DemoError key={refresh}><Preview /></DemoError>;
}

export function IframeDemo({ demo, route, locale, inner, refresh = 0 }: {
  demo: DemoData; route: string; locale: Locale; inner?: boolean; refresh?: number;
}) {
  const url = `${standaloneUrl(demo.id, route)}?v=${demo.version}.${refresh}${inner ? '&inner=1' : ''}`;
  return <iframe className="c7n-demo-frame" title={localized(demo.title, locale)} src={url} height={demo.iframe || 200} />;
}

export function AcrossDemo(props: Parameters<typeof IframeDemo>[0]) {
  const { demo } = props;
  const [error, setError] = useState<Error>();
  const [styled, setStyled] = useState(false);
  useEffect(() => {
    let active = true;
    loadStyles[demo.file]().then(() => { if (active) setStyled(true); }, (err: Error) => { if (active) setError(err); });
    return () => { active = false; };
  }, [demo.file]);
  if (error) return <pre role="alert">{error.message}</pre>;
  return styled ? <IframeDemo {...props} /> : null;
}

export default function DemoCard({ demo, route, locale, ready, order }: { demo: DemoData; route: string; locale: Locale; ready: boolean; order: number }) {
  const container = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const language = demo.language === 'tsx' || demo.language === 'ts' ? 'tsx' : 'jsx';
  const cn = locale === 'zh-CN';
  const anchor = demoAnchor(demo);
  const [expanded, setExpanded] = useState(false);
  const sourceId = `${anchor}-source`;
  const openLabel = cn ? '在新窗口打开示例' : 'Open standalone demo';
  const refreshLabel = cn ? '刷新示例' : 'Refresh demo';
  const copyLabel = cn ? '复制代码' : 'Copy source';
  const sourceLabel = expanded ? (cn ? '收起源码' : 'Hide source') : (cn ? '查看源码' : 'View source');
  useEffect(() => {
    if (!window.IntersectionObserver) { setVisible(true); return undefined; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: '350px' });
    if (container.current) observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  async function copySource() {
    try {
      await navigator.clipboard.writeText([demo.source, demo.style].filter(Boolean).join('\n\n'));
      message.success(cn ? '已复制' : 'Copied');
    } catch { message.error(cn ? '复制失败' : 'Copy failed'); }
  }
  const Frame = demo.across ? AcrossDemo : IframeDemo;
  return <section className="code-box c7n-demo-card" id={anchor} ref={container} style={{ order }}>
    <div className="code-box-demo c7n-demo-preview">
      {ready && visible && (demo.iframe || demo.across
        ? <div className="browser-mockup with-url">
          <Frame demo={demo} route={route} locale={locale} inner={demo.across} refresh={refresh} />
        </div>
        : <CompiledDemo demo={demo} locale={locale} refresh={refresh} />)}
    </div>
    <div className="c7n-demo-caption">
      <h3><a href={`#${anchor}`}>{localized(demo.title, locale)}</a></h3>
      <div className="markdown" dangerouslySetInnerHTML={{ __html: localized(demo.content, locale) }} />
      <div className="c7n-demo-actions">
        <Tooltip title={openLabel}>
          <a className="c7n-demo-action" aria-label={openLabel}
            href={standaloneUrl(demo.id, route)} target="single-demo" rel="noopener noreferrer">
            <Icon type="open_in_new" aria-hidden="true" />
          </a>
        </Tooltip>
        <Tooltip title={refreshLabel}>
          <button type="button" className="c7n-demo-action" aria-label={refreshLabel} onClick={() => setRefresh((value) => value + 1)}>
            <Icon type="refresh" aria-hidden="true" />
          </button>
        </Tooltip>
        <Tooltip title={sourceLabel}>
          <button type="button" className="c7n-demo-action" aria-label={sourceLabel} aria-expanded={expanded}
            aria-controls={sourceId} onClick={() => setExpanded((value) => !value)}>
            <img alt="" width="16" height="16" src={expanded
              ? 'https://gw.alipayobjects.com/zos/rmsportal/OpROPHYqWmrMDBFMZtKF.svg'
              : 'https://gw.alipayobjects.com/zos/rmsportal/wSAkBuJFbdxsosKKpqyq.svg'} />
          </button>
        </Tooltip>
      </div>
    </div>
    <section id={sourceId} className="c7n-demo-source" hidden={!expanded}>
      <div className="c7n-demo-source-actions">
        <Tooltip title={copyLabel}>
          <button type="button" className="c7n-demo-action" aria-label={copyLabel} onClick={copySource}>
            <Icon type="content_copy-o" aria-hidden="true" />
          </button>
        </Tooltip>
      </div>
      <pre className={expanded ? `language-${language}` : undefined}>
        {expanded ? <code dangerouslySetInnerHTML={{ __html: Prism.highlight(demo.source, Prism.languages[language], language) }} /> : <code>{demo.source}</code>}
      </pre>
      {expanded && demo.style && <pre className="language-less">
        <code dangerouslySetInnerHTML={{ __html: Prism.highlight(demo.style, Prism.languages.less, 'less') }} />
      </pre>}
    </section>
  </section>;
}
