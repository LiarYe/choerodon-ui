import glob from 'glob';
import MockDate from 'mockdate';
import moment from 'moment';
import { renderToStaticMarkup } from 'react-dom/server';
import mock from 'xhr-mock';
import { render } from './test-utils';
import { setup, teardown } from './utils';

export default function demoTest(component, options = {}) {
  const regex = /-pro$/;
  const dirname =
    regex.test(component) > 0
      ? `./components-pro/${component.replace(/-pro$/gi, '')}`
      : `./components/${component}`;
  const files = glob.sync(`${dirname}/demo/*.md`);
  beforeEach(() => {
    setup();
    // Demo snapshots render offline. Registered project fixtures take precedence.
    const offlineResponse = {
      status: 200,
      body: JSON.stringify({ content: [], total: 0 }),
    };
    mock.get(/.*/, offlineResponse);
    mock.post(/.*/, offlineResponse);
    mock.put(/.*/, offlineResponse);
    mock.patch(/.*/, offlineResponse);
    mock.delete(/.*/, offlineResponse);
  });
  afterEach(teardown);
  files.forEach(file => {
    let testMethod = options.skip === true ? test.skip : test;
    if (Array.isArray(options.skip) && options.skip.some(c => file.includes(c))) {
      testMethod = test.skip;
    }
    testMethod(`renders ${file} correctly`, async () => {
      MockDate.set(moment('2016-11-22'));
      try {
        const demo = require(`../.${file}`).default; // eslint-disable-line global-require, import/no-dynamic-require
        const fragment = document.createDocumentFragment();
        const client = options.client === true || options.client?.some(name => file.endsWith(`/${name}.md`));
        if (client) {
          const existingNodes = new Set(document.body.childNodes);
          const { asFragment, container } = render(demo);
          fragment.append(asFragment());
          Array.from(document.body.childNodes)
            .filter(node => node !== container && !existingNodes.has(node))
            .forEach(node => fragment.append(node.cloneNode(true)));
        } else {
          // Preserve the static HTML contract of the previous demo renderer.
          const template = document.createElement('template');
          template.innerHTML = renderToStaticMarkup(demo);
          fragment.append(...Array.from(template.content.childNodes));
        }
        expect(fragment).toMatchSnapshot();
      } finally {
        MockDate.reset();
      }
    });
  });
}
