import React from 'react';
import { isObservable } from 'mobx';
import DataSet from '../components-dataset/data-set/DataSet';
import Record from '../components-dataset/data-set/Record';

it('keeps root React 19 elements and fragments opaque inside observable Record data', () => {
  expect(React.version).toMatch(/^19\./);
  const element = <span />;
  const fragment = <React.Fragment>{element}</React.Fragment>;
  const record = new Record({ element, detail: { nodes: [fragment] } }, new DataSet());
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
