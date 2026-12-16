const fs = require('fs');
const { load } = require('js-yaml');
const Slugger = require('github-slugger');
const Prism = require('prismjs');
require('prismjs/components/')(['jsx', 'typescript', 'tsx', 'less', 'bash', 'json', 'diff']);
const { localizedRoute, resolveLink } = require('./api-links');

function readMarkdown(file, input = fs.readFileSync(file, 'utf8')) {
  const source = input.replace(/^\uFEFF/, '');
  const block = source.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/);
  try {
    return {
      meta: block ? load(block[1], { json: true }) || {} : {},
      body: block ? source.slice(block[0].length) : source,
      startLine: block ? block[0].split('\n').length : 1,
    };
  } catch (err) {
    throw new Error(`${file}: ${err.message}`);
  }
}

async function compilePages(input, base) {
  const [{ unified }, { default: parse }, { default: gfm }, { default: rehype }, { raw }, { default: stringify }, { toString }, { visit }] = await Promise.all([
    import('unified'), import('remark-parse'), import('remark-gfm'), import('remark-rehype'), import('hast-util-raw'),
    import('rehype-stringify'), import('hast-util-to-string'), import('unist-util-visit'),
  ]);
  const parser = unified().use(parse).use(gfm).use(rehype, { allowDangerousHtml: true, clobberPrefix: '' }).use(() => raw).use(stringify);
  const pages = new Map();
  const links = [];
  for (const locale of ['en-US', 'zh-CN']) pages.set(localizedRoute('/', locale), { anchors: new Set() });
  for (const { body, ...page } of input) {
    const tree = parser.runSync(parser.parse(body));
    const anchors = new Set(page.demos.map(({ id }) => `${page.name.slice(1).replace(/\//g, '-')}-demo-${id}`));
    const toc = [];
    const slugger = new Slugger();
    visit(tree, 'element', (node) => {
      if (node.properties.id) anchors.add(node.properties.id);
      if (node.tagName === 'a' && node.properties.name) anchors.add(node.properties.name);
    });
    visit(tree, 'element', (node) => {
      if (!/^h[1-6]$/.test(node.tagName)) return;
      const text = toString(node).trim();
      const legacy = text.replace(/\s+/g, '-');
      const id = node.properties.id || slugger.slug(text) || `heading-${toc.length + 1}`;
      node.properties.id = id;
      anchors.add(id);
      const shortName = {
        '/components/modal': text === 'API' && 'Modal',
        '/components-pro/field': text === 'FormField' && 'Field',
        '/components/tree': /^Tree props$/i.test(text) && 'Tree',
        '/components/form': /^getFieldDecorator\(id, options\) (parameters|参数)$/.test(text) &&
          (page.locale === 'zh-CN' ? 'getFieldDecorator-参数' : "getFieldDecorator's-parameters"),
        '/docs/spec/reaction': text === '查询模式' && 'Lookup-Patterns',
        '/components-pro/modal': /^ModalProvider\b/.test(text) && 'ModalProvider',
        '/components-pro/select': /^Select\.(AddNewOptionPrompt\w+)$/.exec(text)?.[1],
      }[page.name];
      for (const alias of [legacy, shortName]) {
        if (alias && !anchors.has(alias)) {
          node.children.unshift({ type: 'element', tagName: 'span', properties: { id: alias, ariaHidden: 'true' }, children: [] });
          anchors.add(alias);
        }
      }
      toc.push({ text, id, level: Number(node.tagName[1]) });
    });
    pages.set(page.route, { ...page, tree, anchors, toc });
  }
  const demos = {};
  const documents = [...pages.values()].filter((page) => page.tree).map(({ tree, anchors, ...page }) => {
    const rewrite = (href, source = page) => {
      const entry = resolveLink(href, source, pages, base);
      if (!entry) return href;
      const target = pages.get(entry.target);
      entry.status = !target ? 'missing-page' : entry.anchor && !target.anchors.has(entry.anchor) ? 'missing-anchor' : 'ok';
      links.push(entry);
      return entry.href;
    };
    const rewriteTree = (htmlTree, source) => {
      visit(htmlTree, 'element', (node, index, parent) => {
        if (node.tagName === 'a' && typeof node.properties.href === 'string') {
          // GFM 将 [文字](网址 《标题》) 中的网址单独识别为自动链接。
          const before = parent.children[index - 1];
          const after = parent.children[index + 1];
          const label = before?.type === 'text' && /\[([^[\]\n]+)\]\($/.exec(before.value);
          const title = after?.type === 'text' && /^\s+《([^》\n]+)》\)/.exec(after.value);
          if (label && title && toString(node) === node.properties.href) {
            before.value = before.value.slice(0, -label[0].length);
            after.value = after.value.slice(title[0].length);
            node.children = [{ type: 'text', value: label[1] }];
            node.properties.title = title[1];
          }
          node.properties.href = rewrite(node.properties.href, source);
        }
        if (node.tagName === 'pre' && node.children[0]?.tagName === 'code') {
          const code = node.children[0];
          const language = code.properties.className?.find((name) => name.startsWith('language-'))?.slice(9) || 'jsx';
          const grammar = Prism.languages[language];
          if (grammar && typeof grammar === 'object' && code.children.every((child) => child.type === 'text')) {
            const html = Prism.highlight(toString(code), grammar, language);
            code.children = raw({ type: 'root', children: [{ type: 'raw', value: html }] }).children;
          }
        }
      });
    };
    rewriteTree(tree, page);
    if (page.name === '/components/icon') {
      visit(tree, 'element', (node) => {
        if (node.tagName === 'pre' && node.children[0]?.properties?.className?.includes('language-__react')) {
          Object.assign(node, { tagName: 'div', properties: { id: 'c7n-icon-catalog' }, children: [] });
        }
      });
    }
    if (typeof page.meta.link === 'string') page.meta = { ...page.meta, link: rewrite(page.meta.link) };
    const refs = page.demos.map((demo) => {
      if (!demos[demo.file]) demos[demo.file] = { ...demo, content: {} };
      const { locale, route } = page;
      const text = typeof demo.content === 'string' ? demo.content
        : demo.content[locale] || demo.content['en-US'] || demo.content['zh-CN'] || '';
      const demoTree = parser.runSync(parser.parse(text));
      rewriteTree(demoTree, { file: demo.file, locale, route });
      demos[demo.file].content[locale] = parser.stringify(demoTree);
      return { id: demo.id, file: demo.file };
    });
    const api = tree.children.findIndex((node) => node.tagName === 'h2' && /^API\b/i.test(toString(node)));
    const html = (nodes) => parser.stringify({ type: 'root', children: nodes });
    if (page.kind === 'article' && page.meta.timeline) {
      const groups = [];
      for (const node of tree.children) {
        if (!groups.length || node.tagName === 'h2') groups.push([]);
        groups[groups.length - 1].push(node);
      }
      tree.children = [{ type: 'element', tagName: 'ol', properties: { className: ['c7n-doc-timeline'] },
        children: groups.map((children) => ({ type: 'element', tagName: 'li', properties: {}, children })) }];
    }
    return { ...page, demos: refs, anchors: [...anchors], html: parser.stringify(tree),
      ...(page.kind === 'component' && api >= 0 && { intro: html(tree.children.slice(0, api)), api: html(tree.children.slice(api)) }) };
  });
  return { documents, links, demos };
}

module.exports = { readMarkdown, compilePages };
