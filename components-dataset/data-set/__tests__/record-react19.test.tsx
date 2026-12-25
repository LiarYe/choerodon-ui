import { Fragment, version } from 'react';
import { autorun, isObservable, runInAction } from 'mobx';
import DataSet from '../DataSet';
import Record from '../Record';

it('keeps React 19 elements and fragments by reference in Record data', () => {
  expect(version).toMatch(/^19\./);
  const element = <span>first</span>;
  const fragment = <Fragment>{element}</Fragment>;
  const ds = new DataSet();
  const record = new Record({ element, detail: { nodes: [fragment] } }, ds);
  expect(record.get('element')).toBe(element);
  expect(isObservable(record.get('element'))).toBe(false);
  expect(isObservable(record.get('detail'))).toBe(true);
  expect(record.get('detail').nodes[0]).toBe(fragment);
  expect(isObservable(record.get('detail').nodes[0])).toBe(false);
  record.set('element', fragment);
  expect(record.get('element')).toBe(fragment);
  record.reset();
  expect(record.get('element')).toBe(element);
});

it('tracks nested plain data without converting its React leaf', () => {
  const node = <span />;
  const record = new Record({ detail: { items: [{ count: 1, node }] } }, new DataSet());
  const item = record.get('detail').items[0];
  const counts: number[] = [];
  const dispose = autorun(() => { counts.push(item.count); });
  try {
    runInAction(() => { item.count = 2; });
    expect(counts).toEqual([1, 2]);
    expect(item.node).toBe(node);
    expect(isObservable(item.node)).toBe(false);
  } finally {
    dispose();
  }
});
