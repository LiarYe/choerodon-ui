import Context, { Draggable, Droppable } from '../../components/drag-drop-context';

const { createRequire } = jest.requireActual('module') as { createRequire: (filename: string) => NodeRequire };

test('public Context and internal drag components use the root Pangea instance', () => {
  const root = createRequire(require.resolve('../../package.json'));
  const internal = createRequire(require.resolve('../../components/drag-drop-context'));
  const entry = root.resolve('./node_modules/@hello-pangea/dnd');
  expect(internal.resolve('@hello-pangea/dnd')).toBe(entry);
  const fromDnd = createRequire(entry);
  for (const peer of ['react', 'react-dom']) {
    const expected = root.resolve(`./node_modules/${peer}`);
    expect(fromDnd.resolve(peer)).toBe(expected);
    expect(fromDnd(peer)).toBe(root(expected));
  }
  const dnd = jest.requireActual<typeof import('@hello-pangea/dnd')>(entry);
  expect(jest.requireActual('../../components').DragDropContext).toBe(dnd.DragDropContext);
  expect(Context).toBe(dnd.DragDropContext);
  expect(Draggable).toBe(dnd.Draggable);
  expect(Droppable).toBe(dnd.Droppable);
});
