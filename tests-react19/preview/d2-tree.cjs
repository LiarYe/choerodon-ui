// Used unchanged by the native consumer, the webpack Node consumer and hydrateRoot.
module.exports = function tree(React, RichText) {
  const h = React.createElement;
  const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jL7sAAAAASUVORK5CYII=';
  return h(React.Fragment, null,
    h('section', { id: 'delta' }, h(RichText.RichTextViewer, { deltaOps: [
      { insert: 'Delta SSR 正文', attributes: { bold: true } }, { insert: '\n第二行' }, { insert: { image: pixel } },
    ] })),
    h('section', { id: 'html' }, h(RichText, { mode: 'preview', value:
      `<p onclick="d2Filtered()"><em>HTML 只读正文</em><img src="${pixel}" alt="HTML 图片"></p><script>d2Filtered()</script>` })),
  );
};
