import { useLocation } from 'dumi';
import { AcrossDemo, CompiledDemo, DemoStyles, demoAnchor, getDemo, visibleDemos } from './DemoPreview';
import documents from '../adapters/document-index';
import DemoEnvironment from './DemoEnvironment';
import './documentation.less';

export default function IframePage() {
  const { pathname, search } = useLocation();
  const match = /^\/iframe\/([^/]+)\/(components(?:-pro)?)\/([^/]+)\/?$/.exec(pathname);
  if (!match) return <main>Demo not found</main>;
  const [, id, collection, component] = match;
  const locale = component.endsWith('-cn') ? 'zh-CN' : 'en-US';
  const name = `/${collection}/${component.replace(/-cn$/, '')}`;
  const demo = getDemo(`${name.slice(1)}/demo/${id}.md`);
  if (!demo) return <main>Demo not found</main>;
  const inner = new URLSearchParams(search).get('inner') === '1';
  if (demo.across && !inner) {
    return <main className="c7n-iframe-outer" lang={locale}>
      <AcrossDemo demo={demo} route={`/${collection}/${component}/`} locale={locale} inner />
    </main>;
  }
  const doc = documents.find((entry: { name: string; locale: string }) => entry.name === name && entry.locale === locale);
  return <main className="c7n-iframe-content" id={demoAnchor(demo)} lang={locale} data-demo-component={name}>
    <DemoStyles demos={doc ? visibleDemos(doc.demos) : []} standalone={demo} />
    <div className="code-box-demo">
      <DemoEnvironment locale={locale} across={demo.across}>
        <CompiledDemo key={demo.version} demo={demo} locale={locale} />
      </DemoEnvironment>
    </div>
  </main>;
}
