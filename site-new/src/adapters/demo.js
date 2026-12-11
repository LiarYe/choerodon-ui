const path = require('path');
const { createHash } = require('crypto');

function parseDemo({ meta, body, startLine }, file) {
  const blocks = [];
  const prose = [];
  const lines = body.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const open = /^ {0,3}(`{3,}|~{3,})[ \t]*([\w-]*)[^`]*$/.exec(lines[i]);
    if (!open) {
      const style = /^\s*<style(?:\s[^>]*)?>(.*)$/i.exec(lines[i]);
      if (style) {
        const source = [style[1]];
        const line = startLine + i;
        while (!/<\/style>\s*$/i.test(source[source.length - 1])) {
          if (++i === lines.length) throw new Error(`${file}:${line}: 缺少 </style>`);
          source.push(lines[i]);
        }
        source[source.length - 1] = source[source.length - 1].replace(/<\/style>\s*$/i, '');
        blocks.push({ lang: 'css', line, source: source.join('\n') });
        continue;
      }
      prose.push(lines[i]);
      continue;
    }
    const [, fence, lang] = open;
    const close = new RegExp(`^ {0,3}${fence[0]}{${fence.length},}[ \\t]*$`);
    const line = startLine + i + 1;
    const start = i + 1;
    while (++i < lines.length && !close.test(lines[i])) { /* Read to closing fence or EOF. */ }
    const block = { lang, line, source: lines.slice(start, i).join('\n') };
    if (/^(jsx?|tsx?|css|less)$/.test(lang)) blocks.push(block);
    else prose.push(...lines.slice(start - 1, i + 1));
  }
  const code = blocks.filter(({ lang }) => /^(jsx?|tsx?)$/.test(lang));
  if (code.length !== 1) {
    throw new Error(`${file}:${code[1]?.line || startLine}: 需要一个 JSX/TSX demo 代码块，找到 ${code.length} 个`);
  }
  const [script] = code;
  const styles = blocks.filter(({ lang }) => /^(css|less)$/.test(lang));
  const text = prose.join('\n').trim();
  const localized = {};
  const sections = [...text.matchAll(/^##\s+(zh-CN|en-US)[ \t]*$/gm)];
  sections.forEach((match, i) => {
    localized[match[1]] = text.slice(match.index + match[0].length, sections[i + 1]?.index).trim();
  });
  const id = path.basename(file, '.md');
  return {
    id, file, order: Number(meta.order) || 0, title: meta.title || id,
    content: sections.length ? localized : text,
    source: script.source, language: script.lang, line: script.line,
    style: styles.length ? styles.map((block) => block.source).join('\n') : undefined,
    styles, iframe: meta.iframe, across: meta.across === true, only: meta.only === true,
    preview: meta.preview !== false, cols: [1, 2].includes(meta.cols) ? meta.cols : undefined,
    version: createHash('sha256').update(JSON.stringify([script, styles])).digest('hex').slice(0, 12),
  };
}

const demoAnchor = (demo) => demo.file.replace(/\/demo\//, '-demo-').replaceAll('/', '-').slice(0, -3);
const visibleDemos = (demos) => demos.some((demo) => demo.only)
  ? demos.filter((demo) => demo.only) : demos.filter((demo) => demo.preview);

module.exports = { parseDemo, demoAnchor, visibleDemos };
